import { withTransaction } from './db.ts';
import type { Booking } from './types.ts';

// Удаляет бронь игрока и возвращает деньги. false: у него такой брони нет
export const cancelBooking = (id: number, playerId: number) =>
  withTransaction(async (client) => {
    const { rows } = await client.query<Pick<Booking, 'price'>>(
      'DELETE FROM bookings WHERE id = $1 AND player_id = $2 RETURNING price',
      [id, playerId],
    );
    const [booking] = rows;

    if (!booking) {
      return false;
    }

    await client.query('UPDATE players SET balance = balance + $1 WHERE id = $2', [
      booking.price,
      playerId,
    ]);

    return true;
  });
