import type { FastifyError } from 'fastify';
import Fastify from 'fastify';
import { pool } from './db.ts';
import {
  getCourtSlots,
  isDate,
  isId,
  isOverlapping,
  savedRequests,
  validateBooking,
  toBooking,
} from './helpers.ts';
import { bookings } from './mock/bookings.ts';
import { courts } from './mock/courts.ts';
import { clubs } from './mock/padelClubs.ts';
import type { ApiError, Booking, BookingWithId, PadelClub, BookingRow } from './types.ts';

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
app.setNotFoundHandler((_request, reply) => {
  const body: ApiError = { code: 'ROUTE_NOT_FOUND', message: 'Route not found' };
  return reply.code(404).send(body);
});

app.get('/health', (_request, reply) => {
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

  if (!Number.isSafeInteger(page) || page < 1) {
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

  const direction = order === 'desc' ? 'DESC' : 'ASC';
  const offset = (page - 1) * limit; // сколько пропустить

  // sort можно вставить в текст: выше проверено, что это только id или name
  const clubsResult = await pool.query<PadelClub>(
    `SELECT id, name, city, address, logo, contacts
     FROM clubs
     WHERE $1::text IS NULL OR city = $1
     ORDER BY ${sort} ${direction}, id
     LIMIT $2 OFFSET $3`,
    [city, limit, offset],
  );

  // Сколько всего клубов подошло, без учёта страниц
  const countResult = await pool.query<{ total: number }>(
    'SELECT count(*)::integer AS total FROM clubs WHERE $1::text IS NULL OR city = $1',
    [city],
  );
  const total = countResult.rows[0]?.total ?? 0;

  return { data: clubsResult.rows, meta: { total, page, limit } };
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

    const notFound: ApiError = { code: 'CLUB_NOT_FOUND', message: 'Club not found' };

    if (!isId(clubId)) {
      return reply.code(404).send(notFound);
    }

    const clubResult = await pool.query('SELECT 1 FROM clubs WHERE id = $1', [clubId]);

    if (clubResult.rows.length === 0) {
      return reply.code(404).send(notFound);
    }

    const courtsResult = await pool.query<{ id: number; name: string }>(
      'SELECT id, name FROM courts WHERE club_id = $1 ORDER BY id',
      [clubId],
    );

    // Все брони клуба за день одним запросом
    const dayStart = new Date(`${date}T00:00:00+05:00`);
    const bookingsResult = await pool.query<BookingRow>(
      `SELECT bookings.id,
              bookings.court_id AS "courtId",
              bookings.player_id AS "playerId",
              bookings.start_time AS "startTime",
              bookings.end_time AS "endTime"
       FROM bookings
       JOIN courts ON courts.id = bookings.court_id
       WHERE courts.club_id = $1
         AND bookings.start_time < $2::timestamptz + interval '1 day'
         AND bookings.end_time > $2::timestamptz`,
      [clubId, dayStart],
    );
    const dayBookings = bookingsResult.rows.map(toBooking);

    const data = courtsResult.rows.map((court) => ({
      id: court.id,
      name: court.name,
      slots: getCourtSlots(court.id, date, dayBookings),
    }));

    return { data };
  },
);

app.listen({ port: 3001 }, (err, _address) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
});
