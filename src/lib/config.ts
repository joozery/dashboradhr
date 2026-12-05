export const SHIFT_START = "08:30"; // check-ins after this count as late
export const TIME_ZONE = "Asia/Bangkok";
export const SESSION_TTL = 60 * 60 * 8;
export const SESSION_COOKIE = "hr_dashboard_session";

export type Role = "hr" | "executive";
export const ROLE_LABEL: Record<Role, string> = { hr: "ฝ่ายบุคคล (HR)", executive: "ผู้บริหาร" };
