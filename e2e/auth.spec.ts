import { test, expect } from "@playwright/test";
import { login, resetE2EDatabase } from "./fixtures";

test.beforeEach(() => resetE2EDatabase());

test("valid registration redirects to login", async ({ page }) => {
  await page.goto("/register");
  await page.getByPlaceholder("Enter your full name").fill("New E2E User");
  await page.getByPlaceholder("you@example.com").fill("new.e2e@example.com");
  await page.getByPlaceholder("At least 8 characters").fill("Strong123!");
  await page.getByLabel("Confirm password").fill("Strong123!");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("duplicate registration is rejected clearly", async ({ page }) => {
  await page.goto("/register");
  await page.getByPlaceholder("Enter your full name").fill("Duplicate User");
  await page.getByPlaceholder("you@example.com").fill("user@example.com");
  await page.getByPlaceholder("At least 8 characters").fill("Strong123!");
  await page.getByLabel("Confirm password").fill("Strong123!");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("alert")).toContainText("already registered");
});

test("valid login persists across refresh and logout clears protected access", async ({ page }) => {
  test.setTimeout(60000);
  await login(page, "user@example.com", "User123!");
  await expect(page).toHaveURL(/\/events$/);
  await page.reload();
  await expect(page).toHaveURL(/\/events$/);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/bookings");
  await expect(page).toHaveURL(/\/login$/);
});

test("wrong password, unknown user, and empty login fields are rejected", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();

  await page.getByPlaceholder("you@example.com").fill("unknown@example.com");
  await page.getByPlaceholder("Enter your password").fill("Wrong123!");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("alert")).toContainText("Invalid email or password");
});
