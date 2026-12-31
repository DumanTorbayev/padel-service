import type { FastifyInstance } from 'fastify';
import { pool } from '../db.ts';
import { getCourtSlots, isDate, isId } from '../helpers.ts';
import type { ApiError, Booking, PadelClub } from '../types.ts';

const MAX_LIMIT = 50;

export const clubRoutes = async (app: FastifyInstance) => {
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
    const { rows: clubs } = await pool.query<PadelClub>(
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

    return { data: clubs, meta: { total, page, limit } };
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
    const [club] = result.rows; // первая из найденных строк

    if (!club) {
      return reply.code(404).send(notFound);
    }

    return { data: club };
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

      const { rows: courts } = await pool.query<{ id: number; name: string }>(
        'SELECT id, name FROM courts WHERE club_id = $1 ORDER BY id',
        [clubId],
      );

      // Все брони клуба за день одним запросом. tstzrange как в индексе bookings_no_overlap
      const dayStart = new Date(`${date}T00:00:00+05:00`);
      const { rows: bookings } = await pool.query<Booking>(
        `SELECT bookings.id,
              bookings.court_id AS "courtId",
              bookings.player_id AS "playerId",
              bookings.start_time AS "startTime",
              bookings.end_time AS "endTime",
              bookings.price
       FROM bookings
       JOIN courts ON courts.id = bookings.court_id
       WHERE courts.club_id = $1
         AND tstzrange(bookings.start_time, bookings.end_time)
             && tstzrange($2::timestamptz, $2::timestamptz + interval '1 day')`,
        [clubId, dayStart],
      );

      const data = courts.map(({ id, name }) => ({
        id,
        name,
        slots: getCourtSlots(id, date, bookings),
      }));

      return { data };
    },
  );
};
