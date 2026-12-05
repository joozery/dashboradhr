import { bankBrand } from "@/lib/config";
import s from "./BankLogo.module.css";

/** Logo glyph on the bank's brand colour. Pass either a bank name or an explicit src + color. */
export function BankLogo({ name, src, color, size = 24 }: { name?: string; src?: string; color?: string; size?: number }) {
  const brand = src ? { src, color: color ?? "#ffffff" } : bankBrand(name);
  if (!brand) return null;
  return (
    <span className={s.tile} style={{ background: brand.color, width: size, height: size }} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={brand.src} alt="" width={size} height={size} />
    </span>
  );
}
