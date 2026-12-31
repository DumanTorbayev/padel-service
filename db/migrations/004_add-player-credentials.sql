-- У старых игроков нет email и пароля: ставим временные значения, войти с ними нельзя
ALTER TABLE players
  ADD COLUMN email text,
  ADD COLUMN password_hash text;

UPDATE players SET email = 'player' || id || '@example.com', password_hash = 'no-password';

-- Теперь пустых значений нет, и можно включить правила
ALTER TABLE players
  ALTER COLUMN email SET NOT NULL,
  ALTER COLUMN password_hash SET NOT NULL,
  ADD CONSTRAINT players_email_unique UNIQUE (email),
  ADD CONSTRAINT players_email_lowercase CHECK (email = lower(email));
