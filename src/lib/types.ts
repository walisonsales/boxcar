export interface ServiceDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  durationMinutes: number;
  image: string | null;
  featured: boolean;
  active: boolean;
  sort: number;
}

export interface SlotDto {
  start: string;
  end: string;
}

export interface ClientDto {
  phone: string;
  name: string;
  address: string;
  vehicleType: string;
  vehicleInfo: string;
  notes: string;
  hasAccount: boolean;
  lastBooking: string | null;
  daysSince: number | null;
  count: number;
  bookingVehicles: string[];
  bookingAddresses: string[];
}

export interface VehicleTypeDto {
  id: string;
  name: string;
  active: boolean;
  sort: number;
}

export interface BookingItemDto {
  id: string;
  serviceId: string;
  name: string;
  priceCents: number;
  durationMinutes: number;
}

export interface BookingDto {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  clientName: string;
  clientPhone: string;
  vehicle: string | null;
  address: string | null;
  status: "pending" | "confirmed" | "cancelled";
  delivery: string;
  notes: string | null;
  createdAt: string;
  items: BookingItemDto[];
  paymentId: string | null;
  paidAt: string | null;
}

export interface DayRulesDto {
  id: number;
  dayOfWeek: number;
  enabled: boolean;
  morningStart: string;
  morningEnd: string;
  afternoonStart: string;
  afternoonEnd: string;
  startIncrementMinutes: number;
  fullDayMinutes: number;
  enabledSlots: string;
}

export interface SiteConfigDto {
  businessName: string;
  whatsapp: string;
  instagram: string;
  phone: string;
  address: string;
  hoursNote: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutTitle: string;
  aboutText: string;
  pixKey: string;
  referralEnabled: boolean;
  whatsappApiToken: string;
  whatsappApiPhone: string;
  pixWebhookSecret: string;
}

export interface GiftDto {
  id: string;
  name: string;
  description: string;
  active: boolean;
  createdAt: string;
}

export interface ReferralDto {
  id: string;
  referrerPhone: string;
  clientPhone: string;
  clientName: string;
  bookingDate: string;
  status: "pending" | "rewarded";
  giftId: string | null;
  giftName: string;
  createdAt: string;
}
