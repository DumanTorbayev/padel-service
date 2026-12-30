export const MAX_ID = 2147483647;
export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 23;
export const SLOT_PRICE = 20000;
export const BOOKING_FIELDS = ['courtId', 'playerId', 'startTime', 'endTime'];
export const MAX_KEY_LENGTH = 255;

// Колонки брони с именами из API
export const BOOKING_COLUMNS = `
  id,
  court_id AS "courtId",
  player_id AS "playerId",
  start_time AS "startTime",
  end_time AS "endTime",
  price
`;
