import { DatabaseError } from 'pg';
import {
  BOOKING_FIELDS,
  CLOSE_HOUR,
  MAX_EMAIL_LENGTH,
  MAX_ID,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MAX_UPCOMING_HOURS,
  MIN_PASSWORD_LENGTH,
  OPEN_HOUR,
  PLAYER_FIELDS,
  SLOT_PRICE,
} from './constant.ts';
import type {
  ApiError,
  Booking,
  FieldError,
  NewBooking,
  NewPlayer,
  Slot,
  TimeRange,
} from './types.ts';

// Дата → число миллисекунд, числа удобно сравнивать
const toMs = (time: string | Date) => new Date(time).getTime();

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

// Поля, которых нет в списке разрешённых. Object.keys даёт названия всех полей от клиента
const getUnknownFields = (body: object, allowedFields: string[]): FieldError[] =>
  Object.keys(body)
    .filter((field) => !allowedFields.includes(field))
    .map((field) => ({ field, code: 'UNKNOWN_FIELD', message: `${field} is not allowed` }));

// Собирает все ошибки сразу, чтобы фронт подсветил все поля за один раз
export const validateBooking = (body: NewBooking): FieldError[] => {
  const errors: FieldError[] = [];

  if (!isId(body.courtId)) {
    errors.push({
      field: 'courtId',
      code: 'INVALID_FORMAT',
      message: 'courtId must be an integer',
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

  return [...errors, ...getUnknownFields(body, BOOKING_FIELDS)];
};

export const isName = (name: unknown) =>
  typeof name === 'string' && name.trim() !== '' && name.length <= MAX_NAME_LENGTH;

// Простая проверка: что-то@что-то.что-то, без пробелов
const isEmail = (email: unknown) =>
  typeof email === 'string' &&
  email.length <= MAX_EMAIL_LENGTH &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const isPassword = (password: unknown) =>
  typeof password === 'string' &&
  password.length >= MIN_PASSWORD_LENGTH &&
  password.length <= MAX_PASSWORD_LENGTH;

export const validateNewPlayer = (body: NewPlayer): FieldError[] => {
  const errors: FieldError[] = [];

  if (!isName(body.name)) {
    errors.push({ field: 'name', code: 'INVALID_FORMAT', message: 'name is required' });
  }
  if (!isEmail(body.email)) {
    errors.push({ field: 'email', code: 'INVALID_FORMAT', message: 'email is not valid' });
  }
  if (!isPassword(body.password)) {
    errors.push({
      field: 'password',
      code: 'INVALID_LENGTH',
      message: `password must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters`,
    });
  }

  return [...errors, ...getUnknownFields(body, PLAYER_FIELDS)];
};

// Формат 2026-12-25, и это похоже на настоящую дату
export const isDate = (date: unknown) =>
  typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(toMs(date));

// Все клетки одного корта за день
export const getCourtSlots = (courtId: number, date: string, bookings: Booking[]): Slot[] => {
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

// Игрок хочет держать больше часов, чем разрешено
export class BookingLimitError extends Error {}

// Ошибка брони → ответ клиенту. undefined: такую ошибку мы не ждали
export const toBookingError = (error: unknown): { status: number; body: ApiError } | undefined => {
  if (error instanceof BookingLimitError) {
    const message = `You can hold up to ${MAX_UPCOMING_HOURS} hours of upcoming bookings`;
    return { status: 409, body: { code: 'BOOKING_LIMIT_REACHED', message } };
  }

  if (!(error instanceof DatabaseError)) {
    return undefined;
  }

  // constraint: имя ограничения, которое нарушено
  switch (error.constraint) {
    case 'bookings_court_id_fkey':
      return { status: 404, body: { code: 'COURT_NOT_FOUND', message: 'Court not found' } };
    case 'bookings_player_id_fkey':
      return { status: 404, body: { code: 'PLAYER_NOT_FOUND', message: 'Player not found' } };
    case 'players_balance_not_negative':
      return { status: 409, body: { code: 'INSUFFICIENT_FUNDS', message: 'Not enough money' } };
    default:
      return undefined;
  }
};

// Повтор того же запроса: корт и время совпадают
export const isSameBooking = (a: Booking, b: NewBooking) => {
  return (
    a.courtId === b.courtId &&
    toMs(a.startTime) === toMs(b.startTime) &&
    toMs(a.endTime) === toMs(b.endTime)
  );
};

// Цена за всё время брони: 1,5 часа стоят 30 000
export const getBookingPrice = ({ startTime, endTime }: TimeRange) => {
  const hours = (toMs(endTime) - toMs(startTime)) / 3_600_000; // миллисекунд в часе
  return Math.round(hours * SLOT_PRICE);
};
