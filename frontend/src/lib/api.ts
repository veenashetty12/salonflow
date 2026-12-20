import type {
  AdminProfile,
  Appointment,
  AppointmentStatus,
  AuthResponse,
  AvailabilityResponse,
  CreateAppointmentPayload,
  CustomerDetail,
  CustomerSummary,
  DashboardOverview,
  PublicAppointment,
  SalonService,
  SalonSettings,
  ServiceCategory,
  StaffMember,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      "Unable to reach the SalonFlow server. Please check your connection and try again."
    );
  }

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";
    let fieldErrors: Record<string, string> | undefined;
    try {
      const data = await response.json();
      if (data?.message) message = data.message;
      if (data?.errors) fieldErrors = data.errors;
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(response.status, message, fieldErrors);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// Public APIs
export const publicApi = {
  getSettings: () => request<SalonSettings>("/api/public/settings"),
  getCategories: () => request<ServiceCategory[]>("/api/public/categories"),
  getServices: () => request<SalonService[]>("/api/public/services"),
  getStaff: (serviceId?: number) =>
    request<StaffMember[]>(
      `/api/public/staff${serviceId ? `?serviceId=${serviceId}` : ""}`
    ),
  getAvailability: (date: string, serviceId: number, staffId?: number | null) =>
    request<AvailabilityResponse>(
      `/api/public/availability?date=${encodeURIComponent(date)}&serviceId=${serviceId}${
        staffId ? `&staffId=${staffId}` : ""
      }`
    ),
  createAppointment: (payload: CreateAppointmentPayload) =>
    request<PublicAppointment>("/api/public/appointments", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getAppointmentByReference: (ref: string) =>
    request<PublicAppointment>(`/api/public/appointments/${encodeURIComponent(ref)}`),
  cancelAppointment: (ref: string, contact: string) =>
    request<PublicAppointment>(`/api/public/appointments/${encodeURIComponent(ref)}/cancel`, {
      method: "POST",
      body: JSON.stringify({ contact }),
    }),
  rescheduleAppointment: (
    ref: string,
    payload: {
      contact: string;
      appointmentDate: string;
      startTime: string;
      staffId?: number | null;
    }
  ) =>
    request<PublicAppointment>(
      `/api/public/appointments/${encodeURIComponent(ref)}/reschedule`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),
};

// Auth APIs (HttpOnly cookie session)
export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () =>
    request<void>("/api/auth/logout", {
      method: "POST",
    }),
  me: () => request<AdminProfile>("/api/auth/me"),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<void>("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

// Admin APIs
export const adminApi = {
  getOverview: () => request<DashboardOverview>("/api/admin/overview"),
  getAppointments: (params: {
    status?: AppointmentStatus | "";
    fromDate?: string;
    toDate?: string;
    q?: string;
  }) => {
    const search = new URLSearchParams();
    if (params.status) search.set("status", params.status);
    if (params.fromDate) search.set("fromDate", params.fromDate);
    if (params.toDate) search.set("toDate", params.toDate);
    if (params.q) search.set("q", params.q);
    const qs = search.toString();
    return request<Appointment[]>(`/api/admin/appointments${qs ? `?${qs}` : ""}`);
  },
  updateAppointmentStatus: (id: number, status: AppointmentStatus) =>
    request<Appointment>(`/api/admin/appointments/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  getCategories: () => request<ServiceCategory[]>("/api/admin/categories"),
  getServices: () => request<SalonService[]>("/api/admin/services"),
  createService: (payload: {
    categoryId: number;
    name: string;
    description: string;
    price: number;
    durationMinutes: number;
    imageUrl?: string | null;
    active: boolean;
    featured: boolean;
  }) =>
    request<SalonService>("/api/admin/services", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateService: (
    id: number,
    payload: {
      categoryId: number;
      name: string;
      description: string;
      price: number;
      durationMinutes: number;
      imageUrl?: string | null;
      active: boolean;
      featured: boolean;
    }
  ) =>
    request<SalonService>(`/api/admin/services/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  toggleService: (id: number) =>
    request<SalonService>(`/api/admin/services/${id}/toggle`, { method: "PATCH" }),
  getCustomers: (q?: string) =>
    request<CustomerSummary[]>(
      `/api/admin/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`
    ),
  getCustomerDetail: (id: number) =>
    request<CustomerDetail>(`/api/admin/customers/${id}`),
  getSettings: () => request<SalonSettings>("/api/admin/settings"),
  updateSettings: (settings: SalonSettings) =>
    request<SalonSettings>("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    }),
  getStaff: () => request<StaffMember[]>("/api/admin/staff"),
  createStaff: (payload: {
    fullName: string;
    specialty: string;
    bio?: string | null;
    avatarUrl?: string | null;
    active: boolean;
    serviceIds: number[];
  }) =>
    request<StaffMember>("/api/admin/staff", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateStaff: (
    id: number,
    payload: {
      fullName: string;
      specialty: string;
      bio?: string | null;
      avatarUrl?: string | null;
      active: boolean;
      serviceIds: number[];
    }
  ) =>
    request<StaffMember>(`/api/admin/staff/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  toggleStaff: (id: number) =>
    request<StaffMember>(`/api/admin/staff/${id}/toggle`, { method: "PATCH" }),
};

export function formatCurrency(amount: number, currencyCode = "USD"): string {
  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode || "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = parseInt(hStr, 10);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}
