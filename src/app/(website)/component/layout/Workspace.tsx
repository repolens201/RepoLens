"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Audit, Database, Criterion, Check } from "@/lib/types";
import {
  PageHeader,
  Panel,
  StatCard,
  Badge,
  Score,
  EmptyState,
  Notice,
  DownloadButton,
} from "./UI";
import AuditTable from "./AuditTable";
import CheckList from "./CheckList";
import styles from "./workspace.module.css";
type State = Database & { storage: string };
type Preview = {
  repo: string;
  score: number;
  checks: Check[];
  metadata: Audit["metadata"];
};
const descriptions: Record<string, [string, string]> = {
  dashboard: [
    "Workspace overview",
    "A clear view of every project, submission and evaluation.",
  ],
  projects: [
    "Your projects",
    "Create a shared rubric and give every repository a consistent review.",
  ],
  "projects/new": [
    "Create a project",
    "Define the assignment. Your evaluation rubric comes next.",
  ],
  criteria: [
    "Evaluation criteria",
    "Choose the checks that matter and set their relative importance.",
  ],
  submit: [
    "Submit a repository",
    "Turn a public GitHub repository into an evidence-backed evaluation.",
  ],
  preflight: [
    "Check before you submit",
    "Find improvements first. Preflight checks are not saved as submissions.",
  ],
  repositories: [
    "Repository library",
    "Explore every submitted repository and its latest evaluation.",
  ],
  analysis: [
    "Analysis explorer",
    "Look behind the score at the evidence gathered from your repository.",
  ],
  reports: [
    "Evaluation reports",
    "Review structured findings and export your evaluation results.",
  ],
  compare: [
    "Compare results",
    "Inspect two submissions side by side, including different versions.",
  ],
  history: [
    "Submission history",
    "Follow changes across every evaluation and resubmission.",
  ],
  suggestions: [
    "Recommendations",
    "Practical next steps derived from your repository findings.",
  ],
  settings: [
    "Workspace settings",
    "Manage workspace identity and inspect configured integrations.",
  ],
  documentation: [
    "Documentation",
    "Setup, workflow, scoring and the boundaries of this release.",
  ],
  about: [
    "Built for thoughtful code review",
    "A university project that helps turn repository evidence into useful feedback.",
  ],
};
export default function Workspace({
  view,
  reportId,
}: {
  view: string;
  reportId?: string;
}) {
  const [db, setDB] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [auditId, setAuditId] = useState("");
  const [secondId, setSecondId] = useState("");
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  async function refresh() {
    const r = await fetch("/api/workspace", { cache: "no-store" });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error);
    setDB(data);
    setProjectId((p) => p || data.projects[0]?.id || "");
    setAuditId((p) => p || data.audits[0]?.id || "");
    setSecondId((p) => p || data.audits[1]?.id || "");
  }
  useEffect(() => {
    let active = true;
    fetch("/api/workspace", { cache: "no-store" })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        if (active) {
          setDB(data);
          setProjectId(data.projects[0]?.id || "");
          setAuditId(data.audits[0]?.id || "");
          setSecondId(data.audits[1]?.id || "");
          setCriteria(data.projects[0]?.criteria || []);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);

  async function act(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await r.json();
      if (!r.ok) throw new Error(result.error);
      await refresh();
      return result;
    } catch (e) {
      setError((e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  const heading = descriptions[view] || [
    "Audit report",
    "An evidence-backed snapshot of one repository submission.",
  ];
  if (!db)
    return (
      <div className={styles.loading}>
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button onClick={() => refresh().catch((e) => setError(e.message))}>
              Retry connection
            </button>
          </>
        ) : (
          "Loading your workspace…"
        )}
      </div>
    );
  const projects = db.projects;
  const audits = db.audits;
  const selected = audits.find((a) => a.id === (reportId || auditId));
  const second = audits.find((a) => a.id === secondId);
  const project = projects.find((p) => p.id === projectId);
  const average = audits.length
    ? Math.round(audits.reduce((n, a) => n + a.score, 0) / audits.length)
    : 0;
  const filtered = audits.filter((a) =>
    (a.repo + " " + a.student).toLowerCase().includes(query.toLowerCase()),
  );
  const projectSelect = (
    <label>
      Project
      <select
        aria-label="Project"
        value={projectId}
        onChange={(e) => {
          setProjectId(e.target.value);
          setCriteria(
            projects
              .find((p) => p.id === e.target.value)
              ?.criteria.map((c) => ({ ...c })) || [],
          );
          setPreview(null);
        }}
      >
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );
  const auditSelect = (
    <div className={styles.toolbar}>
      <label htmlFor="audit-choice">Evaluation</label>
      <select
        id="audit-choice"
        value={auditId}
        onChange={(e) => setAuditId(e.target.value)}
      >
        {audits.map((a) => (
          <option key={a.id} value={a.id}>
            {a.repo} · {a.student} · v{a.version} ({a.mode})
          </option>
        ))}
      </select>
    </div>
  );
  const exportCSV = () => {
    const rows = [
      [
        "Repository",
        "Submitter",
        "Project",
        "Version",
        "Score",
        "Source",
        "Date",
      ],
      ...filtered.map((a) => [
        a.repo,
        a.student,
        projects.find((p) => p.id === a.projectId)?.name || "",
        String(a.version),
        String(a.score),
        a.mode,
        a.createdAt,
      ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^[=+@-]/, "'" + "$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "repolens-reports.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <PageHeader
        eyebrow="REPOSITORY INTELLIGENCE"
        title={heading[0]}
        description={heading[1]}
        action={
          view === "dashboard" || view === "projects" ? (
            <Link
              className={styles.button}
              href={view === "projects" ? "/projects/new" : "/submit"}
            >
              {view === "projects" ? "+ Create project" : "↗ Submit repository"}
            </Link>
          ) : undefined
        }
      />
      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className={styles.message} role="status">
          {message}
        </div>
      )}
      {view === "dashboard" && (
        <>
          <div className={styles.stats}>
            <StatCard
              label="Active projects"
              value={projects.length}
              note="Shared evaluation workspaces"
            />
            <StatCard
              label="Repository evaluations"
              value={audits.length}
              note={`${audits.filter((a) => a.mode === "live").length} live · ${audits.filter((a) => a.mode === "demo").length} demo`}
            />
            <StatCard
              label="Average rubric score"
              value={audits.length ? average + "%" : "—"}
              note="Across saved evaluations"
            />
            <StatCard
              label="Improvement opportunities"
              value={audits.reduce(
                (n, a) =>
                  n + a.checks.filter((c) => c.status === "warning").length,
                0,
              )}
              note="Heuristic checks needing attention"
            />
          </div>
          <div className={styles.banner}>
            <div>
              <small>FROM CODE TO CLARITY</small>
              <h2>Make your next submission stronger.</h2>
              <p>
                Check the README, project structure and setup before submitting.
                Every score comes with evidence and a practical next step.
              </p>
            </div>
            <Link className={styles.button} href="/preflight">
              Run a preflight check →
            </Link>
          </div>
          <div className={styles.grid}>
            <Panel
              title="Recent evaluations"
              description="Your most recent repository snapshots"
            >
              <AuditTable audits={audits.slice(0, 5)} projects={projects} />
            </Panel>
            <div>
              <Panel title="Your evaluation workflow">
                {[
                  [
                    "Create a project",
                    "Set the assignment and submission rules.",
                  ],
                  [
                    "Define the rubric",
                    "Choose criteria and distribute weights.",
                  ],
                  [
                    "Review the evidence",
                    "Analyze, improve and compare versions.",
                  ],
                ].map(([t, d], i) => (
                  <div className={styles.step} key={t}>
                    <span>{i + 1}</span>
                    <div>
                      <h3>{t}</h3>
                      <p>{d}</p>
                    </div>
                  </div>
                ))}
              </Panel>
              <Panel title="Try it without GitHub">
                <div className={styles.pad}>
                  <p>
                    Load an offline sample to explore reports and comparison.
                    Demo results are always labeled.
                  </p>
                  <br />
                  <button
                    disabled={busy}
                    onClick={async () => {
                      const a = await act({ action: "demo", projectId });
                      if (a) {
                        setAuditId(a.id);
                        setMessage(
                          "Offline sample saved. Open Reports to explore.",
                        );
                      }
                    }}
                  >
                    {busy ? "Preparing…" : "Load sample evaluation →"}
                  </button>
                </div>
              </Panel>
            </div>
          </div>
        </>
      )}
      {view === "projects" && (
        <div className={styles.twoCol}>
          {projects.map((p) => (
            <Panel
              key={p.id}
              title={p.name}
              description={
                "Created " + new Date(p.createdAt).toLocaleDateString()
              }
            >
              <div className={styles.projectCard}>
                <Badge kind="pass">
                  {p.deadline
                    ? "Deadline " + p.deadline
                    : "Open for submissions"}
                </Badge>
                <p>{p.description || "No description provided."}</p>
                <div className={styles.meta}>
                  <span>
                    {p.criteria.filter((c) => c.enabled).length} active checks
                  </span>
                  <span>
                    {audits.filter((a) => a.projectId === p.id).length}{" "}
                    evaluations
                  </span>
                  <span>Resubmit: {p.allowResubmit ? "yes" : "no"}</span>
                </div>
                <div className={styles.actions}>
                  <Link className={styles.button} href="/submit">
                    Submit repository
                  </Link>
                  <Link className={styles.textLink} href="/criteria">
                    Manage rubric →
                  </Link>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}
      {view === "projects/new" && (
        <div className={styles.grid}>
          <Panel title="Project details">
            <form
              className={`${styles.form} ${styles.pad}`}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const result = await act({
                  action: "project",
                  name: f.get("name"),
                  description: f.get("description"),
                  deadline: f.get("deadline"),
                  allowResubmit: f.get("allowResubmit") === "on",
                });
                if (result) {
                  setProjectId(result.id);
                  setCriteria(result.criteria);
                  setMessage(
                    "Project created. Set its evaluation criteria next.",
                  );
                }
              }}
            >
              <label>
                Project name
                <input
                  name="name"
                  required
                  minLength={3}
                  maxLength={120}
                  placeholder="e.g. Advanced Web Development — Assignment 1"
                />
              </label>
              <label>
                Assignment description
                <textarea
                  name="description"
                  maxLength={2000}
                  placeholder="What should students build?"
                />
              </label>
              <label>
                Submission deadline (Pakistan time, optional)
                <input name="deadline" type="date" />
              </label>
              <label className={styles.checkbox}>
                <input name="allowResubmit" type="checkbox" defaultChecked />{" "}
                Allow resubmissions after improvements
              </label>
              <div className={styles.actions}>
                <button disabled={busy}>
                  {busy ? "Creating…" : "Create project →"}
                </button>
                <Link href="/criteria" className={styles.textLink}>
                  Configure criteria
                </Link>
              </div>
            </form>
          </Panel>
          <Panel title="A consistent starting point">
            <div className={styles.prose}>
              <p>
                New projects begin with seven weighted criteria. You can disable
                irrelevant checks and adjust weights.
              </p>
              <h3>No accounts required</h3>
              <p>
                This classroom version uses a shared workspace. The admin and
                student flows are available from the same navigation.
              </p>
            </div>
          </Panel>
        </div>
      )}
      {view === "criteria" && (
        <>
          <Notice>
            Weights are relative. Unavailable checks are excluded from the
            weighted average. Changes apply to future evaluations; saved reports
            retain their original score.
          </Notice>
          <Panel title="Project rubric">
            <div className={`${styles.form} ${styles.pad}`}>
              {projectSelect}
            </div>
            <div className={styles.tableWrap}>
              <table>
                <thead>
                  <tr>
                    <th>Enabled</th>
                    <th>Criterion</th>
                    <th>Weight</th>
                    <th>Share</th>
                  </tr>
                </thead>
                <tbody>
                  {criteria.map((c, i) => (
                    <tr key={c.id}>
                      <td>
                        <input
                          aria-label={"Enable " + c.name}
                          type="checkbox"
                          checked={c.enabled}
                          onChange={(e) =>
                            setCriteria((cs) =>
                              cs.map((x, j) =>
                                j === i
                                  ? { ...x, enabled: e.target.checked }
                                  : x,
                              ),
                            )
                          }
                        />
                      </td>
                      <td>
                        <b>{c.name}</b>
                      </td>
                      <td>
                        <input
                          aria-label={c.name + " weight"}
                          type="number"
                          min={0}
                          max={100}
                          value={c.weight}
                          onChange={(e) =>
                            setCriteria((cs) =>
                              cs.map((x, j) =>
                                j === i
                                  ? { ...x, weight: Number(e.target.value) }
                                  : x,
                              ),
                            )
                          }
                        />
                      </td>
                      <td>
                        {c.enabled
                          ? Math.round(
                              (c.weight /
                                (criteria
                                  .filter((x) => x.enabled)
                                  .reduce((n, x) => n + x.weight, 0) || 1)) *
                                100,
                            )
                          : 0}
                        %
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className={styles.pad}>
              <button
                disabled={busy}
                onClick={async () => {
                  if (await act({ action: "criteria", projectId, criteria }))
                    setMessage("Rubric saved for future evaluations.");
                }}
              >
                {busy ? "Saving…" : "Save evaluation criteria"}
              </button>
            </div>
          </Panel>
        </>
      )}
      {(view === "submit" || view === "preflight") && (
        <>
          <div className={styles.grid}>
            <Panel
              title={
                view === "preflight"
                  ? "A quick check before the deadline"
                  : "Repository submission"
              }
            >
              <form
                className={`${styles.form} ${styles.pad}`}
                onChange={() => setPreview(null)}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const result = await act({
                    action: view === "submit" ? "submit" : "preflight",
                    projectId,
                    repo: f.get("repo"),
                    student: f.get("student"),
                  });
                  if (result) {
                    if (view === "preflight") setPreview(result);
                    else {
                      setAuditId(result.id);
                      setMessage(
                        "Repository evaluated and saved. Open the report below.",
                      );
                    }
                  }
                }}
              >
                {projectSelect}
                {view === "submit" && (
                  <label>
                    Name / roll number
                    <input
                      name="student"
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="e.g. 24014119-006"
                    />
                  </label>
                )}
                <label>
                  Public GitHub repository URL
                  <input
                    name="repo"
                    type="url"
                    required
                    placeholder="https://github.com/owner/repository"
                    pattern="https://github\.com/.*"
                  />
                </label>
                <Notice>
                  {project?.allowResubmit
                    ? "You can improve your repository and submit again using the same name and URL."
                    : "This project does not allow resubmissions."}{" "}
                  {project?.deadline &&
                    "Deadline: " + project.deadline + " (PKT)."}
                </Notice>
                <button disabled={busy}>
                  {busy
                    ? "Fetching repository and checking evidence…"
                    : view === "submit"
                      ? "Analyze & submit repository →"
                      : "Run preflight check →"}
                </button>
              </form>
              {message && selected && view === "submit" && (
                <div className={styles.pad}>
                  <Link
                    className={styles.button}
                    href={"/reports/" + selected.id}
                  >
                    Open saved report ↗
                  </Link>
                </div>
              )}
            </Panel>
            <Panel title="What this checks">
              <div className={styles.prose}>
                <p>
                  Reads the public repository tree and up to three small files:
                  README, package.json and tsconfig.json. Uses a pinned commit
                  for a consistent snapshot.
                </p>
                <h3>Transparent evaluation</h3>
                <p>
                  Checks are deterministic heuristics. Repository code is never
                  executed. No compiler, tests, vulnerability scanner or AI
                  model is run.
                </p>
                <h3>Private repository?</h3>
                <p>
                  This release accepts public repositories. API rate limits may
                  require a server-side GitHub token.
                </p>
              </div>
            </Panel>
          </div>
          {preview && (
            <Panel
              title={"Preflight: " + preview.repo}
              description={
                "Weighted score " + preview.score + "/100 · not saved"
              }
            >
              <CheckList checks={preview.checks} />
            </Panel>
          )}
        </>
      )}
      {(view === "repositories" ||
        view === "reports" ||
        view === "history") && (
        <>
          <div className={styles.toolbar}>
            <input
              aria-label="Search evaluations"
              placeholder="Search repository or submitter…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {view === "reports" && (
              <button className={styles.secondary} onClick={exportCSV}>
                Export CSV ↓
              </button>
            )}
            <DownloadButton name="repolens-evaluations.json" value={filtered} />
          </div>
          <Panel
            title={
              view === "history"
                ? "All submission versions"
                : view === "reports"
                  ? "Saved reports"
                  : "Submitted repositories"
            }
            description={`${filtered.length} evaluations · live and demo sources are labeled`}
          >
            <AuditTable audits={filtered} projects={projects} />
          </Panel>
          {view === "history" && (
            <Notice>
              Version numbers are tracked by project + submitter + repository.
              Use the same name or roll number when resubmitting.
            </Notice>
          )}
        </>
      )}
      {(view === "analysis" || view === "report" || view === "suggestions") && (
        <>
          {!reportId && auditSelect}
          {!selected ? (
            <EmptyState
              title={reportId ? "Report not found" : "No evaluation selected"}
              description="Submit a repository or load the offline sample from Overview."
              href="/dashboard"
              label="Go to overview"
            />
          ) : (
            <>
              <div className={styles.stats}>
                <StatCard
                  label="Weighted score"
                  value={selected.score + "/100"}
                  note={
                    selected.mode === "demo"
                      ? "Offline sample"
                      : "Repository snapshot"
                  }
                />
                <StatCard
                  label="Files discovered"
                  value={selected.metadata.files}
                  note={
                    selected.metadata.truncated
                      ? "Incomplete GitHub tree"
                      : "Paths in repository tree"
                  }
                />
                <StatCard
                  label="Files read"
                  value={selected.metadata.sampled}
                  note="README and configuration sample"
                />
                <StatCard
                  label="Submission version"
                  value={"v" + selected.version}
                  note={new Date(selected.createdAt).toLocaleString()}
                />
              </div>
              <Panel
                title={selected.repo}
                description={`${selected.student} · ${selected.metadata.language} · ${selected.metadata.branch} · commit ${selected.metadata.commit.slice(0, 12)}`}
              >
                <div className={styles.pad}>
                  <Badge kind={selected.mode === "demo" ? "warning" : "pass"}>
                    {selected.mode === "demo"
                      ? "OFFLINE DEMO"
                      : "LIVE GITHUB SNAPSHOT"}
                  </Badge>
                  <p>{selected.metadata.description}</p>
                  <br />
                  <div className={styles.actions}>
                    <DownloadButton
                      name={"audit-" + selected.id + ".json"}
                      value={selected}
                    />
                    <button
                      className={styles.secondary}
                      onClick={() => window.print()}
                    >
                      Print / Save PDF
                    </button>
                    <Link href="/submit" className={styles.textLink}>
                      Improve & resubmit →
                    </Link>
                  </div>
                </div>
              </Panel>
              <Notice>
                Scores measure repository signals, not correctness. Tests,
                TypeScript compilation, code duplication, architecture and
                vulnerability analysis require external tooling and are not
                claimed as completed.
              </Notice>
              <Panel
                title={
                  view === "suggestions"
                    ? "Prioritized improvement plan"
                    : "Evaluation evidence"
                }
              >
                <CheckList
                  checks={
                    view === "suggestions"
                      ? [...selected.checks]
                          .filter((c) => c.status !== "pass")
                          .sort((a, b) => (a.score ?? -1) - (b.score ?? -1))
                      : selected.checks
                  }
                />
                {view === "suggestions" &&
                  selected.checks.every((c) => c.status === "pass") && (
                    <div className={styles.pad}>
                      All implemented heuristic checks passed. Continue with
                      runtime tests and a manual review.
                    </div>
                  )}
              </Panel>
            </>
          )}
        </>
      )}
      {view === "compare" && (
        <>
          {auditSelect}
          <div className={styles.toolbar}>
            <label htmlFor="second-choice">Compare with</label>
            <select
              id="second-choice"
              value={secondId}
              onChange={(e) => setSecondId(e.target.value)}
            >
              <option value="">Select a second evaluation</option>
              {audits
                .filter((a) => a.id !== auditId)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.repo} · {a.student} · v{a.version}
                  </option>
                ))}
            </select>
          </div>
          {selected && second && selected.id !== second.id ? (
            <>
              <Notice>
                Differences can reflect different rubrics or repository
                snapshots. Compare the same project and submitter for meaningful
                improvement tracking.
              </Notice>
              <div className={styles.twoCol}>
                {[selected, second].map((a) => (
                  <Panel
                    key={a.id}
                    title={a.repo}
                    description={`${a.student} · v${a.version} · ${a.mode}`}
                  >
                    <div className={styles.pad}>
                      <Score value={a.score} />
                    </div>
                    {a.checks.map((c) => (
                      <div key={c.id} className={styles.barRow}>
                        <div>
                          <span>{c.name}</span>
                          <b>{c.score ?? "N/A"}</b>
                        </div>
                        <div className={styles.bar}>
                          <span style={{ width: (c.score || 0) + "%" }} />
                        </div>
                      </div>
                    ))}
                  </Panel>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              title="Choose two evaluations"
              description="Submit an improved version or load two demo evaluations to compare results."
            />
          )}
        </>
      )}
      {view === "settings" && (
        <div className={styles.grid}>
          <Panel title="Workspace identity">
            <form
              className={`${styles.form} ${styles.pad}`}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                if (
                  await act({
                    action: "settings",
                    organization: f.get("organization"),
                    reviewer: f.get("reviewer"),
                  })
                )
                  setMessage("Workspace settings saved.");
              }}
            >
              <label>
                Organization
                <input
                  name="organization"
                  defaultValue={db.settings.organization}
                  maxLength={100}
                  required
                />
              </label>
              <label>
                Reviewer display name
                <input
                  name="reviewer"
                  defaultValue={db.settings.reviewer}
                  maxLength={100}
                  required
                />
              </label>
              <button disabled={busy}>Save settings</button>
            </form>
          </Panel>
          <Panel title="Integration configuration">
            <div className={styles.prose}>
              <h3>Storage: {db.storage}</h3>
              <p>
                Local JSON works immediately. Set MONGODB_URI and MONGODB_DB to
                use MongoDB. Vercel requires MongoDB.
              </p>
              <h3>GitHub API</h3>
              <p>
                Public API works without credentials. Configure GITHUB_TOKEN on
                the server to increase rate limits. Never enter it into
                repository forms.
              </p>
              <h3>Automation & deployment</h3>
              <p>
                The ZIP includes an n8n workflow template, Dockerfile and
                VPS/Vercel deployment instructions. External services are not
                provisioned automatically.
              </p>
            </div>
          </Panel>
        </div>
      )}
      {view === "documentation" && (
        <>
          <Panel title="Run it on your laptop">
            <div className={styles.prose}>
              <p>
                Install Node.js 22.18 or newer, extract the ZIP and open a
                terminal in the project folder.
              </p>
              <pre>npm ci{"\n"}npm run dev</pre>
              <p>
                Open <code>http://localhost:3002</code>. No API key or database
                account is required for local mode. For a production build:
              </p>
              <pre>
                npm run typecheck{"\n"}npm test{"\n"}npm run build{"\n"}npm
                start
              </pre>
              <h3>Workflow</h3>
              <ol>
                <li>Create a project and configure criteria.</li>
                <li>Run a preflight check using a public GitHub URL.</li>
                <li>Submit with a name or roll number.</li>
                <li>Read the report and improve the repository.</li>
                <li>
                  Resubmit using the same details; compare saved versions.
                </li>
              </ol>
              <h3>Scoring</h3>
              <p>
                Overall score = sum(check score × criterion weight) /
                sum(applicable enabled weights). Each check is scored 0–100.
                Unavailable checks are excluded. There are seven deterministic
                checks.
              </p>
              <h3>Assignment requirements</h3>
              <p>
                15 static pages plus dynamic report pages. Page files are in
                src/app/(website)/(pages). Reusable UI components are in
                src/app/(website)/component/layout. The starter globals.css is
                preserved byte for byte.
              </p>
            </div>
          </Panel>
          <Panel title="Capabilities and limits">
            <div className={styles.prose}>
              <h3>Implemented</h3>
              <p>
                Project creation, weighted rubrics, public GitHub metadata and
                file inspection, preflight, persistent submissions, version
                history, deterministic recommendations, JSON/CSV export and
                browser print reports.
              </p>
              <h3>Not executed by this release</h3>
              <p>
                Repository code, npm installs for submitted repositories,
                compilers, linting tools, test suites, vulnerability feeds and
                LLM calls. Source heuristics do not prove runtime correctness or
                security.
              </p>
              <h3>Deployment boundary</h3>
              <p>
                No authentication, as requested. Use this version in a trusted
                classroom environment. For multiple application instances,
                replace the shared-document persistence with transactional
                per-entity storage. See docs/DEPLOYMENT.md.
              </p>
            </div>
          </Panel>
        </>
      )}
      {view === "about" && (
        <>
          <div className={styles.banner}>
            <div>
              <small>ADVANCED WEB DEVELOPMENT</small>
              <h2>Better feedback. Stronger projects.</h2>
              <p>
                RepoLens is the GitHub Project Intelligence Platform: a shared
                classroom workspace for clear rubrics and repository reviews.
              </p>
            </div>
            <Badge>Next.js + TypeScript</Badge>
          </div>
          <div className={styles.twoCol}>
            <Panel title="Project team">
              <div className={styles.tableWrap}>
                <table>
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Roll number</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["Ata Ul Rehman", "24014119-006"],
                      ["Zikra Baqar", "24014119-201"],
                      ["Sibgha Akber", "24014119-202"],
                      ["Kashaf Rani", "24014119-070"],
                      ["Mahnoor Irfan", "24814119-015"],
                    ].map(([n, id]) => (
                      <tr key={id}>
                        <td>{n}</td>
                        <td>{id}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
            <Panel title="Built around the assignment">
              <div className={styles.prose}>
                <p>
                  Based on the supplied project documentation and Assignment 1
                  requirements. Built from the teacher’s Next.js + TypeScript
                  starting repository.
                </p>
                <h3>Core stack</h3>
                <p>
                  Next.js App Router, TypeScript, React, CSS Modules, GitHub
                  REST API, optional MongoDB, Vercel/VPS deployment and n8n
                  workflow template.
                </p>
                <h3>Development approach</h3>
                <p>
                  Start with repository understanding and documentation checks.
                  Add isolated execution workers and reviewed AI suggestions in
                  later phases.
                </p>
              </div>
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
