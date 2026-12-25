type WorkingHours = {
  open: string;
  close: string;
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

export interface PadelClub {
  id: number;
  name: string;
  city: string;
  address: string;
  logo: string | null;
  contacts: [PhoneContact, ...Contact[]];
}

export interface Booking {
  id: number;
  courtId: number;
  playerId: number;
  startTime: string;
  endTime: string;
}

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'CLUB_NOT_FOUND'
  | 'BOOKING_NOT_FOUND'
  | 'SLOT_IS_BOOKED';

export interface ApiError {
  code: ErrorCode;
  message: string;
}
