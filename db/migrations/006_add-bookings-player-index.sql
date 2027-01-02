-- Чтобы «Мои брони» не читали брони всех игроков
CREATE INDEX bookings_player_id_idx ON bookings (player_id);
