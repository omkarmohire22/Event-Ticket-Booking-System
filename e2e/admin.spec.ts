import { test, expect } from "@playwright/test";
import { login, resetE2EDatabase } from "./fixtures";

test.beforeEach(() => resetE2EDatabase());

test("admin sees dashboard and normal user cannot visit admin URL", async ({ page }) => {
  await login(page, "admin@example.com", "Admin123!");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Events Management" })).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await login(page, "user@example.com", "User123!");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/forbidden$/);
});

test("guest cannot visit admin URL", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
});
