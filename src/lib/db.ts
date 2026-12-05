import "server-only";
import { MongoClient, type Db } from "mongodb";
import type { Payslip } from "./payroll";
import type { CertKind, LeaveStatus, LeaveType, RequestKind, Role } from "./config";

export type UserDoc = { _id: string; name: string; role: Role; passwordHash: string };
export type BranchDoc = { _id: string; name: string; commissionRate: number };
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
  positionAllowance: number;
  phone: string;
  dayOff: number;
  active: boolean;
  // Sensitive. Never select these outside the HR profile page: use EMPLOYEE_SAFE in every other query.
  idCard?: string; // 13 digits
  bankName?: string;
  bankAccount?: string;
  passwordHash?: string; // employee-app login (username = code)
  mustChangePassword?: boolean;
};

/** Projection that leaves out national ID, bank account and password hash. */
export const EMPLOYEE_SAFE = { idCard: 0, bankAccount: 0, passwordHash: 0 } as const;
/** Written by the employee app. `employee` is the EmployeeDoc _id; timestamps are ISO strings. */
export type PunchDoc = { employee: string; date: string; checkIn: string; checkOut: string | null };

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
};

/** Manual per-employee, per-month inputs. _id = `${YYYY-MM}|${employeeId}`. */
export type PayrollAdjustmentDoc = {
  _id: string;
  month: string;
  employee: string;
  commission: number;
  otherEarnings: number;
  otherDeductions: number;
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
    employees: db.collection<EmployeeDoc>("employees"),
    punches: db.collection<PunchDoc>("punches"),
    leaves: db.collection<LeaveDoc>("leaves"),
    requests: db.collection<RequestDoc>("requests"),
    adjustments: db.collection<PayrollAdjustmentDoc>("payrollAdjustments"),
    runs: db.collection<PayrollRunDoc>("payrollRuns"),
  };
}
