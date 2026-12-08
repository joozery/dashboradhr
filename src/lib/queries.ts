import type { Paging } from "./paging";
import "server-only";
import { type TaskStatus, type LeaveStatus, type LeaveType, type RequestKind } from "./config";
import { collections, EMPLOYEE_SAFE, type TaskDoc, type DailyReportDoc, type BranchDoc, type EmployeeDoc, type LeaveDoc, type PayrollAdjustmentDoc, type RequestDoc } from "./db";
import { addDays, bangkokDate, bangkokTime, weekday } from "./format";
import { getHolidaySet } from "./holidays";
import { getLeaveQuota, leaveBalance } from "./leave-quota";
import { getWorkSettings } from "./work-settings";
import { computePayslip, type Payslip } from "./payroll";

export type AttendanceStatus = "on-time" | "late" | "missing" | "day-off" | "leave";
export type AttendanceRow = {
  employee: EmployeeDoc;
  branch?: BranchDoc;
  checkIn: string | null;
  checkOut: string | null;
  status: AttendanceStatus;
  lateMinutes: number; // minutes after SHIFT_START (0 if on time or absent)
  workedMinutes: number | null; // null until the employee has checked out
};

const minutesOf = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

/** The single rule for an employee's status on a date; used by the daily view and the trend. */
function statusFor(dayOff: number, date: string, checkInIso: string | undefined, onLeave: boolean, holiday: boolean, shiftStart: string): AttendanceStatus {
  if (checkInIso) return bangkokTime(checkInIso) > shiftStart ? "late" : "on-time";
  if (holiday || dayOff === weekday(date)) return "day-off"; // company holiday or the weekly day off
  return onLeave ? "leave" : "missing";
}

/** One row per active employee for the given YYYY-MM-DD date, plus counts. */
export async function getAttendance(date: string) {
  const { employees, punches, branches, leaves } = await collections();
  const holiday = (await getHolidaySet(date, date)).has(date);
  const { shiftStart } = await getWorkSettings();
  const [staff, rows, branchList, leaveRows] = await Promise.all([
    // Someone who hasn't started yet isn't "missing" on earlier dates.
    employees.find({ active: true, startDate: { $lte: date } }, { projection: EMPLOYEE_SAFE }).sort({ code: 1 }).toArray(),
    punches.find({ date }).toArray(),
    branches.find().toArray(),
    leaves.find({ status: "approved", startDate: { $lte: date }, endDate: { $gte: date } }, { projection: { employee: 1 } }).toArray(),
  ]);
  const onLeave = new Set(leaveRows.map((l) => l.employee));
  const punchOf = new Map(rows.map((p) => [p.employee, p]));

  const items: AttendanceRow[] = staff.map((employee) => {
    const p = punchOf.get(employee._id);
    const status = statusFor(employee.dayOff, date, p?.checkIn, onLeave.has(employee._id), holiday, employee.shiftStart ?? shiftStart);
    return {
      employee,
      branch: branchList.find((b) => b._id === employee.branchId),
      checkIn: p ? bangkokTime(p.checkIn) : null,
      checkOut: p?.checkOut ? bangkokTime(p.checkOut) : null,
      status,
      lateMinutes: p ? Math.max(0, minutesOf(bangkokTime(p.checkIn)) - minutesOf(employee.shiftStart ?? shiftStart)) : 0,
      workedMinutes: p?.checkOut ? Math.max(0, Math.round((new Date(p.checkOut).getTime() - new Date(p.checkIn).getTime()) / 60000)) : null,
    };
  });
  const count = (s: AttendanceStatus) => items.filter((i) => i.status === s).length;
  const summary = { onTime: count("on-time"), late: count("late"), missing: count("missing"), dayOff: count("day-off"), leave: count("leave") };
  return { items, summary, working: summary.onTime + summary.late + summary.missing, branches: branchList };
}

export async function getEmployees(filter: { q?: string; branchId?: string; status?: string }, paging?: Paging) {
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
    (paging ? employees.find(query, { projection: EMPLOYEE_SAFE }).sort({ code: 1 }).skip((paging.page - 1) * paging.size).limit(paging.size) : employees.find(query, { projection: EMPLOYEE_SAFE }).sort({ code: 1 })).toArray(),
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
  return { employees: list, branches: branchList, stats, total: await employees.countDocuments(query) };
}

