-- Сколько игрок заплатил. Старые брони сделаны до оплаты, у них 0
ALTER TABLE bookings
  ADD COLUMN price integer NOT NULL DEFAULT 0 CHECK (price >= 0);

-- Для новых броней цену обязан передать сервер
ALTER TABLE bookings
  ALTER COLUMN price DROP DEFAULT;
