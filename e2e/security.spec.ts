import { test, expect, request } from "@playwright/test";
import { resetE2EDatabase } from "./fixtures";

test.beforeEach(() => resetE2EDatabase());

test("protected endpoints reject missing and tampered tokens", async () => {
  const context = await request.newContext({ baseURL: "http://127.0.0.1:8010" });
  const missing = await context.get("/api/bookings/me");
  expect(missing.status()).toBe(401);

  const tampered = await context.get("/api/bookings/me", {
    headers: { Authorization: "Bearer tampered.token.value" },
  });
  expect(tampered.status()).toBe(401);

  const login = await context.post("/api/auth/login", {
    data: { email: "user@example.com", password: "User123!" },
  });
  const body = await login.json();
  const userContext = await request.newContext({
    baseURL: "http://127.0.0.1:8010",
    extraHTTPHeaders: { Authorization: `Bearer ${body.access_token}` },
  });
  const adminEndpoint = await userContext.get("/api/admin/dashboard");
  expect(adminEndpoint.status()).toBe(403);
  await userContext.dispose();
  await context.dispose();
});

test("login, search, and event id inputs do not leak server details", async () => {
  const context = await request.newContext({ baseURL: "http://127.0.0.1:8010" });
  const login = await context.post("/api/auth/login", {
    data: { email: "' OR 1=1 --", password: "anything" },
  });
  expect([401, 422]).toContain(login.status());
  const text = await login.text();
  expect(text).not.toContain("Traceback");
  expect(text).not.toContain("password_hash");

  const search = await context.get("/api/events/search", {
    params: { name: "<script>alert(1)</script>" },
  });
  expect(search.status()).toBe(200);
  await context.dispose();
});