export async function getHeadcountByBranch() {
  const { employees, branches } = await collections();
  const [staff, branchList] = await Promise.all([employees.find({ active: true }, { projection: EMPLOYEE_SAFE }).toArray(), branches.find().sort({ _id: 1 }).toArray()]);
  return {
    total: staff.length,
    payroll: staff.reduce((sum, e) => sum + e.salary + e.positionAllowance, 0),
    branches: branchList.map((b) => ({ id: b._id, name: b.name, count: staff.filter((e) => e.branchId === b._id).length })),
  };
}

/** Profile + the last `days` days of attendance for one employee. */
export async function getEmployeeProfile(id: string, days = 14) {
  const { employees, branches, punches, leaves } = await collections();
  const found = await employees.findOne({ _id: id });
  if (!found) return undefined;
  const { passwordHash, ...employee } = found;
  const hasPassword = Boolean(passwordHash);
  const today = bangkokDate();
  const dates = Array.from({ length: days }, (_, i) => addDays(today, -i));
  const { shiftStart } = await getWorkSettings();
  const [branch, rows, leaveRows] = await Promise.all([
    branches.findOne({ _id: employee.branchId }),
    punches.find({ employee: id, date: { $in: dates } }).toArray(),
    leaves.find({ employee: id, status: "approved", startDate: { $lte: dates[0] }, endDate: { $gte: dates[dates.length - 1] } }).toArray(),
  ]);
  const punchOf = new Map(rows.map((p) => [p.date, p]));
  const history = dates.map((date) => {
    const p = punchOf.get(date);
    const status: AttendanceStatus = p ? (bangkokTime(p.checkIn) > (employee.shiftStart ?? shiftStart) ? "late" : "on-time") : employee.dayOff === weekday(date) || date < employee.startDate ? "day-off" : leaveRows.some((l) => l.startDate <= date && l.endDate >= date) ? "leave" : "missing";
    return { date, status, checkIn: p ? bangkokTime(p.checkIn) : null, checkOut: p?.checkOut ? bangkokTime(p.checkOut) : null };
  });
  return { employee, branch, history, hasPassword };
}

export type LeaveRow = { leave: LeaveDoc; employee?: EmployeeDoc };

export async function getLeaves(filter: { status?: LeaveStatus; type?: LeaveType; q?: string }, paging?: Paging) {
  const { leaves, employees } = await collections();
  const emps = await employees.find({}, { projection: EMPLOYEE_SAFE }).toArray();
  const byId = new Map(emps.map((e) => [e._id, e]));
  const query: Record<string, unknown> = {};
  if (filter.status) query.status = filter.status;
  if (filter.type) query.type = filter.type;
  if (filter.q) {
    const needle = filter.q.toLowerCase();
    const ids = emps.filter((e) => [e.code, e.firstName, e.lastName, e.nickname].some((v) => v.toLowerCase().includes(needle))).map((e) => e._id);
    query.employee = { $in: ids };
  }
  const cursor = leaves.find(query).sort({ createdAt: -1, _id: -1 });
  if (paging) cursor.skip((paging.page - 1) * paging.size).limit(paging.size);
  const [rows, total, grouped] = await Promise.all([cursor.toArray(), leaves.countDocuments(query), leaves.aggregate<{ _id: LeaveStatus; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]).toArray()]);
  const counts = { all: 0, pending: 0, approved: 0, rejected: 0 };
  for (const g of grouped) { counts[g._id] = g.n; counts.all += g.n; }
  return { rows: rows.map((leave): LeaveRow => ({ leave, employee: byId.get(leave.employee) })), counts, total };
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

