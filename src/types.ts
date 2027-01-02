type ID = {
  id: number;
};

interface PhoneContact {
  type: 'phone';
  value: string;
}

interface OtherContact {
  type: 'whatsapp' | 'instagram' | 'telegram' | 'email';
  value: string;
}

export interface TimeRange {
  startTime: string | Date;
  endTime: string | Date;
}

type Contact = PhoneContact | OtherContact;

export interface PadelClub extends ID {
  name: string;
  city: string;
  address: string;
  logo: string | null;
  contacts: [PhoneContact, ...Contact[]];
}

// Что прислал клиент
export interface NewBooking {
  courtId: number;
  startTime: string;
  endTime: string;
}

// Бронь в базе и в ответе API
export interface Booking {
  id: number;
  courtId: number;
  playerId: number;
  startTime: Date;
  endTime: Date;
  price: number;
}

// Что прислал клиент при регистрации
export interface NewPlayer {
  name: string;
  email: string;
  password: string;
}

// Что прислал клиент при входе
export type Credentials = Pick<NewPlayer, 'email' | 'password'>;

// Игрок в ответе API, без хеша пароля
export interface Player {
  id: number;
  name: string;
  email: string;
  balance: number;
}

// Бронь на экране «Мои брони»
export interface PlayerBooking extends Omit<Booking, 'courtId' | 'playerId'> {
  courtName: string;
  clubName: string;
}

export interface Court {
  id: number;
  clubId: number;
  name: string;
}

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'CLUB_NOT_FOUND'
  | 'BOOKING_NOT_FOUND'
  | 'SLOT_IS_BOOKED'
  | 'COURT_NOT_FOUND'
  | 'BAD_REQUEST'
  | 'ROUTE_NOT_FOUND'
  | 'INTERNAL_ERROR'
  | 'IDEMPOTENCY_KEY_REUSED'
  | 'PLAYER_NOT_FOUND'
  | 'INSUFFICIENT_FUNDS'
  | 'EMAIL_TAKEN'
  | 'INVALID_CREDENTIALS'
  | 'TOO_MANY_ATTEMPTS'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'CANCELLATION_TOO_LATE'
  | 'BOOKING_STARTED'
  | 'LATE_CANCELLATION_USED'
  | 'BOOKING_LIMIT_REACHED';

export interface FieldError {
  field: string;
  code: string;
  message: string;
}

export interface ApiError {
  code: ErrorCode;
  message: string;
  errors?: FieldError[];
}

export interface Slot extends TimeRange {
  status: 'free' | 'booked' | 'tournament' | 'blocked';
  price?: number;
}
