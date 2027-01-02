import type { FastifyInstance } from 'fastify';
import { cancelBooking } from '../cancelBooking.ts';
import { BOOKING_COLUMNS, MAX_KEY_LENGTH, SESSION_COOKIE } from '../constant.ts';
import { createBooking } from '../createBooking.ts';
import { pool } from '../db.ts';
import { isId, isSameBooking, toBookingError, validateBooking } from '../helpers.ts';
import { findSessionPlayerId } from '../session.ts';
import type { ApiError, Booking, NewBooking, PlayerBooking } from '../types.ts';

const unauthorized: ApiError = { code: 'UNAUTHORIZED', message: 'Please log in' };

export const bookingRoutes = async (app: FastifyInstance) => {
  app.post<{ Body: NewBooking; Headers: { 'idempotency-key'?: string } }>(
    '/bookings',
    async (request, reply) => {
      const playerId = await findSessionPlayerId(request.cookies[SESSION_COOKIE]);

      if (!playerId) {
        return reply.code(401).send(unauthorized);
      }

      const body = request.body;
      // Ключа нет: сохраним в базе NULL
      const key = request.headers['idempotency-key'] || null;

      if (!body) {
        const error: ApiError = { code: 'BAD_REQUEST', message: 'Request body is required' };
        return reply.code(400).send(error);
      }

      if (key && key.length > MAX_KEY_LENGTH) {
        const error: ApiError = { code: 'BAD_REQUEST', message: 'Idempotency-Key is too long' };
        return reply.code(400).send(error);
      }

      const errors = validateBooking(body);

      if (errors.length > 0) {
        const error: ApiError = {
          code: 'VALIDATION_ERROR',
          message: 'Invalid booking data',
          errors,
        };
        return reply.code(400).send(error);
      }

      try {
        const booking = await createBooking(body, playerId, key);

        if (booking) {
          return reply.code(201).send({ data: booking });
        }

        // Не добавили. Может, это повтор? Ищем бронь с таким ключом
        const found = await pool.query<Booking>(
          `SELECT ${BOOKING_COLUMNS} FROM bookings WHERE idempotency_key = $1`,
          [key],
        );
        const [saved] = found.rows;

        // Брони с таким ключом нет, значит слот занял кто-то другой
        if (!saved) {
          const error: ApiError = { code: 'SLOT_IS_BOOKED', message: 'Slot is already booked' };
          return reply.code(409).send(error);
        }

        // Ключ знакомый, а бронь другая или чужая
        if (saved.playerId !== playerId || !isSameBooking(saved, body)) {
          const error: ApiError = {
            code: 'IDEMPOTENCY_KEY_REUSED',
            message: 'This key was already used for another booking',
          };
          return reply.code(422).send(error);
        }

        return reply.code(201).send({ data: saved }); // повтор: та же бронь
      } catch (error) {
        const apiError = toBookingError(error);

        if (!apiError) {
          throw error; // такую ошибку не ждали: setErrorHandler ответит 500
        }

        return reply.code(apiError.status).send(apiError.body);
      }
    },
  );

  // Мои брони: будущие и те, что идут сейчас
  app.get('/bookings', async (request, reply) => {
    const playerId = await findSessionPlayerId(request.cookies[SESSION_COOKIE]);

    if (!playerId) {
      return reply.code(401).send(unauthorized);
    }

    // JOIN: названия корта и клуба приходят тем же запросом, без N+1
    const { rows: bookings } = await pool.query<PlayerBooking>(
      `SELECT bookings.id,
              bookings.start_time AS "startTime",
              bookings.end_time AS "endTime",
              bookings.price,
              courts.name AS "courtName",
              clubs.name AS "clubName"
       FROM bookings
       JOIN courts ON courts.id = bookings.court_id
       JOIN clubs ON clubs.id = courts.club_id
       WHERE bookings.player_id = $1 AND bookings.end_time > now()
       ORDER BY bookings.start_time`,
      [playerId],
    );

    return { data: bookings };
  });

  app.delete<{ Params: { id: string } }>('/bookings/:id', async (request, reply) => {
    const playerId = await findSessionPlayerId(request.cookies[SESSION_COOKIE]);

    if (!playerId) {
      return reply.code(401).send(unauthorized);
    }

    const id = Number(request.params.id);
    const notFound: ApiError = { code: 'BOOKING_NOT_FOUND', message: 'Booking not found' };

    if (!isId(id)) {
      return reply.code(404).send(notFound);
    }

    const result = await cancelBooking(id, playerId);

    if (result === 'NOT_FOUND') {
      return reply.code(404).send(notFound);
    }

    if (result === 'TOO_LATE') {
      const error: ApiError = {
        code: 'CANCELLATION_TOO_LATE',
        message: 'Less than 24 hours left, please contact the club',
      };
      return reply.code(409).send(error);
    }

    return reply.code(204).send(); // успех, тела нет
  });
};
