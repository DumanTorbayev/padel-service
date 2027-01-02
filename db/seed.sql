-- Очистить таблицы и начать id снова с 1
TRUNCATE late_cancellations, club_admins, sessions, bookings, courts, players, clubs RESTART IDENTITY;

INSERT INTO clubs (name, city, address, logo, contacts) VALUES
  ('Padel Karaganda', 'Караганда', 'ул. Примерная, 10', 'https://placehold.co/200x200?text=PK',
   '[{"type": "phone", "value": "+7 700 000 00 01"}, {"type": "instagram", "value": "@padel_karaganda_example"}]'),
  ('Smash Padel Club', 'Алматы', 'ул. Примерная, 25', 'https://placehold.co/200x200?text=SPC',
   '[{"type": "phone", "value": "+7 700 000 00 02"}, {"type": "whatsapp", "value": "+7 700 000 00 02"}, {"type": "email", "value": "smash@example.com"}]'),
  ('Astana Padel Arena', 'Астана', 'пр. Примерный, 5', 'https://placehold.co/200x200?text=APA',
   '[{"type": "phone", "value": "+7 700 000 00 03"}, {"type": "email", "value": "arena@example.com"}]'),
  ('Bandeja Club', 'Алматы', 'ул. Примерная, 48', 'https://placehold.co/200x200?text=BC',
   '[{"type": "phone", "value": "+7 700 000 00 04"}]'),
  ('Vibora Padel', 'Шымкент', 'ул. Примерная, 7', 'https://placehold.co/200x200?text=VP',
   '[{"type": "phone", "value": "+7 700 000 00 05"}]');

INSERT INTO courts (club_id, name) VALUES
  (1, 'Корт 1'),
  (1, 'Корт 2'),
  (2, 'Корт 1');

-- Пароль у всех тестовых игроков: padel2026
INSERT INTO players (name, email, password_hash, balance) VALUES
  ('Игрок 1', 'player1@example.com', '$argon2id$v=19$m=65536,t=3,p=4$h+fI16ROIKNwzm3kh6lHgg$6LCjw8Xk8Gl54CnJig1vhybnxNSbIRgcTVVxjSo+Wno', 50000),
  ('Игрок 2', 'player2@example.com', '$argon2id$v=19$m=65536,t=3,p=4$Dt5U6ETV5tlGZsB3vMvB4g$44NdDFCfr7weq5DaqfKRwlzoZNi8JHoDVi4CCk/+MMw', 50000),
  ('Игрок 3', 'player3@example.com', '$argon2id$v=19$m=65536,t=3,p=4$88vnmR+g7DDbnwrsrqDJuQ$AW/HVFizRy31zsbJFKzhqt9FwfW5g/3OkgVrTFZkML0', 50000);

-- Игрок 1 управляет клубом 1
INSERT INTO club_admins (player_id, club_id) VALUES (1, 1);

INSERT INTO bookings (court_id, player_id, start_time, end_time, price) VALUES
  (1, 1, '2026-12-28T19:00:00+05:00', '2026-12-28T20:00:00+05:00', 20000),
  (2, 2, '2026-12-28T17:00:00+05:00', '2026-12-28T18:00:00+05:00', 20000),
  (3, 3, '2026-12-28T19:00:00+05:00', '2026-12-28T20:30:00+05:00', 30000);
