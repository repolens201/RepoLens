export type Criterion = {
  id: string;
  name: string;
  weight: number;
  enabled: boolean;
};
export type Project = {
  id: string;
  name: string;
  description: string;
  deadline: string;
  allowResubmit: boolean;
  criteria: Criterion[];
  createdAt: string;
};
export type Check = {
  id: string;
  name: string;
  score: number | null;
  evidence: string;
  suggestion: string;
  status: "pass" | "warning" | "unavailable";
};
export type Audit = {
  id: string;
  projectId: string;
  student: string;
  repo: string;
  createdAt: string;
  version: number;
  score: number;
  checks: Check[];
  metadata: {
    description: string;
    language: string;
    stars: number;
    branch: string;
    commit: string;
    files: number;
    sampled: number;
    truncated: boolean;
  };
  mode: "live" | "demo";
};
export type Settings = { organization: string; reviewer: string };
export type Database = {
  projects: Project[];
  audits: Audit[];
  settings: Settings;
};
