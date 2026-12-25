import type { FieldError, Booking } from './types.ts';

// Дата-строка → число миллисекунд, числа удобно сравнивать
const toMs = (time: string) => new Date(time).getTime();

// Это строка, и из неё получается настоящая дата. new Date('завтра') даёт NaN
const isDateTime = (time: unknown) => typeof time === 'string' && !Number.isNaN(toMs(time));

export const isOverlapping = (a: Booking, b: Booking) => {
  const isBefore = toMs(a.endTime) <= toMs(b.startTime); // a целиком до b
  const isAfter = toMs(a.startTime) >= toMs(b.endTime); // a целиком после b
  return !isBefore && !isAfter; // не до и не после, значит пересекаются
};

// Собирает все ошибки сразу, чтобы фронт подсветил все поля за один раз
export const validateBooking = (body: Booking): FieldError[] => {
  const errors: FieldError[] = [];

  if (!Number.isInteger(body.courtId)) {
    errors.push({
      field: 'courtId',
      code: 'INVALID_FORMAT',
      message: 'courtId must be an integer',
    });
  }
  if (!Number.isInteger(body.playerId)) {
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

  return errors;
};
