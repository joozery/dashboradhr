import s from "./EmptyState.module.css";

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className={s.empty}>
      <p className={s.title}>{title}</p>
      {description && <p>{description}</p>}
    </div>
  );
}
