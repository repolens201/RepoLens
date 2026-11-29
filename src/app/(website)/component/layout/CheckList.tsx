import type { Check } from "@/lib/types";
import { Badge, Score } from "./UI";
import styles from "./workspace.module.css";
export default function CheckList({ checks }: { checks: Check[] }) {
  return (
    <div>
      {checks.map((c) => (
        <article key={c.id} className={styles.check}>
          <div className={styles.checkTitle}>
            <h3>{c.name}</h3>
            <Badge kind={c.status}>{c.status}</Badge>
            {c.score !== null && <Score value={c.score} />}
          </div>
          <p>{c.evidence}</p>
          <div className={styles.suggestion}>↗ {c.suggestion}</div>
        </article>
      ))}
    </div>
  );
}
