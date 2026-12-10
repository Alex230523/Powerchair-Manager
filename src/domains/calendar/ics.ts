// RFC 5545: UTC instants and one stable VEVENT per materialized occurrence.
export function escapeIcs(s: string) {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "");
}
export function foldLine(s: string) {
  let line = "",
    bytes = 0;
  const result: string[] = [];
  for (const ch of s) {
    const n = Buffer.byteLength(ch);
    if (bytes + n > 75) {
      result.push(line);
      line = " ";
      bytes = 1;
    }
    line += ch;
    bytes += n;
  }
  result.push(line);
  return result.join("\r\n");
}
export type IcsEvent = {
  id: string;
  title: string;
  starts_at: Date;
  ends_at: Date;
  updated_at: Date;
  version: number;
  status: string;
  location: string;
  /** Sport Easy, step 1: the meeting time, in minutes before the start. */
  meet_minutes_before?: number | null;
};
/** « Rendez-vous à 10:45 », in Brussels time: a calendar app shows DTSTART only. */
export function meetLine(e: Pick<IcsEvent, "starts_at" | "meet_minutes_before">) {
  if (!e.meet_minutes_before) return null;
  const at = new Date(e.starts_at.getTime() - e.meet_minutes_before * 60000);
  return "Rendez-vous à " + new Intl.DateTimeFormat("fr-BE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" }).format(at).replace(" h ", ":");
}
const stamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
export function calendarIcs(events: IcsEvent[], baseUrl: string, days: { uid: string; date: string; title: string }[] = []) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Powerchair Football Manager//Calendar//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  for (const e of events)
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + e.id + "@pfm",
      "DTSTAMP:" + stamp(e.updated_at),
      "LAST-MODIFIED:" + stamp(e.updated_at),
      "DTSTART:" + stamp(e.starts_at),
      "DTEND:" + stamp(e.ends_at),
      "SEQUENCE:" + e.version,
      "STATUS:" + (e.status === "cancelled" ? "CANCELLED" : "CONFIRMED"),
      "SUMMARY:" + escapeIcs(e.title),
      "LOCATION:" + escapeIcs(e.location),
      ...(meetLine(e) ? ["DESCRIPTION:" + escapeIcs(meetLine(e)!)] : []),
      "URL:" + baseUrl + "/fr/calendar",
      "END:VEVENT",
    );
  // Whole-day dates (money deadlines, wave 15).
  for (const d of days) {
    const next = new Date(d.date + "T12:00:00Z");
    next.setUTCDate(next.getUTCDate() + 1);
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + d.uid + "-" + d.date + "@pfm",
      "DTSTAMP:" + stamp(new Date()),
      "DTSTART;VALUE=DATE:" + d.date.replaceAll("-", ""),
      "DTEND;VALUE=DATE:" + next.toISOString().slice(0, 10).replaceAll("-", ""),
      "SUMMARY:" + escapeIcs(d.title),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
