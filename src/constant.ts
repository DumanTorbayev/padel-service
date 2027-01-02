export const MAX_ID = 2147483647;
export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 23;
export const SLOT_PRICE = 20000;
export const BOOKING_FIELDS = ['courtId', 'startTime', 'endTime'];
export const FREE_CANCEL_HOURS = 24; // позже отменяет только админ клуба
export const LATE_CANCEL_HOURS = 1; // ещё позже админ отменяет один раз на игрока
export const MAX_KEY_LENGTH = 255;
export const PLAYER_FIELDS = ['name', 'email', 'password'];
export const MAX_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 254;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const SESSION_COOKIE = 'session';
export const SESSION_SECONDS = 7 * 24 * 60 * 60; // 7 дней

// Колонки брони с именами из API
export const BOOKING_COLUMNS = `
  id,
  court_id AS "courtId",
  player_id AS "playerId",
  start_time AS "startTime",
  end_time AS "endTime",
  price
`;
