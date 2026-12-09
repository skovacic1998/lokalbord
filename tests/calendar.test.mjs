import { strict as assert } from "node:assert";
import { test } from "node:test";
import { calendarFile, googleCalendarUrl } from "../src/lib/calendar.ts";

const event = { id: "123", title: "Glazba, ples; druženje", startsAt: "2026-03-29T18:00:00+02:00", endsAt: "2026-03-29T20:00:00+02:00", venue: "Kutina", description: "Prvi red\nDrugi red" };

test("calendar exports preserve times, characters and link", () => {
  const file = calendarFile(event, "https://lokalbord.skovacic.dev", new Date("2026-01-01T00:00:00Z"));
  assert.match(file, /DTSTART:20260329T160000Z\r\nDTEND:20260329T180000Z/);
  assert.match(file, /SUMMARY:Glazba\\, ples\\; druženje/);
  assert.match(file, /DESCRIPTION:Prvi red\\nDrugi red\\n\\nhttps:/);
  assert.ok(file.split("\r\n").every(line => new TextEncoder().encode(line).length <= 75));
  const url = new URL(googleCalendarUrl(event, "https://lokalbord.skovacic.dev"));
  assert.equal(url.searchParams.get("dates"), "20260329T160000Z/20260329T180000Z");
  assert.match(url.searchParams.get("details"), /\?event=123/);
});

test("invalid dates are handled and long UTF-8 lines are folded", () => {
  assert.equal(calendarFile({ ...event, startsAt: "invalid" }, "https://example.com"), null);
  const file = calendarFile({ ...event, title: "č".repeat(100), endsAt: "invalid" }, "https://example.com");
  assert.match(file, /DTEND:20260329T170000Z/);
  assert.ok(file.split("\r\n").every(line => new TextEncoder().encode(line).length <= 75));
});
