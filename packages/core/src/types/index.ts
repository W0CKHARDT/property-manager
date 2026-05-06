// Tipi e interfacce principali

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: 'ADMIN' | 'MANAGER' | 'VIEWER';
  createdAt: Date;
}

export interface Property {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  pricePerNight: number;
  maxGuests: number;
}

export interface Booking {
  id: string;
  propertyId: string;
  guestName: string;
  checkIn: Date;
  checkOut: Date;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
}

export interface PlatformAuth {
  platform: 'AIRBNB' | 'VRBO' | 'BOOKING';
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
}