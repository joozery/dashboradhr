export const SHIFT_START = "08:30"; // check-ins after this count as late
export const TIME_ZONE = "Asia/Bangkok";
export const SESSION_TTL = 60 * 60 * 8;
export const SESSION_COOKIE = "hr_dashboard_session";
export const SIDEBAR_COOKIE = "sidebar"; // "collapsed" | "open"

export type Role = "hr" | "executive";
/** Roles allowed to change data (add/edit/approve/close). Executives have the same rights as HR. */
export const MANAGERS: Role[] = ["hr", "executive"];
export const canManage = (role: Role) => MANAGERS.includes(role);
export const ROLE_LABEL: Record<Role, string> = { hr: "ฝ่ายบุคคล (HR)", executive: "ผู้บริหาร" };

export const LEAVE_TYPES = { annual: "ลาพักร้อน", sick: "ลาป่วย", personal: "ลากิจ", other: "ลาอื่นๆ" } as const;
export type LeaveType = keyof typeof LEAVE_TYPES;
/** Annual (vacation) leave is retired: it is no longer offered or counted, but old leaves keep their label via LEAVE_TYPES. */
export const ACTIVE_LEAVE_TYPES = { sick: LEAVE_TYPES.sick, personal: LEAVE_TYPES.personal, other: LEAVE_TYPES.other } as const;
export const isLeaveType = (v: unknown): v is LeaveType => typeof v === "string" && v in LEAVE_TYPES;

export type LeaveStatus = "pending" | "approved" | "rejected";
export const LEAVE_STATUS_LABEL: Record<LeaveStatus, string> = { pending: "รออนุมัติ", approved: "อนุมัติแล้ว", rejected: "ไม่อนุมัติ" };

export const REQUEST_KINDS = { advance: "เบิกเงินล่วงหน้า", slip: "สลิปเงินเดือนย้อนหลัง", certificate: "หนังสือรับรอง", punch: "ขอแก้ไขเวลาลงเวลา" } as const;
export type RequestKind = keyof typeof REQUEST_KINDS;
export const isRequestKind = (v: unknown): v is RequestKind => typeof v === "string" && v in REQUEST_KINDS;
export const CERT_KINDS = { work: "หนังสือรับรองการทำงาน", salary: "หนังสือรับรองเงินเดือน" } as const;
export type CertKind = keyof typeof CERT_KINDS;

/** Same rules as the employee app's payroll.ts: SSO 5% of pay clamped to [1,650, 17,500]; unpaid absence = salary / 30 per day. */
export const PAYROLL = { ssoRate: 0.05, ssoMinBase: 1650, ssoMaxBase: 17500, deductAbsentDays: true, daysPerMonth: 30 } as const;

/** Banks offered in the employee form. `logo` is a (white) glyph in public/banks-logo-master/th and `color` the brand colour it sits on (from banks.json). Stored value is `name`. */
export const BANK_LIST: { name: string; logo?: string; color?: string }[] = [
  { name: "กสิกรไทย", logo: "kbank", color: "#138f2d" }, { name: "ไทยพาณิชย์", logo: "scb", color: "#4e2e7f" }, { name: "กรุงเทพ", logo: "bbl", color: "#1e4598" }, { name: "กรุงไทย", logo: "ktb", color: "#1ba5e1" },
  { name: "กรุงศรีอยุธยา", logo: "bay", color: "#fec43b" }, { name: "ทหารไทยธนชาต", logo: "ttb", color: "#1279be" }, { name: "ออมสิน", logo: "gsb", color: "#eb198d" }, { name: "ซีไอเอ็มบี ไทย", logo: "cimb", color: "#7e2f36" },
  { name: "ยูโอบี", logo: "uob", color: "#0b3979" }, { name: "เกียรตินาคินภัทร", logo: "kk", color: "#199cc5" }, { name: "ทิสโก้", logo: "tisco", color: "#12549f" }, { name: "ธ.ก.ส.", logo: "baac", color: "#4b9b1d" },
  { name: "อาคารสงเคราะห์", logo: "ghb", color: "#f57d23" }, { name: "อิสลามแห่งประเทศไทย", logo: "ibank", color: "#184615" }, { name: "ไทยเครดิต", logo: "tcrb", color: "#0a4ab3" },
  { name: "แลนด์ แอนด์ เฮ้าส์", logo: "lhb", color: "#6d6e71" }, { name: "ไอซีบีซี (ไทย)", logo: "icbc", color: "#c50f1c" }, { name: "สแตนดาร์ดชาร์เตอร์ด (ไทย)", logo: "sc", color: "#0f6ea1" }, { name: "อื่นๆ" },
];
export const BANKS = BANK_LIST.map((b) => b.name);
export const bankBrand = (name?: string) => {
  const bank = BANK_LIST.find((b) => b.name === name);
  return bank?.logo ? { src: `/banks-logo-master/th/${bank.logo}.svg`, color: bank.color ?? "#ffffff" } : undefined;
};

/** Kinds of HR documents attached to an employee. */
export const EMPLOYEE_DOC_KINDS = { contract: "สัญญาจ้าง", idcopy: "สำเนาบัตรประชาชน/ทะเบียนบ้าน", certificate: "วุฒิการศึกษา/ใบรับรอง", other: "อื่นๆ" } as const;

export const RECORD_KINDS = { appraisal: "ประเมินผลงาน", warning: "ใบเตือน", salary: "ปรับเงินเดือน", status: "สถานะ", note: "บันทึกทั่วไป" } as const;
export type RecordKind = keyof typeof RECORD_KINDS;
export const isRecordKind = (v: unknown): v is RecordKind => typeof v === "string" && v in RECORD_KINDS;

export const TASK_STATUS = { todo: "รอเริ่ม", doing: "กำลังทำ", submitted: "รอตรวจ", done: "เสร็จแล้ว" } as const;
export type TaskStatus = keyof typeof TASK_STATUS;
export const TASK_PRIORITY = { low: "ต่ำ", normal: "ปกติ", high: "สูง", urgent: "ด่วน" } as const;
export type TaskPriority = keyof typeof TASK_PRIORITY;
export const isTaskPriority = (v: unknown): v is TaskPriority => typeof v === "string" && v in TASK_PRIORITY;
