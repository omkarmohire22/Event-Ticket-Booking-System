import { test, expect, request } from "@playwright/test";
import { login, resetE2EDatabase } from "./fixtures";

test.beforeEach(() => resetE2EDatabase());

async function apiLogin(email: string, password: string) {
  const context = await request.newContext({ baseURL: "http://127.0.0.1:8010" });
  const response = await context.post("/api/auth/login", {
    data: { email, password },
  });
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  await context.dispose();
  return body.access_token as string;
}

test("valid booking reduces seats in UI and API and appears in My Bookings", async ({ page }) => {
  await login(page, "user@example.com", "User123!");
  await page.goto("/events");
  const card = page.getByRole("article").filter({ hasText: "E2E Concert" });
  await card.getByRole("button", { name: "Book" }).click();
  await page.getByRole("button", { name: "Book tickets" }).click();
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page).toHaveURL(/\/booking-confirmation/);
  await expect(page.getByText("Booking confirmed")).toBeVisible();

  await page.goto("/bookings");
  await expect(page.getByText("E2E Concert")).toBeVisible();

  const token = await apiLogin("user@example.com", "User123!");
  const context = await request.newContext({
    baseURL: "http://127.0.0.1:8010",
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
  });
  const response = await context.get("/api/events/search?name=E2E%20Concert");
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.events[0].available_seats).toBe(98);
  await context.dispose();
});

test("sold-out event cannot be booked and past event is rejected by API", async ({ page }) => {
  await login(page, "user@example.com", "User123!");
  await page.goto("/events");
  const soldOut = page.getByRole("article").filter({ hasText: "E2E Sold Out" });
  await expect(
    soldOut.getByRole("button", { name: "Sold out", exact: true }),
  ).toBeDisabled();

  const token = await apiLogin("admin@example.com", "Admin123!");
  const context = await request.newContext({
    baseURL: "http://127.0.0.1:8010",
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
  });
  const eventsResponse = await context.get("/api/admin/events?search=E2E%20Past");
  const events = await eventsResponse.json();
  const pastId = events.events[0].id;
  const pastBooking = await context.post(`/api/events/${pastId}/book`, {
    data: { tickets: 1 },
  });
  expect(pastBooking.status()).toBe(409);
  await context.dispose();
});

test("cancel restores exactly one seat and duplicate cancellation is rejected", async ({ page }) => {
  await login(page, "user@example.com", "User123!");
  await page.goto("/events");
  await page.getByRole("article").filter({ hasText: "E2E Concert" }).getByRole("button", { name: "Book" }).click();
  await page.getByRole("button", { name: "Book tickets" }).click();
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page).toHaveURL(/\/booking-confirmation/);

  await page.goto("/bookings");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Cancel booking", exact: true }).click();
  await expect(page.getByText(/returned to the event inventory/)).toBeVisible();

  const token = await apiLogin("user@example.com", "User123!");
  const context = await request.newContext({
    baseURL: "http://127.0.0.1:8010",
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
  });
  const bookingsResponse = await context.get("/api/bookings/me");
  const bookings = await bookingsResponse.json();
  const bookingId = bookings[0].id;
  const duplicate = await context.post(`/api/bookings/${bookingId}/cancel`);
  expect(duplicate.status()).toBe(409);
  const eventResponse = await context.get("/api/events/search?name=E2E%20Concert");
  const eventBody = await eventResponse.json();
  expect(eventBody.events[0].available_seats).toBe(100);
  await context.dispose();
});

test("booking quantity validation rejects 0 and fractional quantities", async ({ page }) => {
  const token = await apiLogin("user@example.com", "User123!");
  const context = await request.newContext({
    baseURL: "http://127.0.0.1:8010",
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
  });
  const eventsResponse = await context.get("/api/events/search?name=E2E%20Concert");
  const events = await eventsResponse.json();
  const eventId = events.events[0].id;
  for (const quantity of [0, -1, 1.5, 999999]) {
    const response = await context.post(`/api/events/${eventId}/book`, {
      data: { tickets: quantity },
    });
    expect([422, 409]).toContain(response.status());
  }
  await context.dispose();
});