/** Leave days used in a year (default: this year), per type. Approved only, or approved + pending with `includePending` (what counts against the quota). */
export async function getLeaveUsage(employee: string, { year = bangkokDate().slice(0, 4), includePending = false } = {}) {
  const { leaves } = await collections();
  const rows = await leaves.find({ employee, status: includePending ? { $in: ["approved", "pending"] } : "approved", startDate: { $gte: `${year}-01-01`, $lte: `${year}-12-31` } }).toArray();
  const usage: Record<LeaveType, number> = { annual: 0, sick: 0, personal: 0, other: 0 };
  for (const l of rows) usage[l.type] += l.days;
  return usage;
}

export type RequestRow = { request: RequestDoc; employee?: EmployeeDoc };

export async function getRequests(filter: { status?: LeaveStatus; kind?: RequestKind; q?: string }, paging?: Paging) {
  const { requests, employees } = await collections();
  const emps = await employees.find({}, { projection: EMPLOYEE_SAFE }).toArray();
  const byId = new Map(emps.map((e) => [e._id, e]));
  const query: Record<string, unknown> = {};
  if (filter.status) query.status = filter.status;
  if (filter.kind) query.kind = filter.kind;
  if (filter.q) {
    const needle = filter.q.toLowerCase();
    query.employee = { $in: emps.filter((e) => [e.code, e.firstName, e.lastName, e.nickname].some((v) => v.toLowerCase().includes(needle))).map((e) => e._id) };
  }
  const cursor = requests.find(query).sort({ createdAt: -1, _id: -1 });
  if (paging) cursor.skip((paging.page - 1) * paging.size).limit(paging.size);
  const [rows, total, grouped] = await Promise.all([cursor.toArray(), requests.countDocuments(query), requests.aggregate<{ _id: LeaveStatus; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]).toArray()]);
  const counts = { all: 0, pending: 0, approved: 0, rejected: 0 };
  for (const g of grouped) { counts[g._id] = g.n; counts.all += g.n; }
  return { rows: rows.map((request): RequestRow => ({ request, employee: byId.get(request.employee) })), counts, total };
}

export async function getRequestStats() {
  const { requests } = await collections();
  const month = bangkokDate().slice(0, 7);
  // Only pending requests plus this month's approved advances are needed, so don't load the whole history.
  const relevant = await requests.find({ $or: [{ status: "pending" }, { kind: "advance", status: "approved", $or: [{ decidedAt: { $regex: `^${month}` } }, { decidedAt: { $exists: false }, createdAt: { $regex: `^${month}` } }] }] }, { projection: { kind: 1, status: 1, amount: 1, createdAt: 1, decidedAt: 1 } }).toArray();
  const pending = relevant.filter((r) => r.status === "pending");
  return {
    pending: pending.length,
    pendingDocs: pending.filter((r) => r.kind !== "advance").length,
    pendingAdvanceTotal: pending.filter((r) => r.kind === "advance").reduce((s, r) => s + (r.amount ?? 0), 0),
    approvedAdvanceThisMonth: relevant.filter((r) => r.kind === "advance" && r.status === "approved" && (r.decidedAt ?? r.createdAt).startsWith(month)).reduce((s, r) => s + (r.amount ?? 0), 0),
  };
}

export async function getPendingRequestCount() {
  const { requests } = await collections();
  return requests.countDocuments({ status: "pending" });
}

export type PayrollRow = {
  employeeId: string;
  code: string;
  name: string;
  branch: string;
  absentDays: number; // effective (override or automatic)
  autoAbsentDays: number;
  leaveDays: number;
  otHours: number;
  adjustment?: Pick<PayrollAdjustmentDoc, "commission" | "otherEarnings" | "otherDeductions" | "bonus" | "diligence" | "tax" | "absentDays" | "note">;
  slip: Payslip;
};

const monthEnd = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${ym}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;
};

