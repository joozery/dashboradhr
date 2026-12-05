export const SHIFT_START = "08:30"; // check-ins after this count as late
export const TIME_ZONE = "Asia/Bangkok";
export const SESSION_TTL = 60 * 60 * 8;
export const SESSION_COOKIE = "hr_dashboard_session";

export type Role = "hr" | "executive";
export const ROLE_LABEL: Record<Role, string> = { hr: "ฝ่ายบุคคล (HR)", executive: "ผู้บริหาร" };

export const LEAVE_TYPES = { annual: "ลาพักร้อน", sick: "ลาป่วย", personal: "ลากิจ", other: "ลาอื่นๆ" } as const;
export type LeaveType = keyof typeof LEAVE_TYPES;
export const isLeaveType = (v: unknown): v is LeaveType => typeof v === "string" && v in LEAVE_TYPES;

export type LeaveStatus = "pending" | "approved" | "rejected";
export const LEAVE_STATUS_LABEL: Record<LeaveStatus, string> = { pending: "รออนุมัติ", approved: "อนุมัติแล้ว", rejected: "ไม่อนุมัติ" };
