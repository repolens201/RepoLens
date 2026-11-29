import test from "node:test";
import assert from "node:assert/strict";
import { repositoryPath, analyze, weightedScore } from "../src/lib/analyzer.ts";
test("repository URL parser accepts GitHub and strips .git", () => {
  assert.equal(
    repositoryPath("https://github.com/vercel/next.js.git"),
    "vercel/next.js",
  );
  assert.equal(
    repositoryPath("https://github.com/team/project/"),
    "team/project",
  );
});
test("rejects unexpected hosts, credentials, traversal and extra paths", () => {
  for (const u of [
    "http://github.com/a/b",
    "https://github.com.evil/a/b",
    "https://github.com/a/b/tree/main",
    "https://user@github.com/a/b",
    "https://github.com/a/..",
    "https://localhost/a/b",
  ])
    assert.throws(() => repositoryPath(u));
});
test("empty repo has no invented TypeScript or dependency score", () => {
  const c = analyze([], {});
  assert.equal(c.find((x) => x.id === "typescript")?.score, null);
  assert.equal(c.find((x) => x.id === "dependencies")?.score, null);
  assert.equal(c.find((x) => x.id === "readme")?.score, 0);
});
test("weighted scoring ignores disabled and unavailable checks", () => {
  const checks = analyze(["README.md"], {
    "README.md": "overview install usage environment",
  });
  assert.equal(
    weightedScore(checks, [
      { id: "readme", name: "Readme", enabled: true, weight: 10 },
      { id: "typescript", name: "TS", enabled: true, weight: 90 },
    ]),
    100,
  );
  assert.equal(
    weightedScore(checks, [
      { id: "readme", name: "Readme", enabled: false, weight: 10 },
    ]),
    0,
  );
});
test("tracked secret path is flagged without reading its content", () => {
  const checks = analyze([".env", ".gitignore"], {});
  assert.equal(checks.find((x) => x.id === "security")?.score, 0);
});
test("test setup requires both test files and a script for full score", () => {
  assert.equal(
    analyze(["tests/core.test.ts", "package.json"], {
      "package.json": '{"scripts":{"test":"node --test"}}',
    }).find((x) => x.id === "tests")?.score,
    100,
  );
});
