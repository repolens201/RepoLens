import Link from "next/link";
import type { Audit, Project } from "@/lib/types";
import { Badge, Score, EmptyState } from "./UI";
import styles from "./workspace.module.css";
export default function AuditTable({
  audits,
  projects,
}: {
  audits: Audit[];
  projects: Project[];
}) {
  return audits.length ? (
    <div className={styles.tableWrap}>
      <table>
        <thead>
          <tr>
            <th>Repository / submitter</th>
            <th>Project</th>
            <th>Version</th>
            <th>Score</th>
            <th>Source</th>
            <th>Report</th>
          </tr>
        </thead>
        <tbody>
          {audits.map((a) => (
            <tr key={a.id}>
              <td>
                <b>{a.repo}</b>
                <small>{a.student}</small>
              </td>
              <td>
                {projects.find((p) => p.id === a.projectId)?.name || "Unknown"}
              </td>
              <td>v{a.version}</td>
              <td>
                <Score value={a.score} />
              </td>
              <td>
                <Badge kind={a.mode === "live" ? "pass" : "warning"}>
                  {a.mode}
                </Badge>
              </td>
              <td>
                <Link className={styles.textLink} href={"/reports/" + a.id}>
                  View report ↗
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState
      title="Your first evaluation starts here"
      description="Submit a public repository or load a clearly labeled offline demo from Overview."
      href="/submit"
      label="Submit repository"
    />
  );
}
