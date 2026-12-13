import type { Event } from "./events";

export type EventListFilter = "Sve" | "Danas" | "Ovaj vikend";

const filterSlugs = { Sve: "sve", Danas: "danas", "Ovaj vikend": "vikend" };
export const filters = Object.keys(filterSlugs) as EventListFilter[];

export function readBoardLink(params: URLSearchParams) {
  const slug = params.get("filter");
  return {
    filter: filters.find((filter) => filterSlugs[filter] === slug),
    submit: params.has("dodaj") && !params.has("event"),
  };
}

export function setListFilter(url: URL, filter: EventListFilter | null) {
  if (filter) url.searchParams.set("filter", filterSlugs[filter]);
  else url.searchParams.delete("filter");
}

const zagrebDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Zagreb", year: "numeric", month: "2-digit", day: "2-digit",
});
const dayMs = 86_400_000;

// Convert a Zagreb calendar date to a day number, independent of DST day length.
function localDay(time: number) {
  const parts = zagrebDate.formatToParts(time);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return Math.floor(Date.UTC(value("year"), value("month") - 1, value("day")) / dayMs);
}

export function matchesEventListFilter(event: Pick<Event, "startsAt" | "endsAt">, filter: EventListFilter, now: number) {
  if (filter === "Sve") return true;
  const start = Date.parse(event.startsAt);
  const end = Date.parse(event.endsAt);
  if (!Number.isFinite(now) || !now || !Number.isFinite(start) || !Number.isFinite(end) || end <= now || end <= start) return false;
  const today = localDay(now);
  const weekday = new Date(today * dayMs).getUTCDay();
  const friday = today + (weekday === 0 ? -2 : 5 - weekday);
  const firstDay = filter === "Danas" ? today : friday;
  const lastDay = filter === "Danas" ? today : friday + 2;
  return localDay(start) <= lastDay && localDay(end - 1) >= firstDay;
}
