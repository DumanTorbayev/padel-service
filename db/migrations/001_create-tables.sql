-- Нужно, чтобы сравнивать court_id внутри EXCLUDE
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE clubs (
  id       integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- номер выдаёт база
  name     text NOT NULL,
  city     text NOT NULL,
  address  text NOT NULL,
  logo     text,           -- без NOT NULL: логотипа может не быть
  contacts jsonb NOT NULL  -- список контактов в виде JSON
);

CREATE TABLE courts (
  id      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  club_id integer NOT NULL REFERENCES clubs (id),
  name    text NOT NULL
);
-- PostgreSQL не создаёт индекс для внешнего ключа сам
CREATE INDEX courts_club_id_idx ON courts (club_id);

CREATE TABLE players (
  id   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE bookings (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  court_id   integer NOT NULL REFERENCES courts (id),
  player_id  integer NOT NULL REFERENCES players (id),
  start_time timestamptz NOT NULL, -- момент времени, учитывает часовой пояс
  end_time   timestamptz NOT NULL,
  idempotency_key text UNIQUE,
  CHECK (end_time > start_time),   -- конец всегда позже начала
  CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
    court_id WITH =,                         -- тот же корт
    tstzrange(start_time, end_time) WITH &&  -- и время пересекается
  )
);
