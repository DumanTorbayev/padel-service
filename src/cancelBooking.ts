import { FREE_CANCEL_HOURS } from './constant.ts';
import { withTransaction } from './db.ts';

// Отменяет бронь игрока и возвращает деньги, если до начала больше FREE_CANCEL_HOURS
export const cancelBooking = (id: number, playerId: number) =>
  withTransaction(async (client) => {
    // FOR UPDATE: второй такой же запрос подождёт, и деньги не вернутся дважды
    const { rows } = await client.query<{ price: number; isLate: boolean }>(
      `SELECT price, start_time < now() + make_interval(hours => $3) AS "isLate"
       FROM bookings
       WHERE id = $1 AND player_id = $2
       FOR UPDATE`,
      [id, playerId, FREE_CANCEL_HOURS],
    );
    const [booking] = rows;

    if (!booking) {
      return 'NOT_FOUND';
    }

    if (booking.isLate) {
      return 'TOO_LATE';
    }

    await client.query('DELETE FROM bookings WHERE id = $1', [id]);
    await client.query('UPDATE players SET balance = balance + $1 WHERE id = $2', [
      booking.price,
      playerId,
    ]);

    return 'CANCELLED';
  });
