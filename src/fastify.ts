import Fastify from 'fastify';
import { clubs } from './mock/padelClubs.ts';
import { bookings } from './mock/bookings.ts';
import type { ApiError, Booking, BookingWithId } from './types.ts';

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

// Дата-строка → число миллисекунд, числа удобно сравнивать
const toMs = (time: string) => new Date(time).getTime();

const isOverlapping = (a: Booking, b: Booking) => {
  const isBefore = toMs(a.endTime) <= toMs(b.startTime); // a целиком до b
  const isAfter = toMs(a.startTime) >= toMs(b.endTime); // a целиком после b
  return !isBefore && !isAfter; // не до и не после, значит пересекаются
};

app.post<{ Body: Booking }>('/bookings', async (request, reply) => {
  const body = request.body;

  // some вернёт true, если подошла хотя бы одна бронь
  const isBooked = bookings.some(
    (booking) => booking.courtId === body.courtId && isOverlapping(body, booking),
  );

  if (isBooked) {
    const error: ApiError = { code: 'SLOT_IS_BOOKED', message: 'Slot is already booked' };
    return reply.code(409).send(error);
  }

  // id стоит после ...body, чтобы клиент не мог подменить его своим
  const booking: BookingWithId = { ...body, id: bookings.length + 1 };
  bookings.push(booking);
  return reply.code(201).send({ data: booking });
});

app.listen({ port: 3001 }, function (err, address) {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
});
