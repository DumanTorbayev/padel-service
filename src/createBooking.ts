import { BOOKING_COLUMNS } from './constant.ts';
import { withTransaction } from './db.ts';
import { getBookingPrice } from './helpers.ts';
import type { Booking, NewBooking } from './types.ts';

// Создаёт бронь и списывает деньги. undefined: слот занят или ключ уже был
export const createBooking = (newBooking: NewBooking, playerId: number, key: string | null) =>
  withTransaction(async (client) => {
    const { courtId, startTime, endTime } = newBooking;
    const price = getBookingPrice(newBooking);

    const { rows } = await client.query<Booking>(
      `INSERT INTO bookings (court_id, player_id, start_time, end_time, idempotency_key, price)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT DO NOTHING
       RETURNING ${BOOKING_COLUMNS}`,
      [courtId, playerId, new Date(startTime), new Date(endTime), key, price],
    );
    const [booking] = rows;

    // Деньги списываем, только если бронь создана
    if (booking) {
      await client.query('UPDATE players SET balance = balance - $1 WHERE id = $2', [
        price,
        playerId,
      ]);
    }

    return booking;
  });
