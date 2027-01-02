-- Сессия: какому игроку принадлежит токен. Сам токен не храним, только его хеш
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  player_id  integer NOT NULL REFERENCES players (id) ON DELETE CASCADE, -- удалили игрока, удалились и сессии
  expires_at timestamptz NOT NULL
);
-- Чтобы быстро найти все сессии игрока: «выйти на всех устройствах»
CREATE INDEX sessions_player_id_idx ON sessions (player_id);
