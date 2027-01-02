import { LATE_CANCEL_HOURS } from './constant.ts';
import { withTransaction } from './db.ts';

interface FoundBooking {
  playerId: number;
  clubId: number;
  price: number;
  isStarted: boolean;
  isLate: boolean;
}

// Админ отменяет бронь в своём клубе, деньги возвращаются игроку.
// Меньше LATE_CANCEL_HOURS до начала: только один раз для игрока в этом клубе
export const cancelBookingByAdmin = (id: number, adminId: number) =>
  withTransaction(async (client) => {
    // JOIN с club_admins: бронь чужого клуба просто не найдётся
    // FOR UPDATE OF bookings: второе нажатие подождёт первое и брони уже не найдёт
    const { rows } = await client.query<FoundBooking>(
      `SELECT bookings.player_id AS "playerId",
              courts.club_id AS "clubId",
              bookings.price,
              bookings.start_time <= now() AS "isStarted",
              bookings.start_time < now() + make_interval(hours => $3) AS "isLate"
       FROM bookings
       JOIN courts ON courts.id = bookings.court_id
       JOIN club_admins ON club_admins.club_id = courts.club_id
       WHERE bookings.id = $1 AND club_admins.player_id = $2
       FOR UPDATE OF bookings`,
      [id, adminId, LATE_CANCEL_HOURS],
    );
    const [booking] = rows;

    if (!booking) {
      return 'NOT_FOUND';
    }

    const { playerId, clubId, price, isStarted, isLate } = booking;

    if (isStarted) {
      return 'STARTED';
    }

    if (isLate) {
      // Метка уже есть: строка не добавится, rowCount будет 0
      const { rowCount } = await client.query(
        `INSERT INTO late_cancellations (player_id, club_id, admin_id)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [playerId, clubId, adminId],
      );

      if (rowCount === 0) {
        return 'LIMIT_REACHED';
      }
    }

    await client.query('DELETE FROM bookings WHERE id = $1', [id]);
    await client.query('UPDATE players SET balance = balance + $1 WHERE id = $2', [
      price,
      playerId,
    ]);

    return 'CANCELLED';
  });
