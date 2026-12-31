import type { FastifyInstance } from 'fastify';
import { validateNewPlayer } from '../helpers.ts';
import { registerPlayer } from '../registerPlayer.ts';
import type { ApiError, NewPlayer } from '../types.ts';

export const authRoutes = async (app: FastifyInstance) => {
  app.post<{ Body: NewPlayer }>('/auth/register', async (request, reply) => {
    const body = request.body;

    if (!body) {
      const error: ApiError = { code: 'BAD_REQUEST', message: 'Request body is required' };
      return reply.code(400).send(error);
    }

    const errors = validateNewPlayer(body);

    if (errors.length > 0) {
      const error: ApiError = { code: 'VALIDATION_ERROR', message: 'Invalid player data', errors };
      return reply.code(400).send(error);
    }

    const player = await registerPlayer(body);

    if (!player) {
      const error: ApiError = { code: 'EMAIL_TAKEN', message: 'Email is already registered' };
      return reply.code(409).send(error);
    }

    return reply.code(201).send({ data: player });
  });
};
