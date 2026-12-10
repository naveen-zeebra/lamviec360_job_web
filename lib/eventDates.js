/**
 * Homepage event dates. The API sends event_date as UTC without an offset ("2026-12-15T02:30:00"),
 * which browsers would read as local time. Events are shown in Vietnam time (GMT+7).
 */
export const VN_TIME_ZONE = "Asia/Ho_Chi_Minh";
const VN_OFFSET_MS = 7 * 3600 * 1000;

/** The event date as a Date, reading an offset-less value as UTC. Null when missing or invalid. */
export function parseEventDate(value) {
  if (!value) return null;
  const text = String(value);
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text);
  const d = new Date(hasZone || !text.includes("T") ? text : `${text}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** YYYY-MM-DD in Vietnam time. */
export function vnDateKey(date) {
  return new Date(date.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

/** { day, monthIndex (0-11), year } in Vietnam time. */
export function vnDateParts(date) {
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  return { day: shifted.getUTCDate(), monthIndex: shifted.getUTCMonth(), year: shifted.getUTCFullYear() };
}

/**
 * True when the event's day (Vietnam time) is before today. The API already leaves past events out;
 * this also covers a page left open past midnight. An event later today is still shown.
 */
export function isPastEvent(event, now = new Date()) {
  const d = parseEventDate(event?.event_date);
  return !d || vnDateKey(d) < vnDateKey(now);
}
