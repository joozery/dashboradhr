import { PAYROLL } from "./config";

const round2 = (n: number) => Math.round(n * 100) / 100;

export type PayslipInput = {
  salary: number;
  allowance: number;
  commission: number;
  otherEarnings: number;
  otherDeductions: number;
  advances: number;
  absentDays: number;
};

export type Payslip = ReturnType<typeof computePayslip>;

/** Pure calculation: net = salary + allowance + commission + other − SSO − advances − absence − other deductions. */
export function computePayslip(i: PayslipInput) {
  const ssoBase = Math.min(PAYROLL.ssoMaxBase, Math.max(PAYROLL.ssoMinBase, i.salary + i.allowance));
  const sso = Math.round(ssoBase * PAYROLL.ssoRate);
  const absentDeduction = PAYROLL.deductAbsentDays ? round2((i.salary / PAYROLL.daysPerMonth) * i.absentDays) : 0;

  const earnings = [
    { label: "เงินเดือน", amount: i.salary },
    { label: "ค่าตำแหน่ง", amount: i.allowance },
    { label: "ค่าคอมมิชชั่น", amount: i.commission },
    { label: "รายได้อื่นๆ", amount: i.otherEarnings },
  ];
  const deductions = [
    { label: "ประกันสังคม (5%)", amount: sso },
    { label: "หักเบิกเงินล่วงหน้า", amount: i.advances },
    { label: `หักขาดงาน (${i.absentDays} วัน)`, amount: absentDeduction },
    { label: "หักอื่นๆ", amount: i.otherDeductions },
  ];
  const totalEarnings = round2(earnings.reduce((s, x) => s + x.amount, 0));
  const totalDeductions = round2(deductions.reduce((s, x) => s + x.amount, 0));
  return { sso, absentDeduction, earnings, deductions, totalEarnings, totalDeductions, net: round2(totalEarnings - totalDeductions) };
}
