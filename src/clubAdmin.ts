import { pool } from './db.ts';

// Есть ли в club_admins пара «этот игрок и этот клуб»
export const isClubAdmin = async (playerId: number, clubId: number) => {
  const { rows } = await pool.query(
    'SELECT 1 FROM club_admins WHERE player_id = $1 AND club_id = $2',
    [playerId, clubId],
  );

  return rows.length > 0;
};
