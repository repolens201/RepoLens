# Deployment guide

## Local presentation

Use Node.js >=22.18. Run `npm ci`, `npm run build`, then `npm start`. Open http://localhost:3002. If internet is unavailable during the presentation, use the labeled offline sample. npm dependencies must be installed beforehand.

## Vercel + MongoDB

1. Push the extracted project to your own GitHub repository, excluding node_modules, .next, data and .env.local.
2. Import it into Vercel as a Next.js project.
3. Set MONGODB_URI and MONGODB_DB using your database provider's connection string. Authorize the deployment's database access.
4. Optionally set GITHUB_TOKEN as a server-only environment variable for read-only public repository API requests.
5. Build command: npm run build. Use the standard Next.js deployment output.
6. Verify project creation, repository evaluation and reload persistence after deployment.

Vercel local filesystem writes are not used: the app returns a clear error without MONGODB_URI. This version uses a shared database document and is intended for a single-process classroom installation. A replicated/serverless write-heavy production deployment needs the transactional redesign in ARCHITECTURE.md. n8n and long-running execution workers are not hosted within request handlers.

## Hostinger or other VPS

On a Node.js server run npm ci, npm run build, then npm start under your process supervisor with one process. Persist the data directory and configure a reverse proxy with HTTPS. Bind the application according to your network policy. Use MongoDB if desired.

Docker alternative:

```sh
docker build -t repolens .
docker run --rm -p 3002:3002 -v repolens-data:/app/data repolens
```

For MongoDB pass `-e MONGODB_URI=... -e MONGODB_DB=github_intelligence`. Do not bake credentials into an image. JSON data remains in the named volume.

## n8n integration template

Import workflows/repolens-summary.json into n8n. Set the HTTP Request node URL to your reachable application `/api/workspace` endpoint. The default points to http://host.docker.internal:3002/api/workspace; on Linux Docker you may need a host-gateway mapping or the VPS's internal hostname. Execute the manual trigger. The final Code node returns project/submission counts and the saved evaluations for downstream reporting. This workflow does not schedule itself, send messages, execute code or claim to run advanced scans.

n8n/VPS/MongoDB/Vercel services must be configured in your own accounts. No external resources have been provisioned by this deliverable.

## Extension boundary

The assignment excludes accounts. Before public multi-user use, add authorization, quotas, request throttling, audited job execution and per-user isolation. If implementing repository execution, use disposable sandboxed workers with explicit resource limits and no application secrets. Never execute untrusted repositories inside this web server.
