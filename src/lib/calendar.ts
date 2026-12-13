import type { Event } from "./events";

type CalendarEvent = Pick<Event, "id" | "title" | "startsAt" | "endsAt" | "venue" | "description">;

function dates(event: CalendarEvent) {
  const start = new Date(event.startsAt);
  if (!Number.isFinite(start.getTime())) return null;
  const suppliedEnd = new Date(event.endsAt);
  const end = Number.isFinite(suppliedEnd.getTime()) && suppliedEnd > start
    ? suppliedEnd : new Date(start.getTime() + 60 * 60 * 1000);
  const format = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  return { start: format(start), end: format(end) };
}

function eventUrl(origin: string, id: string) {
  const url = new URL("/", origin);
  url.searchParams.set("event", id);
  return url.toString();
}

export function googleCalendarUrl(event: CalendarEvent, origin: string) {
  const times = dates(event);
  if (!times) return null;
  const url = new URL("https://calendar.google.com/calendar/render");
  url.search = new URLSearchParams({ action: "TEMPLATE", text: event.title,
    dates: `${times.start}/${times.end}`, details: `${event.description}\n\n${eventUrl(origin, event.id)}`,
    location: event.venue === "Lokacija uskoro" ? "" : event.venue }).toString();
  return url.toString();
}

function escapeText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

// RFC 5545 folds content lines at 75 octets, including the continuation space.
function fold(line: string) {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let part = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) { lines.push(part); part = " "; size = 1; }
    part += char;
    size += bytes;
  }
  lines.push(part);
  return lines.join("\r\n");
}

export function calendarFile(event: CalendarEvent, origin: string, now = new Date()) {
  const times = dates(event);
  if (!times) return null;
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const url = eventUrl(origin, event.id);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lokalbord//Calendar//HR", "BEGIN:VEVENT",
    `UID:${escapeText(event.id)}@lokalbord.skovacic.dev`, `DTSTAMP:${stamp}`,
    `DTSTART:${times.start}`, `DTEND:${times.end}`, `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(`${event.description}\n\n${url}`)}`,
    ...(event.venue === "Lokacija uskoro" ? [] : [`LOCATION:${escapeText(event.venue)}`]),
    `URL:${url}`, "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
}
