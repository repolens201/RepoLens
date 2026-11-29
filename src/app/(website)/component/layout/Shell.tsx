"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./workspace.module.css";
const groups = [
  {
    name: "WORKSPACE",
    links: [
      ["/dashboard", "◈", "Overview"],
      ["/projects", "▦", "Projects"],
      ["/projects/new", "＋", "Create project"],
      ["/criteria", "☷", "Evaluation criteria"],
    ],
  },
  {
    name: "EVALUATION",
    links: [
      ["/submit", "↗", "Submit repository"],
      ["/preflight", "✓", "Pre-submission check"],
      ["/repositories", "⌘", "Repositories"],
      ["/analysis", "◎", "Analysis explorer"],
    ],
  },
  {
    name: "INSIGHTS",
    links: [
      ["/reports", "▤", "Reports"],
      ["/compare", "⇄", "Compare results"],
      ["/history", "◷", "Submission history"],
      ["/suggestions", "✧", "Recommendations"],
    ],
  },
  {
    name: "RESOURCES",
    links: [
      ["/news-basics", "▤", "News headlines"],
      ["/news-infinite", "↓", "Infinite news"],
      ["/settings", "⚙", "Settings"],
      ["/documentation", "▧", "Documentation"],
      ["/about", "ⓘ", "About & team"],
    ],
  },
];
export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className={styles.app}>
      <aside className={styles.sidebar}>
        <Link href="/dashboard" className={styles.brand}>
          <span className={styles.brandIcon}>⌘</span> RepoLens
          <span className={styles.beta}>LAB</span>
        </Link>
        <div className={styles.workspaceTag}>
          GITHUB INTELLIGENCE <span>v1.0</span>
        </div>
        {groups.map((g) => (
          <div className={styles.navGroup} key={g.name}>
            <small>{g.name}</small>
            {g.links.map(([href, icon, label]) => (
              <Link
                key={href}
                href={href}
                className={path === href ? styles.active : ""}
              >
                <span>{icon}</span>
                {label}
              </Link>
            ))}
          </div>
        ))}
        <div className={styles.sideNote}>
          <b>Built for better submissions.</b>
          <p>Understand your code. Improve with evidence.</p>
        </div>
      </aside>
      <div className={styles.main}>
        <header className={styles.topbar}>
          <span>
            Workspace <span className={styles.slash}>/</span>{" "}
            <b>
              {groups.flatMap((g) => g.links).find((x) => x[0] === path)?.[2] ||
                "Audit report"}
            </b>
          </span>
          <div>
            <span className={styles.dot} />
            Academic workspace <span className={styles.avatar}>A</span>
          </div>
        </header>
        <main className={styles.content}>{children}</main>
        <div className={styles.footer}>
          RepoLens / GitHub Project Intelligence Platform{" "}
          <span>Evidence before assumptions.</span>
        </div>
      </div>
    </div>
  );
}
