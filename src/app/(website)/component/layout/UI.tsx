import Link from "next/link";
import styles from "./workspace.module.css";
export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={styles.pageHeader}>
      <div>
        <div className={styles.eyebrow}>{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <div className={styles.panelHeading}>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children}
    </section>
  );
}
export function StatCard({
  label,
  value,
  note,
}: {
  label: string;
  value: string | number;
  note: string;
}) {
  return (
    <div className={styles.stat}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
export function Badge({
  children,
  kind = "neutral",
}: {
  children: React.ReactNode;
  kind?: string;
}) {
  return (
    <span
      className={`${styles.badge} ${kind === "pass" ? styles.success : kind === "warning" ? styles.warning : ""}`}
    >
      {children}
    </span>
  );
}
export function Score({ value }: { value: number }) {
  return (
    <span className={styles.score}>
      <b>{value}</b>
      <small>/100</small>
    </span>
  );
}
export function EmptyState({
  title,
  description,
  href,
  label,
}: {
  title: string;
  description: string;
  href?: string;
  label?: string;
}) {
  return (
    <div className={styles.empty}>
      <div>⌘</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {href && (
        <Link className={styles.button} href={href}>
          {label || "Get started"} →
        </Link>
      )}
    </div>
  );
}
export function Notice({ children }: { children: React.ReactNode }) {
  return <div className={styles.notice}>{children}</div>;
}
export function DownloadButton({
  name,
  value,
  label = "Export JSON",
}: {
  name: string;
  value: unknown;
  label?: string;
}) {
  return (
    <button
      className={styles.secondary}
      onClick={() => {
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(value, null, 2)], {
            type: "application/json",
          }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        a.click();
        URL.revokeObjectURL(url);
      }}
    >
      {label} ↓
    </button>
  );
}
