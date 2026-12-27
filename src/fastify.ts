import Fastify from 'fastify';
import { clubs } from './mock/padelClubs.ts';
import { bookings } from './mock/bookings.ts';
import { courts } from './mock/courts.ts';
import type { ApiError, Booking, BookingWithId, PadelClub } from './types.ts';
import {
  validateBooking,
  isOverlapping,
  isDate,
  getCourtSlots,
  isId,
  savedRequests,
} from './helpers.ts';
import { pool } from './db.ts';
import type { FastifyError } from 'fastify';

const MAX_LIMIT = 50;

const app = Fastify({
  logger: true,
});

// Сюда попадают все ошибки, которые никто не обработал
app.setErrorHandler<FastifyError>((error, request, reply) => {
  const status = error.statusCode ?? 500; // у обычного бага статуса нет, значит 500

  if (status < 500) {
    const body: ApiError = { code: 'BAD_REQUEST', message: error.message };
    return reply.code(status).send(body);
  }

  request.log.error(error); // подробности только в лог
  const body: ApiError = { code: 'INTERNAL_ERROR', message: 'Internal server error' };
  return reply.code(500).send(body);
});

// А сюда — запросы на адреса, которых нет
app.setNotFoundHandler((request, reply) => {
  const body: ApiError = { code: 'ROUTE_NOT_FOUND', message: 'Route not found' };
  return reply.code(404).send(body);
});

app.get('/health', function (request, reply) {
  reply.send({ status: 'ok' });
});

app.get<{
  Querystring: { city?: string; sort?: string; order?: string; page?: string; limit?: string };
}>('/clubs', async (request, reply) => {
  // Не передали — берём значение после =
  const { city, sort = 'id', order = 'asc' } = request.query;

  // Из адреса всё приходит строками, поэтому Number. Не передали — 1 и 20
  const page = Number(request.query.page ?? 1);
  const limit = Number(request.query.limit ?? 20);

  if (sort !== 'id' && sort !== 'name') {
    const error: ApiError = { code: 'VALIDATION_ERROR', message: 'sort must be id or name' };
    return reply.code(400).send(error);
  }

  if (order !== 'asc' && order !== 'desc') {
    const error: ApiError = { code: 'VALIDATION_ERROR', message: 'order must be asc or desc' };
    return reply.code(400).send(error);
  }

  if (!Number.isInteger(page) || page < 1) {
    const error: ApiError = { code: 'VALIDATION_ERROR', message: 'page must be 1 or more' };
    return reply.code(400).send(error);
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    const error: ApiError = {
      code: 'VALIDATION_ERROR',
      message: `limit must be from 1 to ${MAX_LIMIT}`,
    };
    return reply.code(400).send(error);
  }

  // filter создаёт новый массив, поэтому sort не испортит исходный
  const result = clubs.filter((club) => city === undefined || club.city === city);

  result.sort((a, b) => {
    const diff = sort === 'name' ? a.name.localeCompare(b.name) : a.id - b.id;
    return order === 'desc' ? -diff : diff; // поменять знак = развернуть порядок
  });

  const offset = (page - 1) * limit; // сколько пропустить
  const data = result.slice(offset, offset + limit);

  // total считаем до slice, это число всех найденных клубов
  return { data, meta: { total: result.length, page, limit } };
});

app.get<{ Params: { id: string } }>('/clubs/:id', async (request, reply) => {
  const id = Number(request.params.id);
  const notFound: ApiError = { code: 'CLUB_NOT_FOUND', message: 'Club not found' };

  // /clubs/abc: такого клуба точно нет, базу не спрашиваем
  if (!isId(id)) {
    return reply.code(404).send(notFound);
  }

  // $1 это место для значения, само значение лежит в массиве
  const result = await pool.query<PadelClub>(
    'SELECT id, name, city, address, logo, contacts FROM clubs WHERE id = $1',
    [id],
  );
  const club = result.rows[0]; // rows это массив найденных строк

  if (!club) {
    return reply.code(404).send(notFound);
  }

  return { data: club };
});

let nextBookingId = 1;

app.post<{ Body: Booking; Headers: { 'idempotency-key'?: string } }>(
  '/bookings',
  async (request, reply) => {
    const body = request.body;
    const key = request.headers['idempotency-key']; // Node пишет заголовки маленькими буквами

    if (!body) {
      const error: ApiError = { code: 'BAD_REQUEST', message: 'Request body is required' };
      return reply.code(400).send(error);
    }

    const errors = validateBooking(body);

    if (errors.length > 0) {
      const error: ApiError = { code: 'VALIDATION_ERROR', message: 'Invalid booking data', errors };
      return reply.code(400).send(error);
    }

    const { courtId, playerId, startTime, endTime } = body;
    const requestText = JSON.stringify([courtId, playerId, startTime, endTime]);
    const saved = key ? savedRequests.get(key) : undefined;

    // Ключ знакомый, а бронь другая
    if (saved && saved.request !== requestText) {
      const error: ApiError = {
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'This key was already used for another booking',
      };
      return reply.code(422).send(error);
    }
    // Повтор: отдаём ту же бронь и ничего не создаём
    if (saved) {
      return reply.code(201).send({ data: saved.booking });
    }

    if (!courts.some((court) => court.id === body.courtId)) {
      const error: ApiError = { code: 'COURT_NOT_FOUND', message: 'Court not found' };
      return reply.code(404).send(error);
    }

    // some вернёт true, если подошла хотя бы одна бронь
    const isBooked = bookings.some(
      (booking) => booking.courtId === body.courtId && isOverlapping(body, booking),
    );

    if (isBooked) {
      const error: ApiError = { code: 'SLOT_IS_BOOKED', message: 'Slot is already booked' };
      return reply.code(409).send(error);
    }

    const booking: BookingWithId = { id: nextBookingId++, courtId, playerId, startTime, endTime };

    bookings.push(booking);

    if (key) {
      savedRequests.set(key, { request: requestText, booking });
    }

    return reply.code(201).send({ data: booking });
  },
);

app.delete<{ Params: { id: string } }>('/bookings/:id', async (request, reply) => {
  const id = Number(request.params.id);

  // findIndex возвращает номер элемента в массиве или -1, если не нашёл
  const index = bookings.findIndex((booking) => booking.id === id);

  if (index === -1) {
    const error: ApiError = { code: 'BOOKING_NOT_FOUND', message: 'Booking not found' };
    return reply.code(404).send(error);
  }

  bookings.splice(index, 1); // удалить 1 элемент, начиная с index
  return reply.code(204).send(); // успех, тела нет
});

// Querystring — тип параметров после ?
app.get<{ Params: { id: string }; Querystring: { date: string } }>(
  '/clubs/:id/slots',
  async (request, reply) => {
    const clubId = Number(request.params.id);
    const { date } = request.query;

    if (!isDate(date)) {
      const error: ApiError = { code: 'VALIDATION_ERROR', message: 'Invalid date' };
      return reply.code(400).send(error);
    }

    if (!clubs.some((club) => club.id === clubId)) {
      const error: ApiError = { code: 'CLUB_NOT_FOUND', message: 'Club not found' };
      return reply.code(404).send(error);
    }

    const data = courts
      .filter((court) => court.clubId === clubId) // только корты этого клуба
      .map((court) => ({
        id: court.id,
        name: court.name,
        slots: getCourtSlots(court.id, date, bookings),
      }));

    return { data };
  },
);

app.listen({ port: 3001 }, function (err, address) {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
});
