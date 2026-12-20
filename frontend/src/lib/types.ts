export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "REJECTED"
  | "COMPLETED"
  | "CANCELLED";

export interface OpeningHour {
  open: string;
  close: string;
  closed: boolean;
}

export interface SalonSettings {
  salonName: string;
  tagline: string;
  description: string;
  phone: string;
  email: string;
  address: string;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  slotIntervalMinutes: number;
  currencyCode: string;
  openingHours: Record<string, OpeningHour>;
  holidays: string[];
}

export interface ServiceCategory {
  id: number;
  name: string;
  slug: string;
  displayOrder: number;
}

export interface SalonService {
  id: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  imageUrl?: string | null;
  active: boolean;
  featured: boolean;
}

export interface StaffMember {
  id: number;
  fullName: string;
  specialty: string;
  bio?: string | null;
  avatarUrl?: string | null;
  active: boolean;
  serviceIds: number[];
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  label: string;
}

export interface AvailabilityResponse {
  date: string;
  serviceId: number;
  staffId?: number | null;
  closed: boolean;
  closedReason?: string | null;
  availableSlots: TimeSlot[];
}

export interface CreateAppointmentPayload {
  serviceId: number;
  staffId?: number | null;
  appointmentDate: string;
  startTime: string;
  fullName: string;
  email: string;
  phone: string;
  notes?: string;
  idempotencyKey: string;
}

export interface PublicAppointment {
  referenceCode: string;
  serviceId: number;
  serviceName: string;
  categoryName: string;
  staffName: string;
  price: number;
  durationMinutes: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  createdAt: string;
}

export interface Appointment {
  id: number;
  referenceCode: string;
  serviceId: number;
  serviceName: string;
  categoryName: string;
  staffId?: number | null;
  staffName: string;
  price: number;
  durationMinutes: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  notes?: string | null;
  createdAt: string;
}

export interface AdminProfile {
  id: number;
  email: string;
  fullName: string;
  role: string;
}

export interface AuthResponse {
  admin: AdminProfile;
}

export interface DashboardOverview {
  totalAppointments: number;
  pendingCount: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
  rejectedCount: number;
  upcomingAppointments: Appointment[];
  recentActivity: Appointment[];
}

export interface CustomerSummary {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  totalAppointments: number;
  createdAt: string;
}

export interface CustomerDetail {
  customer: CustomerSummary;
  appointments: Appointment[];
}
