-- Очистить таблицы и начать id снова с 1
TRUNCATE bookings, courts, players, clubs RESTART IDENTITY;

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

INSERT INTO players (name) VALUES
  ('Игрок 1'),
  ('Игрок 2'),
  ('Игрок 3');

INSERT INTO bookings (court_id, player_id, start_time, end_time) VALUES
  (1, 1, '2026-12-28T19:00:00+05:00', '2026-12-28T20:00:00+05:00'),
  (2, 2, '2026-12-28T17:00:00+05:00', '2026-12-28T18:00:00+05:00'),
  (3, 3, '2026-12-28T19:00:00+05:00', '2026-12-28T20:30:00+05:00');

INSERT INTO players (name) VALUES
  ('Игрок 1'),
  ('Игрок 2'),
  ('Игрок 3');
