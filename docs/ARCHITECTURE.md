# Architecture and scoring

## Data flow

The browser opens a page-specific Workspace view within the shared Shell. It loads GET /api/workspace. Forms call POST /api/workspace, which validates input and applies one operation. GitHub requests are made exclusively on the server; the optional token is not returned to clients.

For repository inspection, the server validates the exact github.com origin and owner/repository path, reads repository metadata, resolves the default branch to a commit, reads its recursive Git tree, and fetches the small root configuration files at that commit. Sensitive files are identified by path but never downloaded. Nothing is cloned, installed or executed.

The pure analyzer returns evidence-backed checks. Configured criteria determine the weighted score. Submission writes are serialized within a single process, and resubmission versions are assigned when the new audit is persisted. Preflight returns evidence without writing an audit.

## Entities

- Project: id, name, description, deadline, resubmission flag, criteria, creation time.
- Criterion: canonical id/name, enabled flag, weight 0–100.
- Audit: repository, submitter, project, timestamp, version, mode, metadata, checks, score.
- Settings: organization and reviewer labels.

## API actions

GET `/api/workspace`: projects, audits, settings, storage label.
POST `/api/workspace` JSON body with `action`:

| Action    | Fields                                     | Effect                        |
| --------- | ------------------------------------------ | ----------------------------- |
| project   | name, description, deadline, allowResubmit | Create project                |
| criteria  | projectId, criteria                        | Update future scoring rubric  |
| preflight | projectId, repo                            | Return unsaved inspection     |
| submit    | projectId, student, repo                   | Inspect and save version      |
| demo      | projectId                                  | Save labeled synthetic sample |
| settings  | organization, reviewer                     | Save identity labels          |

Errors return `{ "error": "message" }` and a non-2xx status. Client forms display errors and prevent duplicate clicks during requests.

## Scoring details

Each heuristic score is between 0 and 100. Overall score is round(sum(score × enabled weight) / sum(applicable enabled weights)). Null scores are unavailable and excluded. A missing README is 0; a present README whose contents could not be fetched has an unavailable score. A non-TypeScript repo has no TypeScript score. No manifest means no dependency reproducibility score.

README: 25 points each for overview/about, installation/setup, usage/example and environment/prerequisite text. This is keyword presence, not semantic understanding.
Documentation: 25 points per docs/license/contributing path, capped at 100.
TypeScript: 100 if strict is confirmed; 60 if config exists but strict is not confirmed; 20 for TypeScript files with no config. Config comment handling is basic and does not resolve extends.
Structure: 25 each for app routes, reusable component/lib paths, build script and lint script. Intended for Next.js submissions.
Tests: 50 for test paths and 50 for test script. Tests are not run.
Dependencies: 100 with a recognized lockfile, 25 without. Does not query package advisories.
Security hygiene: 0 for potential secret filenames; otherwise 100 with .gitignore, 50 without. This is filename screening only.

Scores >=75 receive pass status; others warning. These are assessment signals, not verified grades or proof of security. Current rubrics are not retroactively applied to stored scores.

## Persistence boundary

Local storage uses atomic temporary-file rename and a process-local write queue. MongoDB is optional and uses a single workspace document. This deliberately small classroom store is not a concurrent multi-instance service. A large deployment needs separate collections, unique indexes, atomic version increments, job queues and pagination.
