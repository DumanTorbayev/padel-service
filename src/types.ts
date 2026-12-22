type WorkingHours = {
  open: string;
  close: string;
};

export interface PadelClub {
  id: number;
  name: string;
  description?: string;
  city: string;
  address: string;
  courtsCount: number;
  courtType: string;
  pricePerHour: number;
  rating: number | null;
  hasCoach: boolean;
  amenities: string[];
  workingHours: WorkingHours;
  phone: string;
}

export interface Booking {
  id: number;
  clubId: number;
  playerName: string;
  startTime: string;
}
