import { cx } from "@/lib/cx";
import s from "./Avatar.module.css";

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initial = name.replace(/^(นาย|นางสาว|นาง)/, "").trim().charAt(0).toUpperCase();
  return <span className={cx(s.avatar, s[size])} aria-hidden>{initial}</span>;
}
