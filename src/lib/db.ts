import "server-only";
import { MongoClient, type Db } from "mongodb";
import type { Payslip } from "./payroll";
import { EMPLOYEE_DOC_KINDS } from "./config";
import type { RecordKind, TaskPriority, TaskStatus } from "./config";
import type { CertKind, LeaveStatus, LeaveType, RequestKind, Role } from "./config";

export type UserDoc = { _id: string; name: string; role: Role; passwordHash: string };
/** Company-wide public holiday. _id = YYYY-MM-DD. */
export type HolidayDoc = { _id: string; name: string };
/** Company-wide settings, one document per key. _id "leaveQuota" holds yearly leave days per type (0 = unlimited). */
export type SettingDoc = { _id: string; [field: string]: unknown };
/** A task HR assigns to one employee. todo → doing → submitted (employee hands in) → done (HR approves) or back to doing (HR returns it with a note). */
export type TaskDoc = {
  _id: string; title: string; description: string; employee: string; assignedBy: string; priority: TaskPriority; dueDate: string;
  status: TaskStatus; submitNote?: string; submitFiles?: FileRef[]; submittedAt?: string; reviewNote?: string; completedAt?: string; createdAt: string; updatedAt: string;
};
/** One end-of-day report per employee per date (_id = `${employee}|${date}`), optionally with one attachment. */
export type DailyReportDoc = { _id: string; employee: string; date: string; text: string; attachment?: FileRef; createdAt: string; updatedAt: string };
/** HR-only history entry on an employee: appraisal, warning, salary change, status change, note. `score` 1-5 for appraisals. */
export type EmployeeRecordDoc = { _id: string; employee: string; kind: RecordKind; date: string; text: string; score?: number; by: string; createdAt: string };
/** Company news shown to every employee in the app (home card + notifications). */
export type AnnouncementDoc = { _id: string; title: string; body: string; createdBy: string; createdAt: string };
/** Saved AI output so a page load never spends an API call. _id = `${kind}:${key}` (e.g. "perf:e1:2026-12", "payroll:2026-12"). */
/** One AI chat per user (history kept 30 days). Assistant messages are stored with employee codes, names are added only when shown. */
export type AiChatDoc = { _id: string; user: string; title: string; messages: { role: "user" | "assistant"; content: string; at: string }[]; createdAt: string; updatedAt: string };
export type AiReportDoc = { _id: string; kind: "perf" | "payroll"; text: string; provider: string; model: string; createdAt: string; createdBy: string };
export type PushTokenDoc = { _id: string; employee: string; platform: "ios" | "android"; updatedAt: string };
export type BranchDoc = { _id: string; name: string; commissionRate: number };
export type FileRef = { key: string; name: string; type: string; size: number }; // object in the S3/R2 bucket, see lib/storage.ts
export type EmployeeFileDoc = { id: string; kind: keyof typeof EMPLOYEE_DOC_KINDS; title: string; file: FileRef; uploadedAt: string; uploadedBy: string };
export type EmployeeDoc = {
  _id: string;
  code: string;
  prefix: string;
  firstName: string;
  lastName: string;
  nickname: string;
  position: string;
  branchId: string;
  startDate: string;
  salary: number;
  positionAllowance?: number; // retired: no longer used
  diligenceAllowance?: number; // fixed monthly diligence allowance (เบี้ยขยัน); a payroll adjustment can override it for one month
  phone: string;
  dayOff: number;
  active: boolean;
  // Sensitive. Never select these outside the HR profile page: use EMPLOYEE_SAFE in every other query.
  idCard?: string; // 13 digits
  bankName?: string;
  bankAccount?: string;
  passwordHash?: string; // employee-app login (username = code)
  mustChangePassword?: boolean;
  department?: string;
  scanId?: string; // User ID on the fingerprint/face scanners (digits)
  pdpaConsent?: { version: string; at: string }; // accepted in the employee app
  shiftStart?: string; // personal shift overrides the company default in settings
  shiftEnd?: string;
  emergencyName?: string;
  emergencyPhone?: string;
  emergencyRelation?: string;
  photo?: FileRef;
  documents?: EmployeeFileDoc[]; // HR-only files (contract, ID copy, ...); keep out of list queries via EMPLOYEE_SAFE
};