/** Live payroll for a month, or the frozen snapshot if the month has been closed. */
export async function getPayroll(ym: string) {
  const { employees, branches, punches, leaves, requests, adjustments, runs } = await collections();
  const run = await runs.findOne({ _id: ym });
  const end = monthEnd(ym);

  if (run) {
    const adjs = await adjustments.find({ month: ym }).toArray();
    const adjBy = new Map(adjs.map((a) => [a.employee, a]));
    const rows: PayrollRow[] = run.payslips.map((p) => ({
      employeeId: p.employee, code: p.code, name: p.name, branch: p.branch, absentDays: p.absentDays, autoAbsentDays: p.absentDays, leaveDays: 0, otHours: 0,
      adjustment: adjBy.get(p.employee), slip: p.slip,
    }));
    return { rows, closed: { at: run.closedAt, by: run.closedBy }, noPunchData: false };
  }

  const today = bangkokDate();
  const work = await getWorkSettings();
  const [staff, branchList, punchRows, leaveRows, advRows, adjRows, otRows] = await Promise.all([
    employees.find({ active: true, startDate: { $lte: end } }, { projection: EMPLOYEE_SAFE }).sort({ code: 1 }).toArray(),
    branches.find().toArray(),
    punches.find({ date: { $gte: `${ym}-01`, $lte: end } }, { projection: { employee: 1, date: 1 } }).toArray(),
    leaves.find({ status: "approved", startDate: { $lte: end }, endDate: { $gte: `${ym}-01` } }).toArray(),
    requests.find({ kind: "advance", status: "approved", createdAt: { $gte: `${ym}-01`, $lt: `${addDays(end, 1)}` } }, { projection: { employee: 1, amount: 1 } }).toArray(),
    adjustments.find({ month: ym }).toArray(),
    requests.find({ kind: "ot", status: "approved", otDate: { $gte: `${ym}-01`, $lte: end } }, { projection: { employee: 1, otHours: 1 } }).toArray(),
  ]);

  const holidaySet = await getHolidaySet(`${ym}-01`, end);
  const noPunchData = punchRows.length === 0;
  const punched = new Set(punchRows.map((p) => `${p.employee}|${p.date}`));
  const adjBy = new Map(adjRows.map((a) => [a.employee, a]));

  const rows = staff.map((e): PayrollRow => {
    let autoAbsent = 0;
    let leaveDays = 0;
    const last = end < today ? end : addDays(today, -1); // today isn't over yet
    for (let d = e.startDate > `${ym}-01` ? e.startDate : `${ym}-01`; d <= last; d = addDays(d, 1)) {
      if (weekday(d) === e.dayOff || holidaySet.has(d) || punched.has(`${e._id}|${d}`)) continue;
      if (leaveRows.some((l) => l.employee === e._id && l.startDate <= d && l.endDate >= d)) leaveDays++;
      else autoAbsent++;
    }
    if (noPunchData) autoAbsent = 0; // no attendance recorded at all: never deduct automatically
    const adj = adjBy.get(e._id);
    const otHours = otRows.filter((r) => r.employee === e._id).reduce((s, r) => s + (r.otHours ?? 0), 0);
    const absentDays = adj?.absentDays ?? autoAbsent;
    const slip = computePayslip({
      salary: e.salary, allowance: e.positionAllowance,
      commission: adj?.commission ?? 0, otherEarnings: adj?.otherEarnings ?? 0, otherDeductions: adj?.otherDeductions ?? 0, bonus: adj?.bonus ?? 0, diligence: adj?.diligence ?? 0, tax: adj?.tax ?? 0,
      advances: advRows.filter((r) => r.employee === e._id).reduce((s, r) => s + (r.amount ?? 0), 0),
      absentDays,
      otHours, otMultiplier: work.otMultiplier,
    });
    return {
      employeeId: e._id, code: e.code, name: `${e.prefix}${e.firstName} ${e.lastName}`,
      branch: branchList.find((b) => b._id === e.branchId)?.name ?? "",
      absentDays, autoAbsentDays: autoAbsent, leaveDays, otHours,
      adjustment: adj && { commission: adj.commission, otherEarnings: adj.otherEarnings, otherDeductions: adj.otherDeductions, bonus: adj.bonus, diligence: adj.diligence, tax: adj.tax, absentDays: adj.absentDays, note: adj.note },
      slip,
    };
  });
  return { rows, closed: undefined, noPunchData };
}

export const payrollTotals = (rows: PayrollRow[]) => ({
  net: rows.reduce((s, r) => s + r.slip.net, 0),
  earnings: rows.reduce((s, r) => s + r.slip.totalEarnings, 0),
  sso: rows.reduce((s, r) => s + r.slip.sso, 0),
  advances: rows.reduce((s, r) => s + (r.slip.deductions[1]?.amount ?? 0), 0),
});

