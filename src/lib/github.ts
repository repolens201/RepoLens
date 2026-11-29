import { repositoryPath, analyze } from "./analyzer";
export async function inspectRepository(url: string) {
  const repo = repositoryPath(url);
  async function get(endpoint: string, optional = false) {
    const response = await fetch(
      "https://api.github.com/repos/" + repo + endpoint,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          ...(process.env.GITHUB_TOKEN
            ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
            : {}),
        },
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
        redirect: "error",
      },
    );
    if (!response.ok) {
      if (optional && response.status === 404) return null;
      throw new Error(
        response.status === 403 || response.status === 429
          ? "GitHub rate limit or access restriction. Set a server-side GITHUB_TOKEN or retry later."
          : response.status === 404
            ? "Public repository not found. Check the URL and repository visibility."
            : `GitHub request failed (${response.status}).`,
      );
    }
    return response.json();
  }
  const info = await get("");
  const commit = await get(
    "/commits/" + encodeURIComponent(info.default_branch),
  );
  const tree = await get(
    "/git/trees/" + encodeURIComponent(commit.sha) + "?recursive=1",
  );
  const files: string[] = tree.tree
    .filter((x: { type: string }) => x.type === "blob")
    .map((x: { path: string }) => x.path);
  const readme = files.find((f) => /^readme(?:\.md|\.txt|\.rst)?$/i.test(f));
  const contents: Record<string, string> = {};
  await Promise.all(
    [readme, "package.json", "tsconfig.json"]
      .filter((p): p is string => !!p && files.includes(p))
      .map(async (p) => {
        const entry = tree.tree.find((x: { path: string }) => x.path === p);
        if (entry?.size > 150000) return;
        const content = await get(
          "/contents/" +
            p.split("/").map(encodeURIComponent).join("/") +
            "?ref=" +
            commit.sha,
          true,
        );
        if (content?.encoding === "base64" && content.size <= 150000)
          contents[p] = Buffer.from(content.content, "base64").toString("utf8");
      }),
  );
  return {
    repo,
    checks: analyze(files, contents, Boolean(tree.truncated)),
    metadata: {
      description: info.description || "No description",
      language: info.language || "Unknown",
      stars: info.stargazers_count,
      branch: info.default_branch,
      commit: commit.sha,
      files: files.length,
      sampled: Object.keys(contents).length,
      truncated: Boolean(tree.truncated),
    },
  };
}