/** Projection that leaves out national ID, bank account and password hash. */
export const EMPLOYEE_SAFE = { emergencyName: 0, emergencyPhone: 0, emergencyRelation: 0, idCard: 0, bankAccount: 0, passwordHash: 0, documents: 0 } as const;
/** Written by the employee app. `employee` is the EmployeeDoc _id; timestamps are ISO strings. */
export type PunchDoc = { employee: string; date: string; checkIn: string; checkOut: string | null; inVia?: string; outVia?: string }; // inVia/outVia: scanner label (branch · device name) when scanned on a machine

export type LeaveDoc = {
  _id: string;
  employee: string; // EmployeeDoc _id
  type: LeaveType;
  startDate: string; // YYYY-MM-DD, inclusive
  endDate: string;
  days: number; // working days (weekly day off excluded)
  reason: string;
  status: LeaveStatus;
  createdAt: string; // ISO
  decidedBy?: string; // dashboard user id
  decidedAt?: string;
  decisionNote?: string;
  attachment?: { key: string; name: string; type: string; size: number }; // medical certificate etc. in the S3/R2 bucket (lib/storage.ts)
};

/** Advance pay, payslip re-issue and certificate requests share one collection; `kind` decides which fields apply. */
export type RequestDoc = {
  _id: string;
  employee: string;
  kind: RequestKind;
  status: LeaveStatus;
  createdAt: string; // ISO
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
  amount?: number; // advance
  note?: string; // advance
  month?: string; // slip, YYYY-MM
  certKind?: CertKind; // certificate
  purpose?: string; // certificate
  docBranchId?: string; // branch whose certificate template applied when requested
  fixDate?: string; // punch correction: day, and the corrected Bangkok times HH:mm (reason in `note`)
  fixIn?: string;
  fixOut?: string;
  proof?: FileRef; // advance: bank transfer slip attached by HR after approval
};

/** Manual per-employee, per-month inputs. _id = `${YYYY-MM}|${employeeId}`. */
export type PayrollAdjustmentDoc = {
  _id: string;
  month: string;
  employee: string;
  commission: number;
  otherEarnings: number;
  otherDeductions: number;
  bonus?: number;
  diligence?: number;
  tax?: number;
  absentDays?: number; // overrides the automatic count when set
  note: string;
  updatedBy: string;
  updatedAt: string;
};

export type PayslipSnapshot = { employee: string; code: string; name: string; branch: string; absentDays: number; slip: Payslip };
/** A closed month: frozen payslips, so later edits to salaries or requests don't rewrite history. _id = YYYY-MM. */
export type PayrollRunDoc = { _id: string; closedAt: string; closedBy: string; payslips: PayslipSnapshot[] };

const cache = globalThis as typeof globalThis & { hrDashboardMongo?: Promise<Db> };

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  const client = new MongoClient(uri, { appName: "hr-dashboard" });
  await client.connect();
  return client.db(process.env.MONGODB_DB ?? "tyrespacehr");
}

export function mongo() {
  cache.hrDashboardMongo ??= connect().catch((error) => {
    cache.hrDashboardMongo = undefined;
    throw error;
  });
  return cache.hrDashboardMongo;
}

export async function collections() {
  const db = await mongo();
  return {
    users: db.collection<UserDoc>("dashboardUsers"),
    branches: db.collection<BranchDoc>("branches"),
    holidays: db.collection<HolidayDoc>("holidays"),
    settings: db.collection<SettingDoc>("settings"),
    tasks: db.collection<TaskDoc>("tasks"),
    pushTokens: db.collection<PushTokenDoc>("pushTokens"),
    aiReports: db.collection<AiReportDoc>("aiReports"),
    aiChats: db.collection<AiChatDoc>("aiChats"),
    announcements: db.collection<AnnouncementDoc>("announcements"),
    employeeRecords: db.collection<EmployeeRecordDoc>("employeeRecords"),
    dailyReports: db.collection<DailyReportDoc>("dailyReports"),
    employees: db.collection<EmployeeDoc>("employees"),
    punches: db.collection<PunchDoc>("punches"),
    leaves: db.collection<LeaveDoc>("leaves"),
    requests: db.collection<RequestDoc>("requests"),
    adjustments: db.collection<PayrollAdjustmentDoc>("payrollAdjustments"),
    runs: db.collection<PayrollRunDoc>("payrollRuns"),
  };
}
