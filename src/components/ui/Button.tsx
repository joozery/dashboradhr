import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import s from "./Button.module.css";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Props = { variant?: Variant; size?: "sm" | "md" };

export function Button({ variant = "primary", size = "md", className, ...rest }: Props & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={cx(s.btn, s[variant], s[size], className)} {...rest} />;
}

/** `external` renders a plain <a> (use for file downloads / route handlers, which must not be client-navigated). */
export function ButtonLink({ variant = "secondary", size = "md", className, href, external, ...rest }: Props & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; external?: boolean }) {
  const cls = cx(s.btn, s[variant], s[size], className);
  return external ? <a href={href} className={cls} {...rest} /> : <Link href={href} className={cls} {...rest} />;
}
