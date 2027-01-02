import type { FastifyInstance } from 'fastify';
import { isClubAdmin } from '../clubAdmin.ts';
import { SESSION_COOKIE } from '../constant.ts';
import { pool } from '../db.ts';
import { isId, isName } from '../helpers.ts';
import { findSessionPlayerId, unauthorized } from '../session.ts';
import type { ApiError, Court } from '../types.ts';

export const courtRoutes = async (app: FastifyInstance) => {
  app.patch<{ Params: { id: string }; Body: { name: string } }>(
    '/courts/:id',
    async (request, reply) => {
      // 1. Кто ты?
      const playerId = await findSessionPlayerId(request.cookies[SESSION_COOKIE]);

      if (!playerId) {
        return reply.code(401).send(unauthorized);
      }

      // 2. Есть ли такой корт и чей он?
      const id = Number(request.params.id);
      const notFound: ApiError = { code: 'COURT_NOT_FOUND', message: 'Court not found' };

      if (!isId(id)) {
        return reply.code(404).send(notFound);
      }

      const found = await pool.query<{ clubId: number }>(
        'SELECT club_id AS "clubId" FROM courts WHERE id = $1',
        [id],
      );
      const [court] = found.rows;

      if (!court) {
        return reply.code(404).send(notFound);
      }

      // 3. Можно ли тебе?
      if (!(await isClubAdmin(playerId, court.clubId))) {
        const error: ApiError = { code: 'FORBIDDEN', message: 'Only a club admin can do this' };
        return reply.code(403).send(error);
      }

      // 4. Верные ли данные?
      const name = request.body?.name;

      if (!isName(name)) {
        const error: ApiError = { code: 'VALIDATION_ERROR', message: 'name is required' };
        return reply.code(400).send(error);
      }

      const { rows } = await pool.query<Court>(
        'UPDATE courts SET name = $1 WHERE id = $2 RETURNING id, club_id AS "clubId", name',
        [name.trim(), id],
      );

      return { data: rows[0] };
    },
  );
};
