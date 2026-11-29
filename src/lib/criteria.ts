import type { Criterion } from "./types";
export const defaultCriteria: Criterion[] = [
  { id: "readme", name: "README completeness", weight: 20, enabled: true },
  { id: "documentation", name: "Documentation", weight: 10, enabled: true },
  {
    id: "typescript",
    name: "TypeScript configuration",
    weight: 15,
    enabled: true,
  },
  { id: "structure", name: "Project structure", weight: 15, enabled: true },
  { id: "tests", name: "Testing setup", weight: 15, enabled: true },
  {
    id: "dependencies",
    name: "Dependency reproducibility",
    weight: 10,
    enabled: true,
  },
  { id: "security", name: "Security hygiene", weight: 15, enabled: true },
];
