import { promises as fs } from "node:fs";
import path from "node:path";
import { defaultCriteria } from "./criteria";
import type { Database } from "./types";
const seed = (): Database => ({
  projects: [
    {
      id: "starter-project",
      name: "Advanced Web Development",
      description:
        "Evaluate Next.js + TypeScript repositories against the class rubric.",
      deadline: "",
      allowResubmit: true,
      criteria: defaultCriteria,
      createdAt: new Date().toISOString(),
    },
  ],
  audits: [],
  settings: {
    organization: "Project Intelligence Lab",
    reviewer: "Course administrator",
  },
});
const file =
  process.env.DATA_FILE || path.join(process.cwd(), "data", "workspace.json");
async function mongo() {
  const { MongoClient } = await import("mongodb");
  return new MongoClient(process.env.MONGODB_URI!, {
    serverSelectionTimeoutMS: 5000,
  });
}
export async function readDB(): Promise<Database> {
  if (process.env.MONGODB_URI) {
    const client = await mongo();
    try {
      await client.connect();
      const doc = await client
        .db(process.env.MONGODB_DB || "github_intelligence")
        .collection("workspace")
        .findOne({ _id: "main" as never });
      return doc?.value || seed();
    } finally {
      await client.close();
    }
  }
  if (process.env.VERCEL)
    throw new Error(
      "Set MONGODB_URI before deploying on Vercel. Local JSON storage is only for local/VPS use.",
    );
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return seed();
    throw e;
  }
}
let queue: Promise<unknown> = Promise.resolve();
export async function mutateDB<T>(fn: (db: Database) => T): Promise<T> {
  const op = queue.then(async () => {
    const db = await readDB();
    const result = fn(db);
    if (process.env.MONGODB_URI) {
      const client = await mongo();
      try {
        await client.connect();
        await client
          .db(process.env.MONGODB_DB || "github_intelligence")
          .collection("workspace")
          .updateOne(
            { _id: "main" as never },
            { $set: { value: db } },
            { upsert: true },
          );
      } finally {
        await client.close();
      }
    } else {
      await fs.mkdir(path.dirname(/* turbopackIgnore: true */ file), {
        recursive: true,
      });
      await fs.writeFile(file + ".tmp", JSON.stringify(db, null, 2));
      await fs.rename(file + ".tmp", file);
    }
    return result;
  });
  queue = op.catch(() => {});
  return op;
}
