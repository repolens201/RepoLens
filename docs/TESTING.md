# Verification guide

## Automated checks

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`.
Unit tests check allowed GitHub URLs, malformed/hostile URLs, non-TypeScript repositories, unavailable criteria, disabled weights, secret filenames and test setup scoring.

## End-to-end smoke test

1. Start the production app with npm start.
2. Open each sidebar page and verify there are no missing routes.
3. Create a project with a valid name; refresh and confirm it remains.
4. Select it in Evaluation criteria, change weights and save.
5. Load a demo from Overview; open its report and confirm the DEMO label.
6. Load a second demo; Compare shows both, History shows v1/v2.
7. Search repositories; export JSON/CSV; print a report to PDF.
8. Submit a public GitHub URL and a roll number while online; verify live evidence and a commit hash.
9. Resubmit the same URL and roll number; confirm version increments.
10. Test malformed URLs, invalid criterion weights, closed deadline and disabled resubmission.
11. Restart the server; confirm saved data persists.
12. At mobile width, verify navigation and forms remain usable.

Live GitHub access and MongoDB connectivity depend on external accounts/network. Offline demonstration does not prove external integrations are reachable.
