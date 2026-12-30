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
  startTime: string;
  endTime: string;
}

type Contact = PhoneContact | OtherContact;

export interface PadelClub extends ID {
  name: string;
  city: string;
  address: string;
  logo: string | null;
  contacts: [PhoneContact, ...Contact[]];
}

export interface Booking extends TimeRange {
  courtId: number;
  playerId: number;
}

export type BookingWithId = Booking & ID;

// Так бронь приходит из базы: время здесь Date, а не строка
export interface BookingRow extends ID {
  courtId: number;
  playerId: number;
  startTime: Date;
  endTime: Date;
  price: number;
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
  | 'PLAYER_NOT_FOUND';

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

export interface Court {
  id: number;
  clubId: number;
  name: string;
}

export interface Slot extends TimeRange {
  status: 'free' | 'booked' | 'tournament' | 'blocked';
  price?: number;
}

export type PaidBooking = BookingWithId & { price: number };
