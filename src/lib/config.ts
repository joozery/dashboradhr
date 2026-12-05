export const SHIFT_START = "08:30"; // check-ins after this count as late
export const TIME_ZONE = "Asia/Bangkok";
export const SESSION_TTL = 60 * 60 * 8;
export const SESSION_COOKIE = "hr_dashboard_session";

export type Role = "hr" | "executive";
/** Roles allowed to change data (add/edit/approve/close). Executives have the same rights as HR. */
export const MANAGERS: Role[] = ["hr", "executive"];
export const canManage = (role: Role) => MANAGERS.includes(role);
export const ROLE_LABEL: Record<Role, string> = { hr: "ฝ่ายบุคคล (HR)", executive: "ผู้บริหาร" };

export const LEAVE_TYPES = { annual: "ลาพักร้อน", sick: "ลาป่วย", personal: "ลากิจ", other: "ลาอื่นๆ" } as const;
export type LeaveType = keyof typeof LEAVE_TYPES;
export const isLeaveType = (v: unknown): v is LeaveType => typeof v === "string" && v in LEAVE_TYPES;

export type LeaveStatus = "pending" | "approved" | "rejected";
export const LEAVE_STATUS_LABEL: Record<LeaveStatus, string> = { pending: "รออนุมัติ", approved: "อนุมัติแล้ว", rejected: "ไม่อนุมัติ" };

export const REQUEST_KINDS = { advance: "เบิกเงินล่วงหน้า", slip: "สลิปเงินเดือนย้อนหลัง", certificate: "หนังสือรับรอง" } as const;
export type RequestKind = keyof typeof REQUEST_KINDS;
export const isRequestKind = (v: unknown): v is RequestKind => typeof v === "string" && v in REQUEST_KINDS;
export const CERT_KINDS = { work: "หนังสือรับรองการทำงาน", salary: "หนังสือรับรองเงินเดือน" } as const;
export type CertKind = keyof typeof CERT_KINDS;

/** Same rules as the employee app's payroll.ts: SSO 5% of pay clamped to [1,650, 17,500]; unpaid absence = salary / 30 per day. */
export const PAYROLL = { ssoRate: 0.05, ssoMinBase: 1650, ssoMaxBase: 17500, deductAbsentDays: true, daysPerMonth: 30 } as const;

export const BANKS = ["กสิกรไทย", "ไทยพาณิชย์", "กรุงเทพ", "กรุงไทย", "กรุงศรีอยุธยา", "ทหารไทยธนชาต", "ออมสิน", "ซีไอเอ็มบี ไทย", "ยูโอบี", "อื่นๆ"] as const;
