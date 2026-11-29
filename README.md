# RepoLens — GitHub Project Intelligence Platform

A working Next.js + TypeScript classroom project based on the supplied assignment and project documentation. Built on the teacher's starter repository: https://github.com/mabobakaraslam/startingApp-nextjs-typescript

## Quick start (Windows, macOS, Linux)

1. Install Node.js **22.18 or newer** (Node.js 24 LTS recommended).
2. Extract the ZIP and open a terminal **inside this folder** (where package.json is).
3. Run:

```sh
npm ci
npm run dev
```

4. Open **http://localhost:3002**.

If port 3002 is in use: `npx next dev -p 3003`.
No MongoDB setup, authentication, GitHub token or AI subscription is needed for the local demo.
The installation needs internet. `node_modules` is intentionally excluded from the ZIP.

## Explore the full workflow

1. **Projects → Create project:** enter an assignment name and optional deadline.
2. **Evaluation criteria:** select that project, enable checks and set relative weights.
3. **Pre-submission check:** enter a public GitHub URL; inspect findings without saving a submission.
4. **Submit repository:** select the project, enter a roll number/name and URL.
5. **Reports:** open the saved report, review findings, export JSON or print/save PDF.
6. Improve the repository and resubmit using the **same project, roll number and URL**.
7. **Compare results:** choose two saved versions.

**Offline demo:** Overview → Load sample evaluation. This saves a clearly labeled synthetic report. Load it twice to explore comparison. Live analysis requires access to api.github.com. Failed live requests never silently turn into demo results.

## Assignment compliance

- **15 distinct static pages + dynamic report pages** in `src/app/(website)/(pages)/`.
- Reusable components in `src/app/(website)/component/layout/`.
- Starter `src/app/globals.css` preserved without modifications. Its SHA-256 is in `docs/globals.sha256`.
- Uses Next.js App Router, TypeScript and CSS Modules.
- Login/registration excluded, as requested in the project brief.
- Starter repository recorded in `docs/STARTER.md`.

## Page inventory

| Route          | Purpose                                              |
| -------------- | ---------------------------------------------------- |
| /dashboard     | Metrics, recent evaluations, offline sample          |
| /projects      | Project list and submission rules                    |
| /projects/new  | Persist a new project                                |
| /criteria      | Edit the project's weighted rubric                   |
| /submit        | Live repository analysis and saved submission        |
| /preflight     | Unsaved preliminary check                            |
| /repositories  | Search repository submissions                        |
| /analysis      | Detailed evidence explorer                           |
| /reports       | Report list and CSV/JSON exports                     |
| /reports/[id]  | Individual report and print view                     |
| /compare       | Two evaluations side by side                         |
| /history       | Submission versions                                  |
| /suggestions   | Prioritized deterministic recommendations            |
| /settings      | Saved workspace identity and integration guidance    |
| /documentation | In-app help and scoring explanation                  |
| /about         | Project introduction and team from supplied document |

## Checks implemented

README section coverage, documentation path presence, TypeScript configuration, Next/React structure signals, test file/script presence, dependency lockfile presence, and sensitive filename/.gitignore hygiene. Scores have supporting evidence and improvement suggestions.

These are **bounded static heuristics**, not full source review. The engine retrieves a GitHub tree and up to three files (README, package.json, tsconfig.json), each capped at 150 KB. Requests have timeouts. Tree truncation and unavailable evidence are disclosed. The commit is pinned before reading files.

**Not implemented as runtime checks:** running submitted repositories, TypeScript compilation of submissions, test execution/coverage, linting, dependency vulnerability feeds, duplicate-code detection, deep architecture/API/database analysis or LLM-generated suggestions. The platform never claims these ran. Those advanced phases require isolated workers and additional services; see `docs/ROADMAP.md`.

## Persistence and environment

Copy `.env.example` to `.env.local` only if needed.

| Variable     | Meaning                                                |
| ------------ | ------------------------------------------------------ |
| MONGODB_URI  | Optional MongoDB connection; required on Vercel        |
| MONGODB_DB   | MongoDB database; default github_intelligence          |
| GITHUB_TOKEN | Optional server-side token for GitHub rate limits      |
| DATA_FILE    | Optional absolute JSON storage path for local/VPS mode |

Default persistence: `data/workspace.json`, created when the first mutation is saved. Refreshes and restarts retain data. To reset local mode, stop the app and remove this generated file. No secrets are included in this ZIP.
MongoDB uses one workspace document; this classroom implementation supports **one application process**. Writes are serialized within the process. Multiple replicas need transactional per-entity collections before production use.

## Validation commands

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

`npm start` serves the production build on port 3002. Test cases cover URL validation, scoring and analysis edge cases. See `docs/TESTING.md` for integration and browser smoke-test instructions.

## Project structure

```text
src/app/(website)/(pages)/         Page routes
src/app/(website)/component/layout/ Shared UI components + CSS Module
src/app/api/workspace/route.ts     Validated API operations
src/lib/analyzer.ts               Pure heuristic engine and scoring
src/lib/github.ts                 Bounded GitHub REST requests
src/lib/store.ts                  JSON / optional MongoDB persistence
src/lib/types.ts                  Shared domain types
src/lib/criteria.ts               Default rubric
workflows/                        Importable n8n workflow template
tests/                            Automated unit tests
docs/                             Setup, design, deployment and test guide
```

## Deployment

See `docs/DEPLOYMENT.md` for Vercel, MongoDB, Docker/VPS and n8n setup. The app has no authentication by assignment design, so keep the shared workspace within a trusted class environment. It has not been deployed or connected to paid services on your behalf.
