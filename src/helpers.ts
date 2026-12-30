import { DatabaseError } from 'pg';
import { BOOKING_FIELDS, CLOSE_HOUR, MAX_ID, OPEN_HOUR, SLOT_PRICE } from './constant.ts';
import type {
  ApiError,
  Booking,
  BookingRow,
  BookingWithId,
  FieldError,
  PaidBooking,
  Slot,
  TimeRange,
} from './types.ts';

// Дата-строка → число миллисекунд, числа удобно сравнивать
const toMs = (time: string) => new Date(time).getTime();

// Это строка, и из неё получается настоящая дата. new Date('завтра') даёт NaN
const isDateTime = (time: unknown) => typeof time === 'string' && !Number.isNaN(toMs(time));

const isOverlapping = (a: TimeRange, b: TimeRange) => {
  const isBefore = toMs(a.endTime) <= toMs(b.startTime); // a целиком до b
  const isAfter = toMs(a.startTime) >= toMs(b.endTime); // a целиком после b
  return !isBefore && !isAfter; // не до и не после, значит пересекаются
};

// ('2026-12-25', 8) → '2026-12-25T08:00:00+05:00'
const toDateTime = (date: string, hour: number) =>
  `${date}T${String(hour).padStart(2, '0')}:00:00+05:00`;

// Собирает все ошибки сразу, чтобы фронт подсветил все поля за один раз
export const validateBooking = (body: Booking): FieldError[] => {
  const errors: FieldError[] = [];

  if (!isId(body.courtId)) {
    errors.push({
      field: 'courtId',
      code: 'INVALID_FORMAT',
      message: 'courtId must be an integer',
    });
  }
  if (!isId(body.playerId)) {
    errors.push({
      field: 'playerId',
      code: 'INVALID_FORMAT',
      message: 'playerId must be an integer',
    });
  }
  if (!isDateTime(body.startTime)) {
    errors.push({
      field: 'startTime',
      code: 'INVALID_FORMAT',
      message: 'startTime must be a date-time',
    });
  }
  if (!isDateTime(body.endTime)) {
    errors.push({
      field: 'endTime',
      code: 'INVALID_FORMAT',
      message: 'endTime must be a date-time',
    });
  }
  if (toMs(body.startTime) >= toMs(body.endTime)) {
    errors.push({
      field: 'endTime',
      code: 'INVALID_RANGE',
      message: 'endTime must be after startTime',
    });
  }

  // Object.keys даёт названия всех полей, которые прислал клиент
  for (const field of Object.keys(body)) {
    if (!BOOKING_FIELDS.includes(field)) {
      errors.push({ field, code: 'UNKNOWN_FIELD', message: `${field} is not allowed` });
    }
  }

  return errors;
};

// Формат 2026-12-25, и это похоже на настоящую дату
export const isDate = (date: unknown) =>
  typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(toMs(date));

// Все клетки одного корта за день
export const getCourtSlots = (courtId: number, date: string, bookings: BookingWithId[]): Slot[] => {
  const slots: Slot[] = [];

  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
    const range = { startTime: toDateTime(date, hour), endTime: toDateTime(date, hour + 1) };
    const isBooked = bookings.some(
      (booking) => booking.courtId === courtId && isOverlapping(range, booking),
    );

    if (isBooked) {
      slots.push({ ...range, status: 'booked' });
    } else {
      slots.push({ ...range, status: 'free', price: SLOT_PRICE });
    }
  }

  return slots;
};

// Самое большое число, которое помещается в колонку integer
export const isId = (id: number) => Number.isInteger(id) && id > 0 && id <= MAX_ID;

// Бронь из базы → бронь из контракта API
export const toBooking = (row: BookingRow): PaidBooking => ({
  ...row,
  startTime: row.startTime.toISOString(),
  endTime: row.endTime.toISOString(),
});

// Ошибка базы → ответ клиенту. undefined: такую ошибку мы не ждали
export const toBookingError = (error: unknown): { status: number; body: ApiError } | undefined => {
  if (!(error instanceof DatabaseError)) {
    return undefined;
  }

  // constraint: имя ограничения, которое нарушено
  switch (error.constraint) {
    case 'bookings_court_id_fkey':
      return { status: 404, body: { code: 'COURT_NOT_FOUND', message: 'Court not found' } };
    case 'bookings_player_id_fkey':
      return { status: 404, body: { code: 'PLAYER_NOT_FOUND', message: 'Player not found' } };
    default:
      return undefined;
  }
};

// Повтор того же запроса: корт, игрок и время совпадают
export const isSameBooking = (a: Booking, b: Booking) => {
  return (
    a.courtId === b.courtId &&
    a.playerId === b.playerId &&
    toMs(a.startTime) === toMs(b.startTime) &&
    toMs(a.endTime) === toMs(b.endTime)
  );
};

// Цена за всё время брони: 1,5 часа стоят 30 000
export const getBookingPrice = ({ startTime, endTime }: TimeRange) => {
  const hours = (toMs(endTime) - toMs(startTime)) / 3_600_000; // миллисекунд в часе
  return Math.round(hours * SLOT_PRICE);
};
