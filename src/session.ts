import { createHash, randomBytes } from 'node:crypto';
import { SESSION_SECONDS } from './constant.ts';
import { pool } from './db.ts';
import type { ApiError } from './types.ts';

// Ответ 401 для всех маршрутов, где нужен вход
export const unauthorized: ApiError = { code: 'UNAUTHORIZED', message: 'Please log in' };

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

// Запоминает вход игрока и возвращает токен. В базу попадает только хеш токена
export const createSession = async (playerId: number) => {
  const token = randomBytes(32).toString('base64url'); // base64url: байты → буквы и цифры

  await pool.query(
    `INSERT INTO sessions (token_hash, player_id, expires_at)
     VALUES ($1, $2, now() + make_interval(secs => $3))`,
    [hashToken(token), playerId, SESSION_SECONDS],
  );

  return token;
};

// Чей это токен. undefined: токена нет, он неверный или срок истёк
export const findSessionPlayerId = async (token: string | undefined) => {
  if (!token) {
    return undefined;
  }

  const { rows } = await pool.query<{ playerId: number }>(
    `SELECT player_id AS "playerId" FROM sessions
     WHERE token_hash = $1 AND expires_at > now()`,
    [hashToken(token)],
  );

  return rows[0]?.playerId;
};

// Завершает сессию: токен сразу перестаёт работать
export const deleteSession = (token: string) =>
  pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
