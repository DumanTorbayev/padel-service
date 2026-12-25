import Fastify from 'fastify';
import { clubs } from './mock/padelClubs.ts';
import { bookings } from './mock/bookings.ts';
import type { ApiError, Booking } from './types.ts';

const app = Fastify({
  logger: true,
});

app.get('/health', function (request, reply) {
  reply.send({ status: 'ok' });
});

app.get('/clubs', function (request, reply) {
  reply.send({ data: clubs });
});

app.get<{ Params: { id: string } }>('/clubs/:id', async (request, reply) => {
  const { id } = request.params;

  const currentClub = clubs.find((item) => item.id === +id);

  if (!currentClub) {
    const error: ApiError = {
      code: 'CLUB_NOT_FOUND',
      message: 'Club not found',
    };
    reply.code(404).send(error);

    return;
  }

  reply.code(200).send({ data: currentClub });
});

app.post<{ Body: Omit<Booking, 'id'> }>('/bookings', async (request, reply) => {
  const body = request.body;

  console.log(body);

  const booking: Booking = { id: bookings.length + 1, ...body };

  bookings.push(booking);

  reply.code(201).send({ data: booking });
});

app.listen({ port: 3001 }, function (err, address) {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
});
