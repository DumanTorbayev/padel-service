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
  clubId: number;
  playerName: string;
  startTime: string;
}
