import { afterEach, describe, expect, it, vi } from "vitest";

import { api, ApiError, type Event } from "./index";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("event search API", () => {
  it("searches event names and venues separately and merges duplicate matches", async () => {
    const event: Event = {
      id: 8,
      event_code: "MUMBAI2027",
      name: "Mumbai Music Night",
      venue: "Mumbai Arena",
      category: "Concert",
      date_time: "2027-10-10T12:00:00Z",
      ticket_price: 499,
      total_seats: 100,
      available_seats: 100,
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      const matched = url.searchParams.has("name") || url.searchParams.has("venue");
      return new Response(
        JSON.stringify({ total: matched ? 1 : 0, events: matched ? [event] : [] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await api.searchEvents({ search: "Mumbai" }, "user-token");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const searchUrls = fetchMock.mock.calls.map(([input]) => new URL(String(input)));
    expect(searchUrls.map((url) => url.searchParams.get("name"))).toContain(
      "Mumbai",
    );
    expect(searchUrls.map((url) => url.searchParams.get("venue"))).toContain(
      "Mumbai",
    );
    expect(result).toEqual({ total: 1, events: [event] });
  });

  it("serializes every supported event filter into the backend query", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ total: 0, events: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await api.searchEvents(
      {
        name: "Tech Summit",
        venue: "Mumbai Arena",
        category: "Conference",
        start_date: "2027-10-01",
        end_date: "2027-10-31",
        min_price: 500,
        max_price: 2000,
      },
      "user-token",
    );

    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(Object.fromEntries(url.searchParams)).toEqual({
      name: "Tech Summit",
      venue: "Mumbai Arena",
      category: "Conference",
      start_date: "2027-10-01",
      end_date: "2027-10-31",
      min_price: "500",
      max_price: "2000",
      page: "1",
      page_size: "100",
    });
  });
});

describe("booking request idempotency", () => {
  it("sends the same idempotency key as a request header", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 31,
          user_id: 1,
          event_id: 8,
          tickets: 2,
          ticket_price_at_booking: "499.00",
          total_price: "998.00",
          status: "CONFIRMED",
          booked_at: "2026-12-12T06:00:00Z",
          updated_at: null,
          event_name: "Music Night",
          event_date_time: "2027-10-10T12:00:00Z",
          venue: "Mumbai Arena",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await api.book(8, 2, "user-token", "retry-key-1");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("Authorization")).toBe("Bearer user-token");
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Idempotency-Key")).toBe("retry-key-1");
  });
});

describe("API error mapping", () => {
  it("maps a FastAPI authorization detail to an ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Invalid email or password" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(
      api.login({ email: "alex@example.com", password: "wrong" }),
    ).rejects.toMatchObject({
      name: "ApiError",
      message: "Invalid email or password",
      status: 401,
    });
  });

  it("joins FastAPI validation messages for field errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            detail: [
              { loc: ["body", "email"], msg: "Invalid email" },
              { loc: ["body", "password"], msg: "Password is required" },
            ],
          }),
          {
            status: 422,
            headers: { "Content-Type": "application/json" },
          },
        ),
      ),
    );

    const request = api.login({ email: "bad", password: "" });

    await expect(request).rejects.toBeInstanceOf(ApiError);
    await expect(request).rejects.toMatchObject({
      message: "Invalid email. Password is required",
      status: 422,
    });
  });
});
