import { TIME_ZONE } from "./config";

/** YYYY-MM-DD in Bangkok time. */
export const bangkokDate = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(d);

/** HH:mm in Bangkok time, from an ISO timestamp. */
export const bangkokTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));

/** 0 = Sunday … 6 = Saturday for a YYYY-MM-DD date. */
export const weekday = (date: string) => new Date(`${date}T12:00:00+07:00`).getUTCDay();

export const baht = (n: number) => n.toLocaleString("th-TH");
export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Shift a YYYY-MM-DD date by `days`. */
export const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00+07:00`);
  d.setUTCDate(d.getUTCDate() + days);
  return bangkokDate(d);
};

export const thaiDate = (date: string) =>
  new Date(`${date}T12:00:00+07:00`).toLocaleDateString("th-TH", { timeZone: TIME_ZONE, weekday: "long", day: "numeric", month: "long", year: "numeric" });
