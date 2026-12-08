import { cx } from "@/lib/cx";
import s from "./Avatar.module.css";

export function Avatar({ name, size = "md", src }: { name: string; size?: "sm" | "md" | "lg" | "xl"; src?: string }) {
  const initial = name.replace(/^(นาย|นางสาว|นาง)/, "").trim().charAt(0).toUpperCase();
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt="" className={cx(s.avatar, s[size], s.photo)} />;
  return <span className={cx(s.avatar, s[size])} aria-hidden>{initial}</span>;
}
