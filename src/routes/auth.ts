import type { FastifyInstance } from 'fastify';
import { SESSION_COOKIE, SESSION_SECONDS } from '../constant.ts';
import { validateNewPlayer } from '../helpers.ts';
import {
  returnLoginAttempt,
  takeLoginAttempt,
  takeRegistration,
  tooManyAttempts,
} from '../loginLimits.ts';
import { loginPlayer } from '../loginPlayer.ts';
import { registerPlayer } from '../registerPlayer.ts';
import { deleteSession } from '../session.ts';
import type { ApiError, Credentials, NewPlayer } from '../types.ts';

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

    const retryAfter = await takeRegistration(request.ip);

    if (retryAfter) {
      return reply.code(429).header('Retry-After', retryAfter).send(tooManyAttempts);
    }

    const player = await registerPlayer(body);

    if (!player) {
      const error: ApiError = { code: 'EMAIL_TAKEN', message: 'Email is already registered' };
      return reply.code(409).send(error);
    }

    return reply.code(201).send({ data: player });
  });

  app.post<{ Body: Credentials }>('/auth/login', async (request, reply) => {
    const body = request.body;

    if (typeof body?.email !== 'string' || typeof body.password !== 'string') {
      const error: ApiError = { code: 'BAD_REQUEST', message: 'email and password are required' };
      return reply.code(400).send(error);
    }

    const retryAfter = await takeLoginAttempt(request.ip, body.email);

    if (retryAfter) {
      return reply.code(429).header('Retry-After', retryAfter).send(tooManyAttempts);
    }

    const token = await loginPlayer(body);

    if (!token) {
      const error: ApiError = { code: 'INVALID_CREDENTIALS', message: 'Wrong email or password' };
      return reply.code(401).send(error);
    }

    await returnLoginAttempt(request.ip, body.email);

    reply.setCookie(SESSION_COOKIE, token, {
      httpOnly: true, // JavaScript на странице не прочитает куку
      secure: process.env.NODE_ENV === 'production', // на живом сайте только по HTTPS
      sameSite: 'lax', // чужой сайт не отправит POST с этой кукой
      path: '/', // для всех адресов API
      maxAge: SESSION_SECONDS,
    });

    return reply.code(204).send();
  });

  app.post('/auth/logout', async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];

    if (token) {
      await deleteSession(token); // в базе
    }

    reply.clearCookie(SESSION_COOKIE, { path: '/' }); // в браузере

    return reply.code(204).send(); // куки не было: игрок и так не вошёл, это не ошибка
  });
};
