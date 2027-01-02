-- Кто каким клубом управляет. У клуба может быть несколько админов, у игрока несколько клубов
CREATE TABLE club_admins (
  player_id integer NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  club_id   integer NOT NULL REFERENCES clubs (id) ON DELETE CASCADE,
  PRIMARY KEY (player_id, club_id) -- одна и та же пара не запишется дважды
);
