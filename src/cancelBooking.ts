import { withTransaction } from './db.ts';
import type { Booking } from './types.ts';

// Удаляет бронь и возвращает деньги. false: такой брони нет
export const cancelBooking = (id: number) =>
  withTransaction(async (client) => {
    const { rows } = await client.query<Pick<Booking, 'playerId' | 'price'>>(
      'DELETE FROM bookings WHERE id = $1 RETURNING player_id AS "playerId", price',
      [id],
    );
    const [booking] = rows;

    if (!booking) {
      return false;
    }

    const { playerId, price } = booking;
    await client.query('UPDATE players SET balance = balance + $1 WHERE id = $2', [
      price,
      playerId,
    ]);

    return true;
  });