export type TrendDay = { date: string; onTime: number; late: number; missing: number; leave: number; dayOff: number; working: number };

/** Attendance summary for the `days` days ending at `endDate` (oldest first), from three queries in total. */
export async function getAttendanceTrend(endDate: string, days = 7): Promise<TrendDay[]> {
  const dates = Array.from({ length: days }, (_, i) => addDays(endDate, i - (days - 1)));
  const { employees, punches, leaves } = await collections();
  const [staff, punchRows, leaveRows] = await Promise.all([
    employees.find({ active: true, startDate: { $lte: endDate } }, { projection: { _id: 1, dayOff: 1, startDate: 1, shiftStart: 1 } }).toArray(),
    punches.find({ date: { $gte: dates[0], $lte: endDate } }, { projection: { employee: 1, date: 1, checkIn: 1 } }).toArray(),
    leaves.find({ status: "approved", startDate: { $lte: endDate }, endDate: { $gte: dates[0] } }, { projection: { employee: 1, startDate: 1, endDate: 1 } }).toArray(),
  ]);
  const punchAt = new Map(punchRows.map((p) => [`${p.employee}|${p.date}`, p.checkIn]));
  const holidaySet = await getHolidaySet(dates[0], endDate);
  const { shiftStart } = await getWorkSettings();

  return dates.map((date) => {
    const day: TrendDay = { date, onTime: 0, late: 0, missing: 0, leave: 0, dayOff: 0, working: 0 };
    for (const e of staff) {
      if (e.startDate > date) continue;
      const onLeave = leaveRows.some((l) => l.employee === e._id && l.startDate <= date && l.endDate >= date);
      const st = statusFor(e.dayOff, date, punchAt.get(`${e._id}|${date}`), onLeave, holidaySet.has(date), e.shiftStart ?? shiftStart);
      if (st === "on-time") day.onTime++; else if (st === "late") day.late++; else if (st === "missing") day.missing++; else if (st === "leave") day.leave++; else day.dayOff++;
    }
    day.working = day.onTime + day.late + day.missing;
    return day;
  });
}

export type LeaveAlert = { employee: EmployeeDoc; branch?: BranchDoc; type: LeaveType; used: number; quota: number; remaining: number; out: boolean };

/** Employees whose approved leave this year has used up, or nearly used up, a type's quota. Used-up ones first. */
export async function getLeaveAlerts(): Promise<LeaveAlert[]> {
  const { leaves, employees, branches } = await collections();
  const year = bangkokDate().slice(0, 4);
  const [quota, rows, staff, branchList] = await Promise.all([
    getLeaveQuota(),
    leaves.find({ status: "approved", startDate: { $gte: `${year}-01-01`, $lte: `${year}-12-31` } }, { projection: { employee: 1, type: 1, days: 1 } }).toArray(),
    employees.find({ active: true }, { projection: EMPLOYEE_SAFE }).toArray(),
    branches.find().toArray(),
  ]);
  const used = new Map<string, number>();
  for (const l of rows) used.set(`${l.employee}|${l.type}`, (used.get(`${l.employee}|${l.type}`) ?? 0) + l.days);
  const alerts: LeaveAlert[] = [];
  for (const e of staff) {
    for (const type of Object.keys(quota) as LeaveType[]) {
      const b = leaveBalance(quota[type], used.get(`${e._id}|${type}`) ?? 0);
      if (b.out || b.low) alerts.push({ employee: e, branch: branchList.find((x) => x._id === e.branchId), type, used: b.used, quota: b.quota, remaining: b.remaining ?? 0, out: b.out });
    }
  }
  return alerts.sort((a, b) => Number(b.out) - Number(a.out) || a.remaining - b.remaining);
}

export type AttendanceReportRow = { employee: EmployeeDoc; branch?: BranchDoc; worked: number; onTime: number; late: number; lateMinutes: number; absent: number; leave: number; workedMinutes: number; overtimeMinutes: number };

