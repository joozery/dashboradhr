import { weekday } from "./format";

/** Calendar days from start to end inclusive, skipping the employee's weekly day off and any company holidays. */
export function countLeaveDays(start: string, end: string, dayOff: number, holidays: ReadonlySet<string> = new Set()) {
  let days = 0;
  for (let d = new Date(`${start}T12:00:00+07:00`), last = new Date(`${end}T12:00:00+07:00`); d <= last; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    if (weekday(iso) !== dayOff && !holidays.has(iso)) days++;
  }
  return days;
}
