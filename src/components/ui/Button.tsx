import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import s from "./Button.module.css";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Props = { variant?: Variant; size?: "sm" | "md" };

export function Button({ variant = "primary", size = "md", className, ...rest }: Props & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={cx(s.btn, s[variant], s[size], className)} {...rest} />;
}

export function ButtonLink({ variant = "secondary", size = "md", className, href, ...rest }: Props & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <Link href={href} className={cx(s.btn, s[variant], s[size], className)} {...rest} />;
}
