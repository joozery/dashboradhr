import "server-only";
import { SHIFT_START } from "./config";
import { collections, type BranchDoc, type EmployeeDoc } from "./db";
import { bangkokTime, weekday } from "./format";

export type AttendanceStatus = "on-time" | "late" | "missing" | "day-off";
export type AttendanceRow = { employee: EmployeeDoc; branch?: BranchDoc; checkIn: string | null; checkOut: string | null; status: AttendanceStatus };

/** One row per active employee for the given YYYY-MM-DD date, plus counts. */
export async function getAttendance(date: string) {
  const { employees, punches, branches } = await collections();
  const [staff, rows, branchList] = await Promise.all([
    employees.find({ active: true }).sort({ code: 1 }).toArray(),
    punches.find({ date }).toArray(),
    branches.find().toArray(),
  ]);
  const punchOf = new Map(rows.map((p) => [p.employee, p]));
  const dow = weekday(date);

  const items: AttendanceRow[] = staff.map((employee) => {
    const p = punchOf.get(employee._id);
    const status: AttendanceStatus = p ? (bangkokTime(p.checkIn) > SHIFT_START ? "late" : "on-time") : employee.dayOff === dow ? "day-off" : "missing";
    return {
      employee,
      branch: branchList.find((b) => b._id === employee.branchId),
      checkIn: p ? bangkokTime(p.checkIn) : null,
      checkOut: p?.checkOut ? bangkokTime(p.checkOut) : null,
      status,
    };
  });
  const count = (s: AttendanceStatus) => items.filter((i) => i.status === s).length;
  const summary = { onTime: count("on-time"), late: count("late"), missing: count("missing"), dayOff: count("day-off") };
  return { items, summary, working: summary.onTime + summary.late + summary.missing, branches: branchList };
}

export async function getEmployees(filter: { q?: string; branchId?: string; status?: string }) {
  const { employees, branches } = await collections();
  const query: Record<string, unknown> = {};
  if (filter.branchId) query.branchId = filter.branchId;
  if (filter.status === "active") query.active = true;
  if (filter.status === "inactive") query.active = false;
  if (filter.q) {
    const rx = { $regex: filter.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    query.$or = [{ code: rx }, { firstName: rx }, { lastName: rx }, { nickname: rx }];
  }
  const [list, branchList, activeCount] = await Promise.all([
    employees.find(query).sort({ code: 1 }).toArray(),
    branches.find().sort({ _id: 1 }).toArray(),
    employees.countDocuments({ active: true }),
  ]);
  return { employees: list, branches: branchList, activeCount };
}

export async function getHeadcountByBranch() {
  const { employees, branches } = await collections();
  const [staff, branchList] = await Promise.all([employees.find({ active: true }).toArray(), branches.find().sort({ _id: 1 }).toArray()]);
  return {
    total: staff.length,
    payroll: staff.reduce((sum, e) => sum + e.salary + e.positionAllowance, 0),
    branches: branchList.map((b) => ({ id: b._id, name: b.name, count: staff.filter((e) => e.branchId === b._id).length })),
  };
}
