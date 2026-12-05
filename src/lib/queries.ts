import "server-only";
import { SHIFT_START, type LeaveStatus, type LeaveType, type RequestKind } from "./config";
import { collections, type BranchDoc, type EmployeeDoc, type LeaveDoc, type RequestDoc } from "./db";
import { addDays, bangkokDate, bangkokTime, weekday } from "./format";

export type AttendanceStatus = "on-time" | "late" | "missing" | "day-off" | "leave";
export type AttendanceRow = { employee: EmployeeDoc; branch?: BranchDoc; checkIn: string | null; checkOut: string | null; status: AttendanceStatus };

/** One row per active employee for the given YYYY-MM-DD date, plus counts. */
export async function getAttendance(date: string) {
  const { employees, punches, branches, leaves } = await collections();
  const [staff, rows, branchList, leaveRows] = await Promise.all([
    employees.find({ active: true }).sort({ code: 1 }).toArray(),
    punches.find({ date }).toArray(),
    branches.find().toArray(),
    leaves.find({ status: "approved", startDate: { $lte: date }, endDate: { $gte: date } }, { projection: { employee: 1 } }).toArray(),
  ]);
  const onLeave = new Set(leaveRows.map((l) => l.employee));
  const punchOf = new Map(rows.map((p) => [p.employee, p]));
  const dow = weekday(date);

  const items: AttendanceRow[] = staff.map((employee) => {
    const p = punchOf.get(employee._id);
    const status: AttendanceStatus = p ? (bangkokTime(p.checkIn) > SHIFT_START ? "late" : "on-time") : employee.dayOff === dow ? "day-off" : onLeave.has(employee._id) ? "leave" : "missing";
    return {
      employee,
      branch: branchList.find((b) => b._id === employee.branchId),
      checkIn: p ? bangkokTime(p.checkIn) : null,
      checkOut: p?.checkOut ? bangkokTime(p.checkOut) : null,
      status,
    };
  });
  const count = (s: AttendanceStatus) => items.filter((i) => i.status === s).length;
  const summary = { onTime: count("on-time"), late: count("late"), missing: count("missing"), dayOff: count("day-off"), leave: count("leave") };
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
  const [list, branchList, everyone] = await Promise.all([
    employees.find(query).sort({ code: 1 }).toArray(),
    branches.find().sort({ _id: 1 }).toArray(),
    employees.find({}, { projection: { active: 1, salary: 1, positionAllowance: 1 } }).toArray(),
  ]);
  const active = everyone.filter((e) => e.active);
  const stats = {
    total: everyone.length,
    active: active.length,
    inactive: everyone.length - active.length,
    avgSalary: active.length ? Math.round(active.reduce((sum, e) => sum + e.salary + e.positionAllowance, 0) / active.length) : 0,
  };
  return { employees: list, branches: branchList, stats };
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

/** Profile + the last `days` days of attendance for one employee. */
export async function getEmployeeProfile(id: string, days = 14) {
  const { employees, branches, punches, leaves } = await collections();
  const employee = await employees.findOne({ _id: id });
  if (!employee) return undefined;
  const today = bangkokDate();
  const dates = Array.from({ length: days }, (_, i) => addDays(today, -i));
  const [branch, rows, leaveRows] = await Promise.all([
    branches.findOne({ _id: employee.branchId }),
    punches.find({ employee: id, date: { $in: dates } }).toArray(),
    leaves.find({ employee: id, status: "approved", startDate: { $lte: dates[0] }, endDate: { $gte: dates[dates.length - 1] } }).toArray(),
  ]);
  const punchOf = new Map(rows.map((p) => [p.date, p]));
  const history = dates.map((date) => {
    const p = punchOf.get(date);
    const status: AttendanceStatus = p ? (bangkokTime(p.checkIn) > SHIFT_START ? "late" : "on-time") : employee.dayOff === weekday(date) || date < employee.startDate ? "day-off" : leaveRows.some((l) => l.startDate <= date && l.endDate >= date) ? "leave" : "missing";
    return { date, status, checkIn: p ? bangkokTime(p.checkIn) : null, checkOut: p?.checkOut ? bangkokTime(p.checkOut) : null };
  });
  return { employee, branch, history };
}

export type LeaveRow = { leave: LeaveDoc; employee?: EmployeeDoc };

export async function getLeaves(filter: { status?: LeaveStatus; type?: LeaveType; q?: string }) {
  const { leaves, employees } = await collections();
  const emps = await employees.find().toArray();
  const byId = new Map(emps.map((e) => [e._id, e]));
  const query: Record<string, unknown> = {};
  if (filter.status) query.status = filter.status;
  if (filter.type) query.type = filter.type;
  if (filter.q) {
    const needle = filter.q.toLowerCase();
    const ids = emps.filter((e) => [e.code, e.firstName, e.lastName, e.nickname].some((v) => v.toLowerCase().includes(needle))).map((e) => e._id);
    query.employee = { $in: ids };
  }
  const rows = await leaves.find(query).sort({ createdAt: -1 }).limit(200).toArray();
  const all = await leaves.find({}, { projection: { status: 1 } }).toArray();
  const counts = { all: all.length, pending: 0, approved: 0, rejected: 0 };
  for (const l of all) counts[l.status]++;
  return { rows: rows.map((leave): LeaveRow => ({ leave, employee: byId.get(leave.employee) })), counts };
}

export async function getLeaveStats() {
  const { leaves } = await collections();
  const today = bangkokDate();
  const year = today.slice(0, 4);
  const month = today.slice(0, 7);
  const [pending, onLeaveToday, approvedThisYear] = await Promise.all([
    leaves.countDocuments({ status: "pending" }),
    leaves.countDocuments({ status: "approved", startDate: { $lte: today }, endDate: { $gte: today } }),
    leaves.find({ status: "approved", startDate: { $gte: `${year}-01-01`, $lte: `${year}-12-31` } }, { projection: { days: 1, startDate: 1 } }).toArray(),
  ]);
  return {
    pending,
    onLeaveToday,
    daysThisMonth: approvedThisYear.filter((l) => l.startDate.startsWith(month)).reduce((s, l) => s + l.days, 0),
    daysThisYear: approvedThisYear.reduce((s, l) => s + l.days, 0),
  };
}

export async function getPendingLeaveCount() {
  const { leaves } = await collections();
  return leaves.countDocuments({ status: "pending" });
}

/** Approved leave days used in the current year, per type. */
export async function getLeaveUsage(employee: string) {
  const { leaves } = await collections();
  const year = bangkokDate().slice(0, 4);
  const rows = await leaves.find({ employee, status: "approved", startDate: { $gte: `${year}-01-01`, $lte: `${year}-12-31` } }).toArray();
  const usage: Record<LeaveType, number> = { annual: 0, sick: 0, personal: 0, other: 0 };
  for (const l of rows) usage[l.type] += l.days;
  return usage;
}

export type RequestRow = { request: RequestDoc; employee?: EmployeeDoc };

export async function getRequests(filter: { status?: LeaveStatus; kind?: RequestKind; q?: string }) {
  const { requests, employees } = await collections();
  const emps = await employees.find().toArray();
  const byId = new Map(emps.map((e) => [e._id, e]));
  const query: Record<string, unknown> = {};
  if (filter.status) query.status = filter.status;
  if (filter.kind) query.kind = filter.kind;
  if (filter.q) {
    const needle = filter.q.toLowerCase();
    query.employee = { $in: emps.filter((e) => [e.code, e.firstName, e.lastName, e.nickname].some((v) => v.toLowerCase().includes(needle))).map((e) => e._id) };
  }
  const [rows, all] = await Promise.all([
    requests.find(query).sort({ createdAt: -1 }).limit(200).toArray(),
    requests.find({}, { projection: { status: 1 } }).toArray(),
  ]);
  const counts = { all: all.length, pending: 0, approved: 0, rejected: 0 };
  for (const r of all) counts[r.status]++;
  return { rows: rows.map((request): RequestRow => ({ request, employee: byId.get(request.employee) })), counts };
}

export async function getRequestStats() {
  const { requests } = await collections();
  const month = bangkokDate().slice(0, 7);
  const all = await requests.find({}, { projection: { kind: 1, status: 1, amount: 1, createdAt: 1, decidedAt: 1 } }).toArray();
  const pending = all.filter((r) => r.status === "pending");
  return {
    pending: pending.length,
    pendingDocs: pending.filter((r) => r.kind !== "advance").length,
    pendingAdvanceTotal: pending.filter((r) => r.kind === "advance").reduce((s, r) => s + (r.amount ?? 0), 0),
    approvedAdvanceThisMonth: all.filter((r) => r.kind === "advance" && r.status === "approved" && (r.decidedAt ?? r.createdAt).startsWith(month)).reduce((s, r) => s + (r.amount ?? 0), 0),
  };
}

export async function getPendingRequestCount() {
  const { requests } = await collections();
  return requests.countDocuments({ status: "pending" });
}
