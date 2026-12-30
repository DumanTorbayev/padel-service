-- Баланс в тенге, целое число. В минус уйти нельзя
ALTER TABLE players
  ADD COLUMN balance integer NOT NULL DEFAULT 0,
  ADD CONSTRAINT players_balance_not_negative CHECK (balance >= 0);
