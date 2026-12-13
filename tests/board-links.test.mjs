import { strict as assert } from "node:assert";
import { test } from "node:test";
import { readBoardLink, setListFilter } from "../src/lib/event-list-filter.ts";
import { googleMapsUrl } from "../src/lib/events.ts";

const read = (query) => readBoardLink(new URLSearchParams(query));

test("filter links round trip and preserve unrelated parameters", () => {
  const url = new URL("https://example.org/?utm_source=story#board");
  for (const [label, slug] of [["Danas", "danas"], ["Ovaj vikend", "vikend"], ["Sve", "sve"]]) {
    setListFilter(url, label);
    assert.equal(url.searchParams.get("filter"), slug);
    assert.deepEqual(read(url.search), { filter: label, submit: false });
  }
  setListFilter(url, null);
  assert.equal(url.href, "https://example.org/?utm_source=story#board");
  assert.equal(read("?filter=unknown").filter, undefined);
});

test("direct submissions work alongside a filter but never cover event details", () => {
  assert.equal(read("?dodaj").submit, true);
  assert.deepEqual(read("?filter=danas&dodaj="), { filter: "Danas", submit: true });
  assert.equal(read("?event=123&dodaj").submit, false);
});

test("Maps uses the venue in Kutina, encodes special characters and skips missing venues", () => {
  const url = new URL(googleMapsUrl("  Čitaonica & klub #1 "));
  assert.equal(url.origin + url.pathname, "https://www.google.com/maps/search/");
  assert.equal(url.searchParams.get("api"), "1");
  assert.equal(url.searchParams.get("query"), "Čitaonica & klub #1, Kutina");
  assert.equal(new URL(googleMapsUrl("Kino Kutina")).searchParams.get("query"), "Kino Kutina");
  assert.equal(googleMapsUrl("Lokacija uskoro"), null);
  assert.equal(googleMapsUrl("  "), null);
});
