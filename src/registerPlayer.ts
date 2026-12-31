import argon2 from 'argon2';
import { pool } from './db.ts';
import type { NewPlayer, Player } from './types.ts';

// Создаёт игрока. undefined: такой email уже занят
export const registerPlayer = async ({ name, email, password }: NewPlayer) => {
  const passwordHash = await argon2.hash(password); // argon2id, соль внутри этой же строки

  // RETURNING без password_hash: хеш не должен уйти клиенту
  const { rows } = await pool.query<Player>(
    `INSERT INTO players (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, name, email, balance`,
    [name.trim(), email.toLowerCase(), passwordHash],
  );
  const [player] = rows;

  return player;
};
