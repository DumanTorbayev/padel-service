import type { PoolClient } from 'pg';
import { BOOKING_COLUMNS, MAX_UPCOMING_HOURS } from './constant.ts';
import { withTransaction } from './db.ts';
import { BookingLimitError, getBookingPrice } from './helpers.ts';
import type { Booking, NewBooking } from './types.ts';

// Держит ли игрок больше часов, чем можно. Брони в клубе, где он админ, не считаем
const isOverLimit = async (client: PoolClient, playerId: number) => {
  const { rows } = await client.query<{ isOver: boolean | null }>(
    `SELECT sum(end_time - start_time) > make_interval(hours => $2) AS "isOver"
     FROM bookings
     JOIN courts ON courts.id = bookings.court_id
     WHERE bookings.player_id = $1
       AND bookings.end_time > now()
       AND NOT EXISTS (
         SELECT 1 FROM club_admins
         WHERE club_admins.player_id = $1 AND club_admins.club_id = courts.club_id
       )`,
    [playerId, MAX_UPCOMING_HOURS],
  );

  return rows[0]?.isOver;
};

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

      // UPDATE занял строку игрока: другие его брони ждут, и сумма часов точная.
      // Ошибка отменит всю транзакцию: и бронь, и списание
      if (await isOverLimit(client, playerId)) {
        throw new BookingLimitError();
      }
    }

    return booking;
  });
