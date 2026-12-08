import "server-only";
import { collections } from "./db";

/** Company holidays (YYYY-MM-DD) between two dates, inclusive. */
export async function getHolidaySet(start: string, end: string) {
  const { holidays } = await collections();
  const rows = await holidays.find({ _id: { $gte: start, $lte: end } }, { projection: { _id: 1 } }).toArray();
  return new Set(rows.map((h) => h._id));
}
