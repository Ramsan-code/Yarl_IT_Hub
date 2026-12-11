import { describe, expect, it, vi } from "vitest";
import {
  eventQuery,
  eventSchema,
  slugify,
} from "../src/features/admin/events/schemas/event";
import { getDateRange } from "../src/features/admin/shared/date-range";
import { csvResponse } from "../src/features/admin/shared/csv";
import {
  totpCode,
  verifyTotp,
} from "../src/features/admin/settings/services/totp";
import { contactSchema } from "../src/features/admin/messages/schemas/message";
import { messageFilter } from "../src/features/admin/messages/services/inbox";

const draft = {
  title: "Beach cleanup",
  slug: "",
  description: "",
  story: "",
  date: "2026-12-11",
  endDate: "",
  location: "",
  latitude: "",
  longitude: "",
  categoryId: "",
  tags: "",
  partners: "",
  hoursVolunteered: 0,
  peopleHelped: 0,
  status: "DRAFT",
  scheduledAt: "",
  featured: false,
  metaTitle: "",
  metaDescription: "",
  ogImage: "",
};

describe("event validation", () => {
  it("allows partial drafts and requires public listing details to publish", () => {
    expect(eventSchema.safeParse(draft).success).toBe(true);
    expect(
      eventSchema.safeParse({ ...draft, status: "PUBLISHED" }).success,
    ).toBe(false);
    expect(
      eventSchema.safeParse({
        ...draft,
        status: "PUBLISHED",
        description: "Collect litter.",
        location: "Jaffna",
      }).success,
    ).toBe(true);
  });

  it("rejects inverted dates, partial map pins, and non-web image URLs", () => {
    expect(
      eventSchema.safeParse({ ...draft, endDate: "2026-12-10" }).success,
    ).toBe(false);
    expect(eventSchema.safeParse({ ...draft, latitude: 9.66 }).success).toBe(
      false,
    );
    expect(
      eventSchema.safeParse({ ...draft, ogImage: "javascript:alert(1)" })
        .success,
    ).toBe(false);
    expect(
      eventSchema.parse({ ...draft, latitude: "0", longitude: "0" }).latitude,
    ).toBe(0);
  });

  it("normalizes slugs and validates pagination and sorting", () => {
    expect(slugify(" Café / Coastal Cleanup! ")).toBe("cafe-coastal-cleanup");
    expect(eventQuery.parse({ page: "-7", sort: "unknown" })).toMatchObject({
      page: 1,
      sort: "date",
    });
  });
});

describe("reporting helpers", () => {
  it("includes the full last day and uses a matching comparison period", () => {
    const range = getDateRange({
      range: "custom",
      from: "2026-12-05",
      to: "2026-12-10",
    });
    expect(range.end.toISOString()).toBe("2026-12-11T00:00:00.000Z");
    expect(range.previous.toISOString()).toBe("2026-11-29T00:00:00.000Z");
  });

  it("escapes CSV formulas and quotes", async () => {
    const response = csvResponse("test", ["Label"], [["=2+2"], ['A "quote"']]);
    expect(await response.text()).toBe('"Label"\r\n"\'=2+2"\r\n"A ""quote"""');
  });
});

describe("contact inbox", () => {
  it("defaults to unread and limits search length", () => {
    const { where, q } = messageFilter("unknown", "x".repeat(300));
    expect(where.status).toBe("UNREAD");
    expect(q).toHaveLength(150);
    expect(where.OR?.[0]).toEqual({
      name: { contains: q, mode: "insensitive" },
    });
  });

  it("rejects spam honeypot submissions", () => {
    expect(
      contactSchema.safeParse({
        name: "Test Person",
        email: "person@example.com",
        body: "A valid message",
        website: "spam",
      }).success,
    ).toBe(false);
  });
});

describe("authenticator", () => {
  it("matches the RFC 6238 test vector and rejects an old code", () => {
    const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    expect(totpCode(secret, 59_000)).toBe("287082");
    expect(verifyTotp(secret, "287082", 60_000)).toBe(true);
    expect(verifyTotp(secret, "287082", 150_000)).toBe(false);
  });

  it("evaluates default windows using the supplied time", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-12-11T12:00:00Z"));
      expect(getDateRange({ range: "7" }).start.toISOString()).toBe(
        "2026-12-04T12:00:00.000Z",
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