/** Per-employee attendance totals for a month (days up to today only), using the same status rules as the daily view. */
export async function getMonthlyAttendanceReport(ym: string): Promise<AttendanceReportRow[]> {
  const { employees, punches, leaves, branches } = await collections();
  const first = `${ym}-01`;
  const last = addDays(`${ym}-${String(new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate()).padStart(2, "0")}`, 0);
  const today = bangkokDate();
  const end = last < today ? last : today;
  const [staff, branchList, punchRows, leaveRows, holidaySet, work] = await Promise.all([
    employees.find({ active: true, startDate: { $lte: last } }, { projection: EMPLOYEE_SAFE }).sort({ code: 1 }).toArray(),
    branches.find().toArray(),
    punches.find({ date: { $gte: first, $lte: last } }).toArray(),
    leaves.find({ status: "approved", startDate: { $lte: last }, endDate: { $gte: first } }).toArray(),
    getHolidaySet(first, last),
    getWorkSettings(),
  ]);
  const punchOf = new Map(punchRows.map((p) => [`${p.employee}|${p.date}`, p]));
  return staff.map((employee) => {
    const row: AttendanceReportRow = { employee, branch: branchList.find((b) => b._id === employee.branchId), worked: 0, onTime: 0, late: 0, lateMinutes: 0, absent: 0, leave: 0, workedMinutes: 0, overtimeMinutes: 0 };
    for (let d = employee.startDate > first ? employee.startDate : first; d <= end; d = addDays(d, 1)) {
      const p = punchOf.get(`${employee._id}|${d}`);
      const onLeave = leaveRows.some((l) => l.employee === employee._id && l.startDate <= d && l.endDate >= d);
      const st = statusFor(employee.dayOff, d, p?.checkIn, onLeave, holidaySet.has(d), employee.shiftStart ?? work.shiftStart);
      if (st === "on-time") { row.onTime++; row.worked++; } else if (st === "late") { row.late++; row.worked++; row.lateMinutes += Math.max(0, minutesOf(bangkokTime(p!.checkIn)) - minutesOf(employee.shiftStart ?? work.shiftStart)); }
      else if (st === "leave") row.leave++; else if (st === "missing" && d < today) row.absent++;
      if (p?.checkOut) row.overtimeMinutes += Math.max(0, minutesOf(bangkokTime(p.checkOut)) - minutesOf(employee.shiftEnd ?? work.shiftEnd));
      if (p?.checkOut) row.workedMinutes += Math.max(0, Math.round((new Date(p.checkOut).getTime() - new Date(p.checkIn).getTime()) / 60000));
    }
    return row;
  });
}

export type TaskRow = { task: TaskDoc; employee?: EmployeeDoc; overdue: boolean };

export async function getTasks(filter: { status?: TaskStatus; employee?: string }, paging?: Paging) {
  const { tasks, employees } = await collections();
  const emps = await employees.find({}, { projection: EMPLOYEE_SAFE }).toArray();
  const byId = new Map(emps.map((e) => [e._id, e]));
  const today = bangkokDate();
  const query: Record<string, unknown> = {};
  if (filter.status) query.status = filter.status;
  if (filter.employee) query.employee = filter.employee;
  const cursor = tasks.find(query).sort({ createdAt: -1, _id: -1 });
  if (paging) cursor.skip((paging.page - 1) * paging.size).limit(paging.size);
  const [page, total, grouped, overdue] = await Promise.all([
    cursor.toArray(),
    tasks.countDocuments(query),
    tasks.aggregate<{ _id: TaskStatus; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]).toArray(),
    tasks.countDocuments({ status: { $ne: "done" }, dueDate: { $lt: today } }),
  ]);
  const counts = { all: 0, todo: 0, doing: 0, submitted: 0, done: 0, overdue };
  for (const g of grouped) { counts[g._id] = g.n; counts.all += g.n; }
  const rows = page.map((task): TaskRow => ({ task, employee: byId.get(task.employee), overdue: task.status !== "done" && task.dueDate < today }));
  return { rows, counts, total, employees: emps.filter((e) => e.active) };
}

export async function getPendingTaskCount() {
  const { tasks } = await collections();
  return tasks.countDocuments({ status: "submitted" });
}

