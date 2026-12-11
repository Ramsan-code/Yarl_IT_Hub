import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const email = process.env.E2E_ADMIN_EMAIL ?? "";
const password = process.env.E2E_ADMIN_PASSWORD ?? "";

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { name: "Overview", exact: true }),
  ).toBeVisible();
}

test("redirects anonymous visitors from protected admin routes", async ({
  page,
}) => {
  await page.goto("/admin/events");
  await expect(page).toHaveURL(/\/login/);
});

test.describe("admin flows", () => {
  test.skip(
    !email || !password,
    "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD for an isolated seeded PostgreSQL database.",
  );

  test("signs in, creates a draft, keeps it private, deletes it, and restores it", async ({
    page,
    browser,
  }) => {
    await login(page);
    await page.getByRole("link", { name: "New event", exact: true }).click();
    const title = `Test cleanup ${randomUUID().slice(0, 8)}`;
    await page.getByLabel("Title", { exact: true }).fill(title);
    await page
      .getByLabel("Short summary", { exact: true })
      .fill("A volunteer cleanup.");
    await page.getByLabel("Location", { exact: true }).fill("Jaffna");
    await page
      .getByRole("textbox", { name: "Event story" })
      .fill("Volunteers picked up litter together.");
    await page.getByRole("button", { name: "Save event", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/events\/.+\/edit/);
    const slug = await page.getByLabel("Slug", { exact: true }).inputValue();
    const visitor = await browser.newPage();
    try {
      await visitor.goto(`/events/${slug}`);
      await expect(
        visitor.getByRole("heading", {
          name: "This path is not in the story yet.",
        }),
      ).toBeVisible();
      await expect(visitor.getByRole("heading", { name: title })).toHaveCount(
        0,
      );
    } finally {
      await visitor.close();
    }
    await page.getByRole("link", { name: "Back to events" }).click();
    await page
      .getByRole("textbox", { name: "Search", exact: true })
      .fill(title);
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    const row = page.getByRole("row").filter({ hasText: title });
    await expect(row).toBeVisible();
    await row.getByRole("checkbox").check();
    await page.getByLabel("Bulk action").selectOption("delete");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await page.getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(row).toHaveCount(0);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(row).toBeVisible();
    await row.getByRole("checkbox").check();
    await page.getByLabel("Bulk action").selectOption("delete");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await page.getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(row).toHaveCount(0);
  });

  test("opens each module and reads a public contact submission", async ({
    page,
    browser,
  }) => {
    const sender = await browser.newPage();
    const message = `A contact request from a browser test ${randomUUID()}.`;
    try {
      await sender.goto("/contact");
      await sender.getByLabel("Name", { exact: true }).fill("Browser Test");
      await sender
        .getByLabel("Email", { exact: true })
        .fill("browser-test@example.test");
      await sender.getByLabel("Message", { exact: true }).fill(message);
      await sender.getByRole("button", { name: "Send message" }).click();
      await expect(sender.getByRole("status")).toHaveText(
        "Your message was sent.",
      );
    } finally {
      await sender.close();
    }
    await login(page);
    for (const [url, title] of [
      ["categories", "Categories and tags"],
      ["testimonials", "Testimonials"],
      ["team", "Volunteers and team"],
      ["analytics", "Analytics"],
      ["activity", "Activity log"],
      ["settings", "Settings"],
    ]) {
      await page.goto(`/admin/${url}`);
      await expect(
        page.getByRole("heading", { name: title, exact: true, level: 1 }),
      ).toBeVisible();
    }
    await page.goto("/admin/messages");
    await page
      .getByRole("button", { name: new RegExp(message.slice(0, -1)) })
      .click();
    await expect(
      page.getByRole("link", { name: "Reply via email" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Mark as read" }).click();
    await expect(
      page.getByRole("button", { name: new RegExp(message.slice(0, -1)) }),
    ).toHaveCount(0);
  });

  test("opens the upload panel and rejects an unsupported image", async ({
    page,
  }) => {
    await login(page);
    await page
      .getByRole("link", { name: "Upload images", exact: true })
      .click();
    await page.getByLabel("Choose image files").setInputFiles({
      name: "invalid.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("invalid"),
    });
    await expect(page.getByText(/must be a supported image/)).toBeVisible();
  });

  test("uploads and deletes a real Cloudinary image", async ({ page }) => {
    test.setTimeout(90_000);
    test.skip(
      process.env.E2E_CLOUDINARY !== "1",
      "Requires a dedicated Cloudinary test cloud.",
    );
    await login(page);
    await page
      .getByRole("link", { name: "Upload images", exact: true })
      .click();
    const name = `test-${randomUUID()}.png`;
    await page.getByLabel("Choose image files").setInputFiles({
      name,
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ioAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await expect(page.getByText(`${name} · done`)).toBeVisible({
      timeout: 60_000,
    });
    await page.getByRole("checkbox", { name, exact: true }).check();
    await page.getByLabel("Media bulk action").selectOption("delete");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await page.getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(page.getByRole("checkbox", { name, exact: true })).toHaveCount(
      0,
    );
  });
});
