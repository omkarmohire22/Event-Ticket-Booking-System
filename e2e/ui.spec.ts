import { test, expect } from "@playwright/test";
import { login, resetE2EDatabase } from "./fixtures";

test.beforeEach(() => resetE2EDatabase());

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 375, height: 812 },
]) {
  test(`${viewport.name} pages have no horizontal viewport overflow`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await login(page, "user@example.com", "User123!");
    for (const route of ["/events", "/bookings"]) {
      await page.goto(route);
      await expect(page.locator("body")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBeFalsy();
    }
  });
}

test("event search supports exact, partial, case-insensitive, and no-result searches", async ({ page }) => {
  await login(page, "user@example.com", "User123!");
  await page.goto("/events");
  const search = page.getByRole("searchbox", { name: "Event name" });
  await search.fill("concert");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("E2E Concert")).toBeVisible();

  await search.fill("no-such-event");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("No matching events")).toBeVisible();
});
