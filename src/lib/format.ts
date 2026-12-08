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

/** "2 ปี 8 เดือน" between a YYYY-MM-DD start date and today. */
export const tenure = (start: string, today = bangkokDate()) => {
  const [sy, sm] = start.split("-").map(Number);
  const [ty, tm] = today.split("-").map(Number);
  const months = Math.max(0, (ty - sy) * 12 + (tm - sm) - (today.slice(8) < start.slice(8) ? 1 : 0));
  const y = Math.floor(months / 12), m = months % 12;
  return [y && `${y} ปี`, m && `${m} เดือน`].filter(Boolean).join(" ") || "ไม่ถึงเดือน";
};
export const DAY_NAMES = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];

/** "2026-03" → "มีนาคม 2569" */
export const thaiMonth = (ym: string) =>
  new Date(`${ym}-15T12:00:00+07:00`).toLocaleDateString("th-TH", { timeZone: TIME_ZONE, month: "long", year: "numeric" });
export const isMonth = (s: unknown): s is string => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

/** 510 → "8 ชม. 30 น." */
export const duration = (minutes: number) => {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return [h && `${h} ชม.`, m && `${m} น.`].filter(Boolean).join(" ") || "0 น.";
};
/** "2026-12-05" → "5 ธ.ค." */
export const shortThaiDate = (date: string) => new Date(`${date}T12:00:00+07:00`).toLocaleDateString("th-TH", { timeZone: TIME_ZONE, day: "numeric", month: "short" });
export const shortWeekday = (date: string) => new Date(`${date}T12:00:00+07:00`).toLocaleDateString("th-TH", { timeZone: TIME_ZONE, weekday: "short" });

/** Avatar URL for an employee with a profile photo (the `v` param busts the cache when it changes). */
export const photoSrc = (e: { _id: string; photo?: { key: string } } | undefined) => (e?.photo ? `/employees/${e._id}/file/photo?v=${e.photo.key.slice(-12)}` : undefined);
