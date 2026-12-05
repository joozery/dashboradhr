import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "./Button";
import { Card } from "./Card";
import { PageHeader } from "./PageHeader";
import s from "./FormPage.module.css";

/** Layout for pages that hold a single form: back link, title and the form in a card. */
export function FormPage({ title, description, backHref, backLabel, children }: { title: string; description?: string; backHref: string; backLabel: string; children: ReactNode }) {
  return (
    <>
      <ButtonLink href={backHref} variant="ghost" size="sm" className={s.back}><ArrowLeft size={16} />{backLabel}</ButtonLink>
      <PageHeader title={title} description={description} />
      <Card className={s.card}>{children}</Card>
    </>
  );
}
