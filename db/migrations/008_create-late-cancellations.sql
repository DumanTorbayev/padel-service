-- Метка: игрок уже использовал свою позднюю отмену в этом клубе
CREATE TABLE late_cancellations (
  player_id    integer NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  club_id      integer NOT NULL REFERENCES clubs (id) ON DELETE CASCADE,
  admin_id     integer NOT NULL REFERENCES players (id), -- кто отменил
  cancelled_at timestamptz NOT NULL DEFAULT now(),       -- когда
  PRIMARY KEY (player_id, club_id)                       -- одна отмена на игрока в клубе
);
