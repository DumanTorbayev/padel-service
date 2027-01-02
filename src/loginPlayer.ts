import argon2 from 'argon2';
import { pool } from './db.ts';
import { createSession } from './session.ts';
import type { Credentials } from './types.ts';

// Фальшивый хеш: по нему проверяем пароль, когда игрока с таким email нет
const FAKE_HASH = await argon2.hash('fake-password');

// Возвращает токен сессии. undefined: неверный email или пароль
export const loginPlayer = async ({ email, password }: Credentials) => {
  const { rows } = await pool.query<{ id: number; passwordHash: string }>(
    'SELECT id, password_hash AS "passwordHash" FROM players WHERE email = $1',
    [email.toLowerCase()],
  );
  const [player] = rows;

  // argon2 работает всегда, поэтому по времени ответа не понять, есть ли такой email
  const isPasswordCorrect = await argon2.verify(player?.passwordHash ?? FAKE_HASH, password);

  if (!player || !isPasswordCorrect) {
    return undefined;
  }

  return createSession(player.id);
};
