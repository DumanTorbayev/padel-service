import cookie from '@fastify/cookie';
import type { FastifyError } from 'fastify';
import Fastify from 'fastify';
import { adminRoutes } from './routes/admin.ts';
import { authRoutes } from './routes/auth.ts';
import { bookingRoutes } from './routes/bookings.ts';
import { clubRoutes } from './routes/clubs.ts';
import { courtRoutes } from './routes/courts.ts';
import type { ApiError } from './types.ts';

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

app.register(cookie); // учит Fastify читать и ставить куки
app.register(authRoutes);
app.register(clubRoutes);
app.register(bookingRoutes);
app.register(courtRoutes);
app.register(adminRoutes);

app.listen({ port: 3001 }, (err, _address) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
});
