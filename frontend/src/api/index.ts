const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

export interface User {
  id: number;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
}

export interface Event {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number | string;
  total_seats: number;
  available_seats: number;
}

export interface Booking {
  id: number;
  event_id: number;
  tickets: number;
  total_price: number | string;
  status: string;
  booked_at: string;
  event?: Event;
  event_name?: string;
  event_date_time?: string;
  venue?: string;
}

export interface AdminBooking extends Booking {
  user_id: number;
  customer_name: string;
  customer_email: string;
  event_code: string;
  event_date_time: string;
  venue: string;
  ticket_price_at_booking: number | string;
}

export interface AdminBookingSummary {
  total_bookings: number;
  confirmed_bookings: number;
  cancelled_bookings: number;
  confirmed_booking_value: number | string;
}

export interface AdminBookingPage {
  total: number;
  page: number;
  page_size: number;
  bookings: AdminBooking[];
  summary: AdminBookingSummary;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface EventInput {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  total_seats: number;
  available_seats?: number;
}

interface LoginResponse {
  access_token: string;
  user: User;
}

interface RegisterResponse {
  message: string;
  user: User;
}

interface EventListResponse {
  total: number;
  events: Event[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {},
): Promise<T> {
  const headers = new Headers();
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(
      `Could not connect to the API at ${API_BASE_URL}. Check that the backend is running.`,
      0,
    );
  }

  const responseText = await response.text();
  let responseBody: unknown;
  try {
    responseBody = responseText ? JSON.parse(responseText) : undefined;
  } catch {
    responseBody = responseText;
  }

  if (!response.ok) {
    const body = responseBody as { detail?: unknown } | undefined;
    const detail = body?.detail;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail
              .map((item) =>
                typeof item === "object" &&
                item !== null &&
                "msg" in item &&
                typeof item.msg === "string"
                  ? item.msg
                  : "Invalid request",
              )
              .join(". ")
          : typeof responseBody === "string" && responseBody
            ? responseBody
            : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return responseBody as T;
}

function unwrapList<T>(response: T[] | Record<string, T[]>): T[] {
  if (Array.isArray(response)) return response;
  const collection = Object.values(response).find(Array.isArray);
  if (!collection) {
    throw new ApiError("The API returned an unexpected list response.", 500);
  }
  return collection as T[];
}

async function fetchAllEvents(path: string, token: string): Promise<Event[]> {
  const events: Event[] = [];
  let total = Number.POSITIVE_INFINITY;
  let page = 1;

  while (events.length < total) {
    const separator = path.includes("?") ? "&" : "?";
    const response = await request<EventListResponse>(
      `${path}${separator}page=${page}&page_size=100`,
      { token },
    );
    events.push(...response.events);
    total = response.total;
    if (!response.events.length) break;
    page += 1;
  }

  return events;
}

export const api = {
  async register(input: RegisterInput) {
    return request<RegisterResponse>("/api/auth/register", {
      method: "POST",
      body: input,
    });
  },
  async login(input: LoginInput) {
    return request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: input,
    });
  },
  async currentUser(token: string) {
    return request<User>("/api/auth/me", { token });
  },
  async events(token: string) {
    return fetchAllEvents("/api/events", token);
  },
  async searchEvents(
    filters: {
      name?: string;
      venue?: string;
      category?: string;
      start_date?: string;
      end_date?: string;
      min_price?: number;
      max_price?: number;
    },
    token: string,
  ) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== "" && value !== null) {
        params.set(key, String(value));
      }
    });
    const suffix = params.size ? `?${params.toString()}` : "";
    const events = await fetchAllEvents(`/api/events/search${suffix}`, token);
    return { total: events.length, events };
  },
  async createEvent(input: EventInput, token: string) {
    return request<Event>("/api/events", {
      method: "POST",
      body: input,
      token,
    });
  },
  async updateEvent(id: number, input: EventInput, token: string) {
    return request<Event>(`/api/events/${id}`, {
      method: "PUT",
      body: input,
      token,
    });
  },
  async deleteEvent(id: number, token: string) {
    return request<void>(`/api/events/${id}`, { method: "DELETE", token });
  },
  async addSeats(id: number, seats: number, token: string) {
    return request<Event>(`/api/events/${id}/add-seats`, {
      method: "POST",
      body: { seats },
      token,
    });
  },
  async book(id: number, tickets: number, token: string) {
    return request<Booking>(`/api/events/${id}/book`, {
      method: "POST",
      body: { tickets },
      token,
    });
  },
  async bookings(token: string) {
    const response = await request<Booking[] | Record<string, Booking[]>>(
      "/api/bookings/me",
      { token },
    );
    return unwrapList(response);
  },
  async adminBookings(
    filters: {
      page: number;
      page_size: number;
      status?: "CONFIRMED" | "CANCELLED";
      start_date?: string;
      end_date?: string;
      search?: string;
    },
    token: string,
  ) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== "") params.set(key, String(value));
    });
    return request<AdminBookingPage>(`/api/bookings/admin?${params.toString()}`, { token });
  },
  async cancelBooking(id: number, token: string) {
    return request<Booking>(`/api/bookings/${id}/cancel`, {
      method: "POST",
      token,
    });
  },
};
