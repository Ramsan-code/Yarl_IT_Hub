import { test, expect } from "@playwright/test";

test("home renders the volunteer heading", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /time given/i })).toBeVisible();
});