export type ReportRow = { report: DailyReportDoc; employee?: EmployeeDoc };
export async function getRecentReports(limit = 30): Promise<ReportRow[]> {
  const { dailyReports, employees } = await collections();
  const rows = await dailyReports.find({}).sort({ date: -1, updatedAt: -1 }).limit(limit).toArray();
  const emps = await employees.find({ _id: { $in: [...new Set(rows.map((r) => r.employee))] } }, { projection: EMPLOYEE_SAFE }).toArray();
  const byId = new Map(emps.map((e) => [e._id, e]));
  return rows.map((report) => ({ report, employee: byId.get(report.employee) }));
}

export type RuleAlert = { id: string; tone: "danger" | "warning"; title: string; detail: string; href: string };

/** Alerts from the HR-configured rules (settings > work): repeated lateness/absence this month and requests waiting too long. */
export async function getRuleAlerts(): Promise<RuleAlert[]> {
  const work = await getWorkSettings();
  const alerts: RuleAlert[] = [];
  const month = bangkokDate().slice(0, 7);
  if (work.lateAlert > 0 || work.absentAlert > 0) {
    for (const r of await getMonthlyAttendanceReport(month)) {
      const name = `${r.employee.prefix}${r.employee.firstName} ${r.employee.lastName}`;
      if (work.lateAlert > 0 && r.late >= work.lateAlert) alerts.push({ id: `late-${r.employee._id}`, tone: "warning", title: name, detail: `มาสาย ${r.late} ครั้งในเดือนนี้ (รวม ${r.lateMinutes} นาที)`, href: `/employees/${r.employee._id}` });
      if (work.absentAlert > 0 && r.absent >= work.absentAlert) alerts.push({ id: `absent-${r.employee._id}`, tone: "danger", title: name, detail: `ขาดงาน/ไม่พบการลงเวลา ${r.absent} วันในเดือนนี้`, href: `/employees/${r.employee._id}` });
    }
  }
  if (work.staleDays > 0) {
    const { leaves, requests } = await collections();
    const cutoff = new Date(Date.now() - work.staleDays * 86400_000).toISOString();
    const [l, q] = await Promise.all([leaves.countDocuments({ status: "pending", createdAt: { $lt: cutoff } }), requests.countDocuments({ status: "pending", createdAt: { $lt: cutoff } })]);
    if (l > 0) alerts.push({ id: "stale-leave", tone: "warning", title: `ใบลาค้างอนุมัติ ${l} ใบ`, detail: `เกิน ${work.staleDays} วันแล้ว`, href: "/leave?status=pending" });
    if (q > 0) alerts.push({ id: "stale-req", tone: "warning", title: `คำขอค้างอนุมัติ ${q} รายการ`, detail: `เกิน ${work.staleDays} วันแล้ว`, href: "/requests?status=pending" });
  }
  return alerts.sort((a, b) => Number(b.tone === "danger") - Number(a.tone === "danger"));
}

/** This month's overtime picture: approved OT requests vs. hours people actually stayed past their shift end. */
export async function getOvertimeStats() {
  const month = bangkokDate().slice(0, 7);
  const { requests } = await collections();
  const [approved, pending, report] = await Promise.all([
    requests.find({ kind: "ot", status: "approved", otDate: { $gte: `${month}-01`, $lte: `${month}-31` } }, { projection: { otHours: 1 } }).toArray(),
    requests.countDocuments({ kind: "ot", status: "pending" }),
    getMonthlyAttendanceReport(month),
  ]);
  const approvedHours = approved.reduce((s, r) => s + (r.otHours ?? 0), 0);
  const stayedHours = Math.round((report.reduce((s, r) => s + r.overtimeMinutes, 0) / 60) * 10) / 10;
  const top = report.filter((r) => r.overtimeMinutes > 0).sort((a, b) => b.overtimeMinutes - a.overtimeMinutes).slice(0, 3).map((r) => ({ name: `${r.employee.firstName} ${r.employee.lastName}`, hours: Math.round((r.overtimeMinutes / 60) * 10) / 10 }));
  return { approvedHours, approvedCount: approved.length, pending, stayedHours, top };
}
