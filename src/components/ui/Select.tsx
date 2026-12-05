"use client";

import * as RS from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { Children, isValidElement, useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { BankLogo } from "./BankLogo";
import s from "./Select.module.css";

type OptionProps = { value?: string | number; disabled?: boolean; children?: ReactNode; "data-logo"?: string; "data-color"?: string };
type Option = { value: string; label: string; disabled: boolean; logo?: string; color?: string };

// Radix items can't have an empty value, so "" travels as a sentinel and is mapped back for the form.
const EMPTY = "__empty__";
const enc = (v: string) => (v === "" ? EMPTY : v);

type Props = {
  name?: string;
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  children: ReactNode;
};

/**
 * Styled dropdown that is a drop-in for <select>: pass <option value="…">label</option> children
 * (add data-logo="/path.svg" to show an image). The chosen value is submitted through a hidden
 * input, so native forms, FormData and form.reset() keep working.
 */
export function Select({ name, value, defaultValue, onChange, disabled, required, placeholder = "เลือก", className, style, children, "aria-label": ariaLabel }: Props) {
  const options: Option[] = Children.toArray(children)
    .filter((c): c is ReactElement<OptionProps> => isValidElement(c) && c.type === "option")
    .map((c) => {
      const label = Children.toArray(c.props.children).join("");
      return { value: String(c.props.value ?? label), label, disabled: Boolean(c.props.disabled), logo: c.props["data-logo"], color: c.props["data-color"] };
    });

  const initial = defaultValue !== undefined ? String(defaultValue) : (options.find((o) => !o.disabled)?.value ?? "");
  const [inner, setInner] = useState(initial);
  const current = value !== undefined ? String(value) : inner;
  const selected = options.find((o) => o.value === current);

  const hidden = useRef<HTMLInputElement>(null);
  const [container, setContainer] = useState<HTMLElement | undefined>();

  // form.reset() (used after a successful save) puts the dropdown back to its initial value.
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form) return;
    const onReset = () => setInner(initial);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [initial]);

  const change = (next: string) => {
    const v = next === EMPTY ? "" : next;
    setInner(v);
    onChange?.({ target: { value: v, name } } as unknown as ChangeEvent<HTMLSelectElement>);
  };

  return (
    <span className={s.wrap}>
    <RS.Root
      value={selected ? enc(selected.value) : ""}
      onValueChange={change}
      disabled={disabled}
      onOpenChange={(open) => { if (open) setContainer(hidden.current?.closest("dialog") ?? undefined); }}
    >
      <RS.Trigger className={cx(s.trigger, className)} style={style} aria-label={ariaLabel}>
        <span className={s.value}>
          {selected ? <Label option={selected} /> : <span className={s.placeholder}>{placeholder}</span>}
        </span>
        <RS.Icon asChild><ChevronDown size={16} className={s.chevron} /></RS.Icon>
      </RS.Trigger>
      {/* A required dropdown needs a real (invisible) input so the browser can block an empty submit. */}
      {required
        ? <input ref={hidden} name={name} value={current} onChange={() => {}} required tabIndex={-1} aria-hidden className={s.proxy} />
        : <input ref={hidden} type="hidden" name={name} value={current} readOnly />}
      <RS.Portal container={container}>
        <RS.Content className={s.content} position="popper" sideOffset={4} collisionPadding={12}>
          <RS.Viewport className={s.viewport}>
            {options.map((o) => (
              <RS.Item key={o.value} value={enc(o.value)} disabled={o.disabled} className={s.item}>
                <RS.ItemText><Label option={o} /></RS.ItemText>
                <RS.ItemIndicator className={s.check}><Check size={16} /></RS.ItemIndicator>
              </RS.Item>
            ))}
          </RS.Viewport>
        </RS.Content>
      </RS.Portal>
    </RS.Root>
    </span>
  );
}

function Label({ option }: { option: Option }) {
  return (
    <span className={s.label}>
      {option.logo && <BankLogo src={option.logo} color={option.color} size={24} />}
      <span>{option.label}</span>
    </span>
  );
}
