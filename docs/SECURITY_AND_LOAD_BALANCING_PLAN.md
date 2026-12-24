# Security and load balancing plan

Status: plan only. Nothing here is implemented yet. The app today is a single
FastAPI process behind a Vite dev server, with JSON files for state and no login.

## Where we are now

- One FastAPI process serves the API. One Vite dev server serves the UI.
- Scheme files are read-only YAML in `data/schemes/`. Tracker and reports are
  JSON files in `STATE_DIR`.
- No login, no sessions, no cookies. The user id is a random UUID in the
  browser's local storage.
- No rate limit, no TLS, no security headers beyond what the dev servers send.
- Scheme cache is in memory per process. The tracker is a single JSON file
  with no locking.
- Docker image runs as user 10001. Data is mounted read-only. State is a
  named volume.

## Free resources we will use

- nginx (reverse proxy, TLS termination, static files, rate limit).
- Let's Encrypt (free TLS certificates).
- slowapi or nginx limit_req (rate limiting).
- pip-audit and npm audit (dependency scan).
- GitHub Actions (CI, already in use).
- Docker and Docker Compose (already in use).
- PostgreSQL (free, only when we outgrow the JSON file).
- Redis (free, only for cache and sessions).

## Security

### Already in place

- Sensitive IDs (Aadhaar, PAN, bank-like numbers) are masked before the
  engine reads the text. A warning is shown if any were found.
- The engine never writes risky words such as "guaranteed" or
  "pre-qualified". A check runs on every result.
- Scheme files are validated by Pydantic at load time. Unknown keys fail.
- The app never collects Aadhaar, PAN or bank details. The UI says so.
- In Docker, the scheme files are mounted read-only. The app writes only to
  the state volume. The process runs as a non-root user.
- All generated text comes from data files and templates, not from a model.

### Phase 1 (free, do now)

1. Put nginx in front of the API and the UI.
   - Terminate TLS with a Let's Encrypt certificate.
   - Serve the built UI files as static files from nginx.
   - Proxy `/api/*` to FastAPI.
2. Add security headers in nginx: HSTS, X-Content-Type-Options, X-Frame-Options,
   Referrer-Policy, Content-Security-Policy.
3. Restrict CORS to the real site origin. Remove wildcard origins.
4. Add rate limiting.
   - Use nginx limit_req for a simple start (for example 10 requests per
     second per IP on `/api/analyze`).
   - Or add slowapi to FastAPI for per-route limits.
5. Add request size limits. Reject bodies larger than a small cap (for
   example 16 KB for `/api/analyze`).
6. Add dependency scanning to CI.
   - Run `pip-audit` on requirements.txt.
   - Run `npm audit` in `app/`.
   - Fail the build on high severity findings.
7. Keep secrets out of the repo.
   - Use environment variables for all settings.
   - Add a secret scan step (for example gitleaks) to CI.
8. Log safely.
   - The request log already omits request and response bodies.
   - Make sure no Aadhaar, PAN or bank number is ever logged. The mask step
     runs before logging of text.
9. Add a health check and a readiness check endpoint for the proxy.

### Phase 2 (when we add users)

1. Add login with a free provider (for example OAuth via a free identity
   service) only if we need to protect saved applications.
2. Move the tracker from a JSON file to PostgreSQL.
   - One row per user and scheme.
   - Use a unique constraint on (user_id, scheme_id).
   - Back up the database on a schedule.
3. Add audit logging for changes to scheme files (who changed what, when).
4. Add input validation tests for every field the API accepts.

### Phase 3 (hardening)

1. Add a web application firewall (free tier of a CDN such as Cloudflare)
   in front of nginx.
2. Add dependency update automation (Dependabot or Renovate).
3. Add container image scanning (Trivy, free).
4. Pin base image versions and rebuild on a schedule.
5. Add a bug bounty or responsible disclosure note in the README.

## Load balancing

### Current limits

- One process handles all traffic. It will not use more than one CPU core
  well for the Python work.
- The scheme cache is per process. That is fine; it is read-only data.
- The tracker is one JSON file. Two processes writing at once will corrupt it.
- There is no shared session store, but we have no sessions, so this is fine.

### Phase 1 (free, single node, more capacity)

1. Run more Uvicorn workers behind nginx.
   - Use `uvicorn --workers 4` (or gunicorn with uvicorn workers).
   - nginx balances across the worker sockets on one machine.
   - This uses more CPU cores on one machine. No code change needed.
2. Cache the built UI in nginx with long cache headers for hashed assets.
3. Add gzip or brotli compression in nginx for text and JSON.
4. Add a `/api/health` check so nginx can remove a dead worker.

### Phase 2 (horizontal scaling, free tier)

1. Move the tracker to PostgreSQL so many API instances can share it.
   - Use a managed free tier (for example Neon or Supabase free tier) or a
     self-hosted Postgres in a container.
2. Add Redis for a shared cache of scheme data and for rate limit counters.
   - This lets every instance share one cache and one rate limit state.
3. Run the API as several containers behind nginx or a free load balancer.
   - Use Docker Compose with `deploy.replicas` on one machine, or move to a
     free container platform.
4. Make the API stateless.
   - The analyze path already is stateless. Only the tracker writes state.
   - After the tracker moves to Postgres, no instance holds state.
5. Add health and readiness probes for each container.
6. Add graceful shutdown so in-flight requests finish before a container stops.

### Phase 3 (scale and cost control)

1. Add a CDN for the UI assets and for read-only API responses such as
   `/api/meta`.
2. Add caching headers for scheme data that changes rarely.
3. Add autoscaling rules based on CPU and request rate (free tier limits).
4. Add a queue for heavy work if we add batch or report features later.
5. Add monitoring and alerts (free tier: Grafana Cloud, or self-hosted).

## Risks and limits

- The tracker as a JSON file is the main block to horizontal scaling. Fix
  this before running more than one instance.
- Free TLS and free database tiers have limits. Check quotas before launch.
- Rate limiting by IP will block users behind a shared NAT (schools, offices).
  Use a higher limit or a token-based limit if that becomes a problem.
- We do not store Aadhaar or other IDs today. If we add login later, we must
  keep that rule.
- No backup exists today. Add a backup of the state volume before launch.

## Order of work

1. nginx + TLS + security headers + rate limit (Phase 1 security).
2. Dependency scan in CI.
3. Uvicorn workers behind nginx (Phase 1 load).
4. Move tracker to PostgreSQL (Phase 2).
5. Horizontal containers + Redis (Phase 2).
6. CDN + monitoring (Phase 3).

Each step must keep all existing tests green. No step should change the
deterministic rule engine or the guardrails.