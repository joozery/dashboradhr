import { PAYROLL } from "./config";

const round2 = (n: number) => Math.round(n * 100) / 100;

export type PayslipInput = {
  salary: number;
  allowance: number;
  commission: number;
  otherEarnings: number;
  bonus?: number;
  diligence?: number; // diligence allowance (เบี้ยขยัน)
  tax?: number; // withholding tax entered by HR
  otherDeductions: number;
  advances: number;
  absentDays: number;
  otHours?: number; // approved overtime hours in the month
  otMultiplier?: number;
};

export type Payslip = ReturnType<typeof computePayslip>;

/** Pure calculation: net = salary + allowance + commission + other − SSO − advances − absence − other deductions. */
export function computePayslip(i: PayslipInput) {
  const ssoBase = Math.min(PAYROLL.ssoMaxBase, Math.max(PAYROLL.ssoMinBase, i.salary + i.allowance));
  const sso = Math.round(ssoBase * PAYROLL.ssoRate);
  const absentDeduction = PAYROLL.deductAbsentDays ? round2((i.salary / PAYROLL.daysPerMonth) * i.absentDays) : 0;

  // Hourly rate = salary / 30 days / 8 hours; overtime is paid at that rate times the multiplier.
  const otHours = i.otHours ?? 0;
  const otPay = round2((i.salary / PAYROLL.daysPerMonth / PAYROLL.hoursPerDay) * otHours * (i.otMultiplier ?? 1.5));
  const earnings = [
    { label: "เงินเดือน", amount: i.salary },
    { label: "ค่าตำแหน่ง", amount: i.allowance },
    { label: "ค่าคอมมิชชั่น", amount: i.commission },
    ...(otPay > 0 ? [{ label: `ค่าล่วงเวลา OT (${otHours} ชม.)`, amount: otPay }] : []),
    ...((i.diligence ?? 0) > 0 ? [{ label: "เบี้ยขยัน", amount: i.diligence ?? 0 }] : []),
    ...((i.bonus ?? 0) > 0 ? [{ label: "โบนัส", amount: i.bonus ?? 0 }] : []),
    { label: "รายได้อื่นๆ", amount: i.otherEarnings },
  ];
  const deductions = [
    { label: "ประกันสังคม (5%)", amount: sso },
    ...((i.tax ?? 0) > 0 ? [{ label: "ภาษีหัก ณ ที่จ่าย", amount: i.tax ?? 0 }] : []),
    { label: "หักเบิกเงินล่วงหน้า", amount: i.advances },
    { label: `หักขาดงาน (${i.absentDays} วัน)`, amount: absentDeduction },
    { label: "หักอื่นๆ", amount: i.otherDeductions },
  ];
  const totalEarnings = round2(earnings.reduce((s, x) => s + x.amount, 0));
  const totalDeductions = round2(deductions.reduce((s, x) => s + x.amount, 0));
  return { sso, absentDeduction, otPay, earnings, deductions, totalEarnings, totalDeductions, net: round2(totalEarnings - totalDeductions) };
}
