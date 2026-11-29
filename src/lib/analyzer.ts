import type { Check, Criterion } from "./types";
export function repositoryPath(input: string): string {
  const value = input.trim();
  const match =
    /^https:\/\/github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/.exec(
      value,
    );
  if (!match || [".", ".."].includes(match[2]))
    throw new Error(
      "Enter a public repository URL such as https://github.com/owner/repository.",
    );
  return match[1] + "/" + match[2];
}
export function analyze(
  files: string[],
  contents: Record<string, string>,
  truncated = false,
): Check[] {
  const readmePath = files.find((f) =>
    /^readme(?:\.md|\.txt|\.rst)?$/i.test(f),
  );
  const readme = readmePath ? contents[readmePath] || "" : "";
  const sectionCount = [
    /install|getting started|setup/i,
    /usage|example|quick.?start/i,
    /description|overview|about/i,
    /environment|configuration|requirements|prerequisite/i,
  ].filter((x) => x.test(readme)).length;
  let pkg: {
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  } = {};
  try {
    pkg = JSON.parse(contents["package.json"] || "{}");
  } catch {
    /* malformed manifests do not stop remaining checks */
  }
  const scripts = pkg.scripts || {};
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const ts = files.some((f) => f.endsWith(".ts") || f.endsWith(".tsx"));
  let strict = false;
  try {
    strict =
      JSON.parse(
        (contents["tsconfig.json"] || "{}")
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/^\s*\/\/.*$/gm, ""),
      ).compilerOptions?.strict === true;
  } catch {}
  const testFiles = files.filter((f) =>
    /(^|\/)(__tests__|tests?|spec)(\/|\.)|\.(test|spec)\./i.test(f),
  );
  const exposed = files.filter((f) =>
    /(^|\/)\.env(?:\.(?:local|production|development))?$|\.(pem|key)$/i.test(f),
  );
  const lock = files.some((f) =>
    /^(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?)$/.test(f),
  );
  const docs = files.filter((f) => /^(docs?\/|contributing|license)/i.test(f));
  const check = (
    id: string,
    name: string,
    score: number | null,
    evidence: string,
    suggestion: string,
  ): Check => ({
    id,
    name,
    score,
    evidence,
    suggestion,
    status: score === null ? "unavailable" : score >= 75 ? "pass" : "warning",
  });
  return [
    check(
      "readme",
      "README completeness",
      readmePath ? (readme ? sectionCount * 25 : null) : 0,
      readmePath
        ? readme
          ? `${readmePath}: ${sectionCount}/4 setup and overview sections detected.`
          : "README exists but content was unavailable."
        : "No root README found.",
      "Add overview, prerequisites, installation and usage instructions.",
    ),
    check(
      "documentation",
      "Documentation",
      Math.min(100, docs.length * 25),
      `${docs.length} documentation/license/contribution paths found. ${truncated ? "Tree incomplete." : ""}`,
      "Document architecture, API, configuration and contribution steps.",
    ),
    check(
      "typescript",
      "TypeScript configuration",
      !ts ? null : files.includes("tsconfig.json") ? (strict ? 100 : 60) : 20,
      !ts
        ? "No TypeScript source detected."
        : `TypeScript detected; strict configuration ${strict ? "enabled" : "not confirmed"}.`,
      "Use tsconfig.json with strict mode; run tsc for compiler diagnostics.",
    ),
    check(
      "structure",
      "Project structure",
      Math.min(
        100,
        [
          files.some((f) => /^(src\/)?app\//.test(f)),
          files.some((f) => /(component|lib)\//.test(f)),
          Boolean(scripts.build),
          Boolean(scripts.lint),
        ].filter(Boolean).length * 25,
      ),
      `App routes, reusable modules, build and lint scripts inspected. ${deps.next ? "Next.js dependency found." : ""} ${deps.react ? "React dependency found." : ""}`,
      "Separate routes, components and shared logic. Define build and lint scripts.",
    ),
    check(
      "tests",
      "Testing setup",
      Math.min(100, (testFiles.length ? 50 : 0) + (scripts.test ? 50 : 0)),
      `${testFiles.length} test paths; test script ${scripts.test ? "present" : "missing"}. Tests were not executed.`,
      "Add meaningful unit and integration tests and a test script.",
    ),
    check(
      "dependencies",
      "Dependency reproducibility",
      !files.includes("package.json") ? null : lock ? 100 : 25,
      !files.includes("package.json")
        ? "No Node.js package manifest."
        : `Manifest found. Lockfile ${lock ? "present" : "missing"}. No advisory database queried.`,
      "Commit a lockfile and run npm audit separately for vulnerability assessment.",
    ),
    check(
      "security",
      "Security hygiene",
      exposed.length ? 0 : files.includes(".gitignore") ? 100 : 50,
      exposed.length
        ? `Potentially sensitive tracked paths: ${exposed.join(", ")}. Contents not retrieved.`
        : "Checked filenames for .env/private-key files and .gitignore. This is not a security scan.",
      "Keep secrets outside Git, rotate exposed credentials and perform a dedicated security review.",
    ),
  ];
}
export function weightedScore(checks: Check[], criteria: Criterion[]): number {
  let total = 0,
    weight = 0;
  for (const criterion of criteria) {
    const c = checks.find((x) => x.id === criterion.id);
    if (criterion.enabled && c && c.score !== null) {
      total += c.score * criterion.weight;
      weight += criterion.weight;
    }
  }
  return weight ? Math.round(total / weight) : 0;
}
