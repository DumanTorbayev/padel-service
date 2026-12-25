type WorkingHours = {
  open: string;
  close: string;
};

type ID = {
  id: number;
};

interface PhoneContact {
  type: 'phone';
  value: string;
}

interface OtherContact {
  type: 'whatsapp' | 'instagram' | 'email';
  value: string;
}

type Contact = PhoneContact | OtherContact;

export interface PadelClub extends ID {
  name: string;
  city: string;
  address: string;
  logo: string | null;
  contacts: [PhoneContact, ...Contact[]];
}

export interface Booking {
  courtId: number;
  playerId: number;
  startTime: string;
  endTime: string;
}

export type BookingWithId = Booking & ID;

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'CLUB_NOT_FOUND'
  | 'BOOKING_NOT_FOUND'
  | 'SLOT_IS_BOOKED';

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
