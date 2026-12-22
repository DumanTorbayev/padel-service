import Fastify from 'fastify';
import { clubs } from './mock/padelClubs.ts';
import { bookings } from './mock/bookings.ts';
import type { Booking } from './types.ts';

const fastify = Fastify({
  logger: true,
});

fastify.get('/health', function (request, reply) {
  reply.send({ status: 'ok' });
});

fastify.get('/clubs', function (request, reply) {
  reply.send({ data: clubs });
});

fastify.post<{ Body: Omit<Booking, 'id'> }>('/bookings', async (request, reply) => {
  const body = request.body;
  const booking: Booking = { id: bookings.length + 1, ...body };

  bookings.push(booking);

  reply.code(201).send({ data: booking });
});

fastify.listen({ port: 3001 }, function (err, address) {
  if (err) {
    fastify.log.error(err);
    process.exit(1);
  }
});
