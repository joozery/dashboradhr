import { BankLogo } from "./BankLogo";
import s from "./BankLabel.module.css";

/** Bank logo + name (+ account number). */
export function BankLabel({ name, account }: { name?: string; account?: string }) {
  return (
    <span className={s.label}>
      <BankLogo name={name} />
      <span>{[name, account].filter(Boolean).join(" ")}</span>
    </span>
  );
}
