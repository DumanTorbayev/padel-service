import type { FastifyInstance } from 'fastify';
import { BOOKING_COLUMNS, MAX_KEY_LENGTH } from '../constant.ts';
import { pool } from '../db.ts';
import {
  getBookingPrice,
  isId,
  isSameBooking,
  toBookingError,
  validateBooking,
} from '../helpers.ts';
import type { ApiError, Booking, NewBooking } from '../types.ts';

export const bookingRoutes = async (app: FastifyInstance) => {
  app.post<{ Body: NewBooking; Headers: { 'idempotency-key'?: string } }>(
    '/bookings',
    async (request, reply) => {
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

      const { courtId, playerId, startTime, endTime } = body;

      try {
        // Слот занят или ключ уже есть: база ничего не добавит и вернёт 0 строк
        const inserted = await pool.query<Booking>(
          `INSERT INTO bookings (court_id, player_id, start_time, end_time, idempotency_key, price)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT DO NOTHING
         RETURNING ${BOOKING_COLUMNS}`,
          [courtId, playerId, new Date(startTime), new Date(endTime), key, getBookingPrice(body)],
        );
        const [booking] = inserted.rows;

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

        // Ключ знакомый, а бронь другая
        if (!isSameBooking(saved, body)) {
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

  app.delete<{ Params: { id: string } }>('/bookings/:id', async (request, reply) => {
    const id = Number(request.params.id);
    const notFound: ApiError = { code: 'BOOKING_NOT_FOUND', message: 'Booking not found' };

    if (!isId(id)) {
      return reply.code(404).send(notFound);
    }

    const { rowCount } = await pool.query('DELETE FROM bookings WHERE id = $1', [id]);

    // rowCount: сколько строк удалила база
    if (rowCount === 0) {
      return reply.code(404).send(notFound);
    }

    return reply.code(204).send(); // успех, тела нет
  });
};
