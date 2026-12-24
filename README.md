# Claim What's Yours

A plain-language tool that tells Andhra Pradesh citizens which government schemes they may qualify for, why, and how to apply.

Built for the ACE Builders Hackathon 2026, Problem Statement 5: Citizens and Public Services.

## The problem

Government scheme rules are spread across many portals, written in official language, and change often. A person who may qualify for four schemes often applies for none, because they do not know the rules or cannot read them. A long form makes this worse.

## What it does

- **Plain language input.** The user describes their situation in their own words. There is no long form.
- **Eligibility with reasons.** Each scheme shows every rule as `PASS`, `UNVERIFIED` or `FAIL`, with a short explanation of why.
- **Document checklist and steps.** Each scheme shows the documents to gather, the steps to apply, and where to apply.
- **English, Telugu and Hindi.** The interface text, verdict labels, questions and every explanation the engine writes follow the language the user picks. **Traceable rules.** Each `PASS`, `UNVERIFIED` and `FAIL` line shows the source page, the rule basis and the date the rule was last checked.
- **Tracking and reminders.** The user saves an application, sees it on the "My applications" screen, and downloads a calendar reminder (`.ics`).

## How the guardrails work

These are the parts that make the tool safe to use. They are enforced in code, not only in a prompt.

| Guardrail | How it works |
|---|---|
| Never "pre-qualified" | The engine returns `likely_eligible`, `possibly_eligible`, `needs_verification` or `not_eligible`. The wording check in `engine/guardrails.py` blocks "guaranteed", "pre-qualified", "approved", "assured", "entitled" and "confirmed eligible" in any text the engine writes. |
| No guessing | A rule returns `PASS` only when the profile meets a stated rule. If the data does not state the rule, or the user has not answered, the rule is `UNVERIFIED`. A scheme is `likely_eligible` only when every rule passes and no unresolved condition remains. |
| No rules, no score | 14 of the 31 schemes have no machine-readable rules. They can never be `likely_eligible`. They are shown with the official link and the text "read the terms and conditions". |
| No sensitive IDs | `mask_sensitive()` removes Aadhaar, PAN and bank-like numbers before extraction and before matching. The UI warns the user not to type them. |
| Traceable | Every scheme file carries `official_source` and `last_verified`. Every rule in the result carries a `source` object with the page, the rule basis and the date, and the UI shows it under the rule. `data/verification_log.csv` records who checked what and when. |

## Architecture

```mermaid
flowchart LR
  A[React + Vite UI] -->|/api| B[FastAPI]
  B --> C[Rule engine<br/>engine/match.py]
  C --> D[(data/schemes/*.yaml<br/>31 schemes)]
  B --> E[Tracker + reminders<br/>data/tracker.json]
  C --> F[Guardrails<br/>mask + wording check]
```

The rule engine is deterministic. There is no LLM in the matching path, so the same profile always gives the same answer, and every answer can be traced to a rule. `docs/ARCHITECTURE.md` has the full picture: the parts, the request flow, and where the rule data, the state folder and the language files sit.

## Data and provenance

- 31 schemes in `data/schemes/*.yaml`. One file per scheme. A non-programmer can edit them.
- Source: `AP_Government_Schemes_Eligibility_Documents_2026.xlsx`, converted by `scripts/extract_schemes.py` with the standard library only.
- Curated rules for schemes the extractor could not parse live in `data/rule_overrides.yaml`.
- `last_verified` in each file is the date the rule set was compiled from the dataset. It is **not** a fresh check of each portal. A test fails if any scheme has no date.
- Rule coverage: 11 converted, 6 partial, 14 not structurable, 23 rules in all.
- `GET /api/meta` returns these counts, the oldest and newest `last_verified` date, and the list of languages. It is the quickest way to see data quality.

## Run it locally

```bash
# 1. Install once
pip install -r requirements.txt
cd app && npm install && cd ..

# 2. Start the API and the UI together
python scripts/dev.py
```

Open http://localhost:5173. The Vite dev server proxies `/api` to port 8000, so the API must run. If the API is down, the page says the service is not available.

To run the two parts in separate terminals instead:

```bash
uvicorn api.main:app --reload --port 8000   # terminal 1
cd app && npm run dev                        # terminal 2
```

## Run it with Docker

```bash
docker compose up --build
```

Open http://localhost:8080 for the app and http://localhost:8000/docs for the API. The image runs the API as a non-root user. nginx serves the built frontend and sends `/api` to the API, so both are on one origin and no CORS key is needed.

Two folders are separate in Docker:

| Folder | What is in it | In Compose |
|---|---|---|
| `/app/data` (`DATA_DIR`) | The 31 scheme files. Read only. | `./data` mounted `:ro` |
| `/app/state` (`STATE_DIR`) | `tracker.json` and `outdated_reports.jsonl`. Written by the API. | named volume `api-state` |

So saving an application and reporting an outdated rule work, and a scheme file cannot be changed by the app. The volume keeps the data when the container restarts or is rebuilt. Read it with `docker compose exec api cat /app/state/tracker.json`. Without Docker, both paths default to `data/`, as before.

## Run the tests

```bash
pip install -r requirements-dev.txt
python -m pytest -q
```

## Logs

The API writes one JSON line per request to stdout, with `request_id`, `method`, `path`, `status` and `duration_ms`. Every response carries the same id in the `X-Request-ID` header. An unhandled error returns HTTP 500 with that id, so a bug report can be matched to a log line. Health checks are not logged. Set `LOG_LEVEL` to change the level.

## Code quality

GitHub Actions runs these checks on every push and pull request (`.github/workflows/ci.yml`): `ruff`, `black --check`, `mypy`, `pytest` with coverage, and the frontend build.

```bash
pip install -r requirements-dev.txt
ruff check .
black .
mypy engine api reminders
pre-commit install   # optional: run the hooks on every commit
```

Every scheme file is checked against the Pydantic model in `engine/schema.py` at load time and in `tests/test_schema.py`. An edit to `data/schemes/*.yaml` takes effect on the next API call, with no restart.

## Limitations

We state these on purpose.

- 14 of 31 schemes have no machine-readable rules. They are shown, but not scored.
- Scheme names, benefits, steps and document lists stay in English, because they come from the dataset. Everything the engine and the interface write is translated. The results screen says this in the chosen language.
- Voice input uses the browser Web Speech API. It works in Chrome and Edge, needs an internet connection, and gives moderate accuracy for Telugu and Hindi. See `docs/VOICE_INPUT_REPORT.md`.
- Reminders are a calendar file, not a push, email or SMS message.
- The tracker has no login. It is a demo store, not a production one.
- Only Andhra Pradesh is supported.

## Contributing

Read `CONTRIBUTING.md`. It covers setup, the checks, how to add a scheme, the three language files and the wording rules.

## License

MIT. See `LICENSE`.
