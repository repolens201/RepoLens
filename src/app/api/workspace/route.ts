import { NextResponse } from "next/server";
import { readDB, mutateDB } from "@/lib/store";
import { defaultCriteria } from "@/lib/criteria";
import { weightedScore, analyze, repositoryPath } from "@/lib/analyzer";
import { inspectRepository } from "@/lib/github";
import type { Audit, Criterion } from "@/lib/types";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET() {
  try {
    const db = await readDB();
    return NextResponse.json({
      ...db,
      storage: process.env.MONGODB_URI ? "MongoDB" : "Local JSON",
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
export async function POST(request: Request) {
  try {
    if (Number(request.headers.get("content-length") || 0) > 20000)
      throw new Error("Request too large.");
    const b = await request.json();
    if (b.action === "project") {
      if (
        typeof b.name !== "string" ||
        b.name.trim().length < 3 ||
        b.name.length > 120
      )
        throw new Error("Project name must contain 3–120 characters.");
      if (b.deadline && !/^\d{4}-\d{2}-\d{2}$/.test(b.deadline))
        throw new Error("Invalid deadline.");
      const project = {
        id: crypto.randomUUID(),
        name: b.name.trim(),
        description: String(b.description || "").slice(0, 2000),
        deadline: b.deadline || "",
        allowResubmit: b.allowResubmit !== false,
        criteria: defaultCriteria.map((x) => ({ ...x })),
        createdAt: new Date().toISOString(),
      };
      await mutateDB((db) => db.projects.push(project));
      return NextResponse.json(project);
    }
    if (b.action === "criteria") {
      const criteria: Criterion[] = b.criteria;
      if (
        !Array.isArray(criteria) ||
        criteria.length !== defaultCriteria.length ||
        new Set(criteria.map((c) => c.id)).size !== defaultCriteria.length ||
        criteria.some(
          (c) =>
            !defaultCriteria.some((d) => d.id === c.id) ||
            typeof c.enabled !== "boolean" ||
            !Number.isFinite(c.weight) ||
            c.weight < 0 ||
            c.weight > 100,
        ) ||
        !criteria.some((c) => c.enabled && c.weight > 0)
      )
        throw new Error(
          "Select at least one criterion with a positive weight (0–100).",
        );
      await mutateDB((db) => {
        const p = db.projects.find((x) => x.id === b.projectId);
        if (!p) throw new Error("Project not found.");
        p.criteria = criteria.map((c) => ({
          ...c,
          name: defaultCriteria.find((d) => d.id === c.id)!.name,
        }));
      });
      return NextResponse.json({ ok: true });
    }
    if (b.action === "settings") {
      await mutateDB((db) => {
        db.settings = {
          organization: String(b.organization || "Lab").slice(0, 100),
          reviewer: String(b.reviewer || "Reviewer").slice(0, 100),
        };
      });
      return NextResponse.json({ ok: true });
    }
    if (["preflight", "submit", "demo"].includes(b.action)) {
      const db = await readDB();
      const project = db.projects.find((x) => x.id === b.projectId);
      if (!project) throw new Error("Select an existing project.");
      const demo = b.action === "demo";
      const inspection = demo
        ? {
            repo: "example/student-dashboard",
            checks: analyze(
              [
                "README.md",
                "package.json",
                "src/app/page.tsx",
                "tsconfig.json",
                ".gitignore",
                "package-lock.json",
              ],
              {
                "README.md":
                  "# Overview\nInstallation instructions\nUsage example\nEnvironment requirements",
                "package.json":
                  '{"scripts":{"build":"next build","lint":"eslint"},"dependencies":{"next":"16"}}',
                "tsconfig.json": '{"compilerOptions":{"strict":true}}',
              },
            ),
            metadata: {
              description: "Offline sample. Not a real GitHub audit.",
              language: "TypeScript",
              stars: 0,
              branch: "main",
              commit: "demo",
              files: 6,
              sampled: 3,
              truncated: false,
            },
          }
        : await inspectRepository(String(b.repo || ""));
      const score = weightedScore(inspection.checks, project.criteria);
      if (b.action === "preflight")
        return NextResponse.json({ ...inspection, score });
      if (!demo && (!b.student || String(b.student).trim().length < 2))
        throw new Error("Enter your name or roll number.");
      const student = demo
        ? "Demo student"
        : String(b.student).trim().slice(0, 100);
      const audit = await mutateDB((current) => {
        const p = current.projects.find((x) => x.id === b.projectId);
        if (!p) throw new Error("Project not found.");
        if (
          !demo &&
          p.deadline &&
          Date.now() > new Date(p.deadline + "T23:59:59+05:00").getTime()
        )
          throw new Error("Submission deadline has passed.");
        const previous = current.audits.filter(
          (x) =>
            x.projectId === p.id &&
            x.student.toLowerCase() === student.toLowerCase() &&
            x.repo.toLowerCase() === inspection.repo.toLowerCase() &&
            x.mode === (demo ? "demo" : "live"),
        );
        if (previous.length && !p.allowResubmit)
          throw new Error("Resubmissions are disabled for this project.");
        if (!demo) repositoryPath(String(b.repo));
        const item: Audit = {
          ...inspection,
          id: crypto.randomUUID(),
          projectId: p.id,
          student,
          createdAt: new Date().toISOString(),
          version: previous.length + 1,
          score,
          mode: demo ? "demo" : "live",
        };
        current.audits.unshift(item);
        return item;
      });
      return NextResponse.json(audit);
    }
    throw new Error("Unknown action.");
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message || "Request failed." },
      { status: 400 },
    );
  }
}
