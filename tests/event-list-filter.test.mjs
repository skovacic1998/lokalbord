import { strict as assert } from "node:assert";
import { test } from "node:test";
import { matchesEventListFilter } from "../src/lib/event-list-filter.ts";

const event = (startsAt, endsAt) => ({ startsAt, endsAt });
const match = matchesEventListFilter;

test("today uses Zagreb's date and includes ongoing events", () => {
  const now = Date.parse("2026-06-11T22:30:00Z"); // Friday in Zagreb
  assert.equal(match(event("2026-06-11T20:00:00Z", "2026-06-12T02:00:00Z"), "Danas", now), true);
  assert.equal(match(event("2026-06-11T18:00:00Z", "2026-06-11T22:00:00Z"), "Danas", now), false);
});

test("weekend is Friday through Sunday, including ongoing events", () => {
  const now = Date.parse("2026-06-11T10:00:00Z"); // Thursday
  assert.equal(match(event("2026-06-12T08:00:00Z", "2026-06-12T09:00:00Z"), "Ovaj vikend", now), true);
  assert.equal(match(event("2026-06-14T20:00:00Z", "2026-06-14T21:00:00Z"), "Ovaj vikend", now), true);
  assert.equal(match(event("2026-06-14T22:00:00Z", "2026-06-15T01:00:00Z"), "Ovaj vikend", now), false);
  assert.equal(match(event("2026-06-11T08:00:00Z", "2026-06-12T09:00:00Z"), "Ovaj vikend", now), true);
  assert.equal(match(event("2026-06-11T08:00:00Z", "2026-06-11T22:00:00Z"), "Ovaj vikend", now), false);
});

test("Sunday stays in the current weekend, including across DST", () => {
  const now = Date.parse("2026-03-29T10:00:00Z");
  assert.equal(match(event("2026-03-29T14:00:00Z", "2026-03-29T15:00:00Z"), "Ovaj vikend", now), true);
  assert.equal(match(event("2026-04-03T14:00:00Z", "2026-04-03T15:00:00Z"), "Ovaj vikend", now), false);
});
