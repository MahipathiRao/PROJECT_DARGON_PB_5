# Claim What's Yours — Project Audit and Upgrade Roadmap

Problem Statement 5 | Citizens and Public Services | ACE Builders Hackathon 2026
Audit date: 2026-12-09
Auditor: Freebuff (Buffy)

---

## 1. Purpose

This report answers one question: **what must change to turn this working prototype into a project that looks and behaves like professional software?**

It has four parts:

1. What the problem statement asks for.
2. What the project has now. Every claim below was checked in the code or by running a command.
3. The gaps, sorted by risk.
4. A step-by-step plan with free tools, time estimates and commands.

---

## 2. What the problem statement asks for

| # | Requirement | Exact wording from the brief |
|---|---|---|
| R1 | Plain-language AI tool, regional language, not a long form | "An AI tool in simple, plain-language, in regional language if you can, not a long form" |
| R2 | Eligibility matching with reasons | "Eligibility matching that shows its reasoning: which schemes it matches, and why" |
| R3 | Personal document checklist and step-by-step guide | "A personalised document checklist and a step-by-step guide to applying" |
| R4 | Deadline reminders and application tracking | "Deadline reminders and application tracking, so nothing lapses" |
| R5 | Traceability | "Every recommendation must be traceable to the official rules, with the date it was last verified" |
| G1 | No false promises | "lightly-eligible", never "pre-qualified" |
| G2 | No sensitive IDs | "must not collect Aadhaar numbers or other sensitive ID details" |
| G3 | Public data only, editable rules | "Use only publicly available information, store scheme rules as editable data because they change often" |
| G4 | Sample profiles only | "test only with sample profiles" |

---

## 3. What the project has now (verified)

### 3.1 Structure

```
api/main.py            FastAPI app, 8 endpoints
engine/                match.py, extract_profile.py, guardrails.py, checklist.py, stt.py
reminders/reminders.py Tracker JSON store, reminder engine, .ics export
data/schemes/*.yaml    31 scheme files (editable data — good)
data/rule_overrides.yaml  Curated rules for schemes the extractor could not parse
scripts/extract_schemes.py  XLSX -> YAML ETL, stdlib only
tests/test_matching.py 19 tests, 6 sample profiles
app/                   React 18 + Vite + Tailwind, 8 components
scratch/               criteria_report.md, validation_report.md, validate_engine.py
```

### 3.2 Checks I ran

| Check | Command | Result |
|---|---|---|
| Python tests | `python -m pytest -q` | **19 passed**, 1 warning |
| Engine validation | `scratch/validate_engine.py` (recorded) | **41 PASS, 0 FAIL** |
| Frontend build | `npm run build` in `app/` | **OK**, 160.71 kB JS (51.39 kB gzip) |
| Scheme data | `ls data/schemes/*.yaml` | **31 files** |
| Rule coverage | `scratch/validation_report.md` | 11 converted, 4 partial, 16 not_structurable |
| `last_verified` | `grep -h last_verified data/schemes/*.yaml` | **null in all 31 files** |
| Repo hygiene | `git ls-files` | **3625 tracked files, 3518 of them in `node_modules`** |

### 3.3 What is genuinely good

These are real strengths. Keep them.

- **The data is separated from the code.** Scheme rules live in YAML. This matches G3 and is the single best design decision in the project.
- **The rule engine is honest.** It returns `PASS` / `UNVERIFIED` / `FAIL` per rule, and a scheme with no machine rules can never be `likely_eligible`. That is exactly the guardrail the brief asks for.
- **The ETL is reproducible.** `scripts/extract_schemes.py` rebuilds the YAML from the workbook with the standard library only, and it validates its own output.
- **The guardrails exist in code, not only in a prompt.** `mask_sensitive()` removes Aadhaar, PAN and bank-like numbers before any processing. `check_wording()` blocks the word "guaranteed".
- **The UI is built for the target user.** Large tap targets (`min-h-[3rem]`), plain words, a visible "do not enter Aadhaar" warning, and a footer notice.
- **Tests exist and they test behaviour, not implementation.** 19 tests cover masking, extraction, verdicts, tracker validation, .ics format and the API.
- **The tracker and reminder engine work.** Status upsert, 30-day follow-up rule, and a valid RFC 5545 calendar export.

---

## 4. Gap analysis against the problem statement

| Req | Status | Evidence | What to do |
|---|---|---|---|
| R1 plain language, no long form | **Partial** | Free-text box works. But `extract_profile(text, language)` accepts `language` and **never uses it**. Every output string is English. The Telugu/Hindi selector changes nothing in the result. | Add a real language layer (see P1-5). |
| R1 regional language | **Not met** | No translation of scheme names, benefits, steps, reasons or questions. | Same as above. |
| R1 voice | **Not met** | `engine/stt.py` raises `NotImplementedError`. The UI shows a "Speak instead" button that always fails with 501. | Implement with the free browser Web Speech API, or remove the button. |
| R2 reasoning | **Met** | Each result carries `reasons[]` with `result`, `text` and `explanation`. The UI shows `[PASS]` / `[UNVERIFIED]` / `[FAIL]` badges. | Add the rule's source line next to each reason (see R5). |
| R3 checklist and steps | **Partial** | `build_checklist()` returns documents and numbered steps. But the steps are generated from one template in the ETL: "Gather the documents listed above / Apply: … / Note the application ID". They are not personalised and not scheme-specific. | Write real steps per scheme, or generate them from `where_to_apply` + `documents` with better templates. |
| R3 personalisation | **Partial** | The checklist is the same for every user of a scheme. It does not change with the user's profile. | Mark documents the user already has (ration card, bank account) as "you have this". |
| R4 reminders | **Partial** | `.ics` download and an in-app list. No push, email or SMS. Reminders only appear inside a scheme detail screen. | Add a "My applications" dashboard and one free notification channel. |
| R4 tracking | **Partial** | Tracker works per scheme. There is **no screen that lists all tracked applications**. | Add the dashboard screen. |
| R5 traceability | **Not met — highest risk** | `last_verified` is `null` in **all 31** scheme files. `data/verification_log.csv` has an empty `verified_date` column. The UI prints "Last verified: not recorded". | Fill the dates. Add a test that fails on a null date. |
| G1 no "pre-qualified" | **Partial** | `FORBIDDEN_WORDS = ["guaranteed"]` only. "pre-qualified", "approved", "assured", "entitled" are not blocked. | Extend the list and the test. |
| G2 no sensitive IDs | **Met** | `mask_sensitive()` runs before extraction and before matching. Warning shown to the user. | Add a test for a 12-digit number with spaces and for a PAN. |
| G3 editable rules | **Met, with a flaw** | YAML files are the source of truth. But `load_schemes()` is `@lru_cache(maxsize=1)`, so an edit needs a **server restart**. | Add mtime-based cache invalidation. |
| G4 sample profiles | **Met** | 6 profiles in `tests/sample_profiles/`. | Add 2–3 edge cases: out-of-state, missing income, conflicting rules. |

---

## 5. Engineering gaps (the "professional project" standard)

### 5.1 Repository hygiene — worst problem

| Problem | Evidence | Fix |
|---|---|---|
| No `.gitignore` at all | `cat .gitignore` → empty | Create it. |
| `node_modules` is committed | 3518 of 3625 tracked files | `git rm -r --cached app/node_modules` |
| Build output is committed | `app/dist/` is tracked | Remove from git. Build in CI. |
| Python bytecode is committed | 13 `__pycache__` files | Remove and ignore. |
| `.pytest_cache` in the tree | present | Ignore. |
| `README.md` is one line | `# PROJECT_DARGON_PB_5` | Write a real README (section 8). |
| No `LICENSE` | absent | Add MIT. Judges and collaborators look for it. |
| No CI | no `.github/` | Add GitHub Actions (free for public repos). |
| No linter or formatter | no `ruff`, `black`, `eslint`, `prettier` config | Add `ruff` + `prettier`. |
| No type checking | no `mypy`/`pyright` | Add `mypy` on `engine/` and `api/`. |
| Stray empty file named `doc` | 0 bytes at the project root | Delete it. Use `docs/`. |
| Two commits, no convention | `Initial commit`, `Initial project setup` | Use `feat:`, `fix:`, `docs:` prefixes from now on. |

A reviewer who opens this repository sees 3518 dependency files and a one-line README. That reads as "student project" before they read a single line of code. **This is the cheapest, highest-impact fix in the whole list.**

### 5.2 Dependencies

`requirements.txt` has no version pins and pulls in a large, unused stack:

```
torch  torchaudio  transformers  sentencepiece  soundfile  huggingface_hub
```

No module imports any of these. `engine/stt.py` does not use them. On a fresh machine this is a multi-gigabyte download for zero function.

**Fix:** delete the six unused packages, pin every remaining version, and split into `requirements.txt` (runtime) and `requirements-dev.txt` (pytest, ruff, mypy).

### 5.3 Configuration

- `.env.example` starts with the line `[TEMPLATE]`. That is not valid dotenv syntax and will break any loader.
- It names `GEMINI_API_KEY` and `GEMINI_STT_MODEL`. **No code reads either variable.** `stt.py` reads `STT_PROVIDER` instead.
- Nothing loads a `.env` file. `python-dotenv` is not installed and not called.

**Fix:** make `.env.example` match the variables the code actually reads, or delete it until a real key is needed.

### 5.4 Dead code

- `app/src/components/Questions.jsx` — not imported anywhere. `App.jsx` uses `ProfilePanel` instead.
- `app/src/components/Describe.jsx` — not imported anywhere. `App.jsx` uses `Input` instead.
- `data/profile_schema.json` — a stub: `{"properties": {}, "additionalProperties": false}`. It would reject every field. Nothing loads it.
- `relevance(scheme, text_lower, profile=None)` — the `profile` argument is accepted and never used.
- CSS classes `.questions` and `.describe` in `styles.css` belong to the dead components.

**Fix:** delete the dead files, or wire them in. Do not leave both.

### 5.5 Security and privacy

| Issue | Detail | Fix |
|---|---|---|
| Tracker has no authentication | `GET /api/tracker/{user_id}` returns any user's entries. `user_id` is a UUID kept in `localStorage`. Anyone who learns an id can read that person's applications. | Document the limit. For the demo, add a random secret token per browser and check it. |
| Tracker writes are not atomic | `load_tracker()` → modify → `save_tracker()` with no lock. Two requests can lose an entry. | Add a `threading.Lock` around the read-modify-write. |
| CORS is hard-coded | `allow_origins=["http://localhost:5173"]` | Read from an env var. |
| No rate limiting | `/api/analyze` is open | Add a simple in-memory limit, or note it as out of scope. |
| `BANK_PATTERN = \b\d{9,18}\b` | Also masks 10-digit phone numbers | Acceptable, but say so in a comment. |

### 5.6 Reliability and operations

- No structured logging. Errors are invisible in production.
- No request id, no global error handler, no `/api/meta` endpoint.
- `load_schemes()` caches forever. Rule edits need a restart, which contradicts G3.
- No scheme YAML schema check at load time. A malformed file breaks the app at runtime, not at build time.
- No Dockerfile, no deploy config, no health check beyond a static `{"status": "ok"}`.
- No API version prefix (`/api/v1`).

### 5.7 Testing

- 19 tests, no coverage number. Add `pytest-cov` and set a floor.
- No test for the ETL script (`scripts/extract_schemes.py`).
- No test that `last_verified` is present. This is why the null dates went unnoticed.
- No frontend tests. Acceptable for a hackathon, but add at least one smoke test if time allows.
- No CI, so the tests only run when someone remembers.

---

## 6. The plan

### P0 — do before the demo (about 1 day)

| # | Task | Why | Time |
|---|---|---|---|
| P0-1 | Add `.gitignore`, untrack `node_modules`, `dist`, `__pycache__`, `.pytest_cache` | Turns 3625 files into about 90. Biggest visual win. | 20 min |
| P0-2 | Fill `last_verified` for all 31 schemes and the `verified_date` column in `verification_log.csv` | R5 is a hard requirement and is currently **not met**. | 60 min |
| P0-3 | Add a test that fails when any scheme has a null `last_verified` | Stops the problem from coming back. | 10 min |
| P0-4 | Add "pre-qualified", "approved", "assured", "entitled", "confirmed eligible" to `FORBIDDEN_WORDS` and to the wording test | G1 says "never pre-qualified". The code does not enforce it. | 15 min |
| P0-5 | Write a real `README.md` (section 8) | First thing a judge reads. | 45 min |
| P0-6 | Delete dead files: `Questions.jsx`, `Describe.jsx`, the empty `profile_schema.json` stub, the empty `doc` file | Removes confusion. | 10 min |
| P0-7 | Fix `requirements.txt`: remove torch and friends, pin versions | A judge who runs `pip install -r requirements.txt` waits 10 minutes for nothing. | 15 min |
| P0-8 | Fix or delete `.env.example` | It is currently invalid and misleading. | 5 min |
| P0-9 | Add a "My applications" dashboard screen that lists all tracked schemes and their reminders | R4 says "application tracking". Today it is hidden inside one scheme. | 90 min |

**Commands for P0-1:**

```bash
cd /d/PROJECT_DARGON_PB_5
cat > .gitignore <<'EOF'
# Python
__pycache__/
*.py[cod]
.pytest_cache/
.venv/
venv/
.env

# Node
node_modules/
app/dist/
*.log

# OS / editor
.DS_Store
Thumbs.db
.vscode/
EOF
git rm -r --cached app/node_modules app/dist .pytest_cache > /dev/null
git rm -r --cached $(git ls-files | grep __pycache__) > /dev/null
git add .gitignore
git commit -m "chore: add .gitignore and untrack build artifacts and dependencies"
```

### P1 — the "professional" layer (2–3 days)

| # | Task | Why |
|---|---|---|
| P1-1 | Add GitHub Actions CI: `ruff check`, `mypy engine api`, `pytest --cov`, `npm run build` | Every professional repo has this. Free for public repos. |
| P1-2 | Add `ruff` + `black` + `pre-commit` | Consistent code, no style arguments. |
| P1-3 | Add a Pydantic model for a scheme file and validate all 31 YAML files on load and in a test | Bad data fails at test time, not at demo time. |
| P1-4 | Replace `@lru_cache` with an mtime check so rule edits apply without a restart | G3 says rules must stay editable. |
| P1-5 | Add a real language layer: `i18n/en.json`, `te.json`, `hi.json` for UI text, verdict labels, question text and step templates | R1 is the biggest unmet requirement. |
| P1-6 | Add a per-rule source line: rule text, source URL, last verified date, shown under each `[PASS]`/`[FAIL]` | Makes R5 visible, not just stored. |
| P1-7 | Add `GET /api/meta`: scheme count, converted/partial/not_structurable counts, oldest `last_verified` | Shows data quality to judges in one call. |
| P1-8 | Add structured logging and a global exception handler | Debuggable. |
| P1-9 | Add `Dockerfile` + `docker-compose.yml` | One command to run everything. |
| P1-10 | Deploy: API on Render free tier, frontend on Cloudflare Pages or Netlify free tier | A live link beats a local demo. |
| P1-11 | Add `LICENSE` (MIT), `CONTRIBUTING.md`, and `docs/ARCHITECTURE.md` with a Mermaid diagram | Standard open-source furniture. |

**CI file (P1-1), `.github/workflows/ci.yml`:**

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r requirements-dev.txt
      - run: ruff check .
      - run: mypy engine api
      - run: pytest --cov=engine --cov=api --cov-fail-under=70
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - run: npm ci
        working-directory: app
      - run: npm run build
        working-directory: app
```

### P2 — depth, if time remains (2 days)

| # | Task | Why |
|---|---|---|
| P2-1 | Voice input with the browser Web Speech API (`webkitSpeechRecognition`, `lang: 'te-IN'`) | Free, no key, no server. Removes the broken button. |
| P2-2 | One real reminder channel: email via Resend or Brevo free tier, or WhatsApp Cloud API free tier | R4 says "so nothing lapses". An `.ics` file is passive. |
| P2-3 | Personalised checklist: mark documents the user already has from their profile | R3 says "personalised". |
| P2-4 | Better steps: replace the 3-line template with real per-scheme steps | R3 quality. |
| P2-5 | Rank results by money value and deadline, not only by keyword score | "Rank schemes by impact and deadline urgency" is in your own prompt spec. |
| P2-6 | Add a "report outdated rule" button in the UI (the endpoint exists, nothing calls it) | Closes the loop on G3. |
| P2-7 | Add 3 edge-case sample profiles and a golden-output test | Proves the engine is stable. |
| P2-8 | Accessibility pass: `aria-live` on results, `lang` attributes, keyboard test | The target user may use a screen reader. |

---

## 7. Free resources that fit this project

| Need | Free option | Limit that matters |
|---|---|---|
| CI | GitHub Actions | Free for public repos |
| API hosting | Render free web service | Sleeps after 15 min idle; cold start ~30 s |
| Frontend hosting | Cloudflare Pages / Netlify / Vercel free | Plenty for a demo |
| Container | Docker Hub free | Public images only |
| Lint / format | ruff, black, prettier, eslint | Unlimited |
| Types | mypy, pyright | Unlimited |
| Coverage | pytest-cov + Codecov free for public repos | Unlimited |
| Voice to text | Browser Web Speech API | Chrome/Edge only; needs network |
| Translation | Gemini API free tier, or hand-written `i18n` JSON | Rate limited; JSON is safer for a demo |
| Email reminders | Resend (100/day), Brevo (300/day) | Needs a verified sender |
| Error tracking | Sentry free tier | 5k events/month |
| Uptime | UptimeRobot free | 50 monitors |

**Recommendation:** do not add an LLM to the matching path. The rule engine is deterministic, testable and honest. That is a strength. Use an LLM only for optional free-text translation or summarising, and keep the rule output as the source of truth.

---

## 8. README outline

A judge reads the README in 60 seconds. Give them these sections, in this order:

1. **One-line description** — "A plain-language tool that tells Andhra Pradesh citizens which government schemes they may qualify for, why, and how to apply."
2. **Live demo link** and 2 screenshots.
3. **The problem** — 3 sentences, from the brief.
4. **What it does** — 4 bullets that map to R1–R4.
5. **How the guardrails work** — the `PASS`/`UNVERIFIED`/`FAIL` model, the masking, the "never pre-qualified" rule. This is your differentiator.
6. **Architecture** — one Mermaid diagram: React → FastAPI → rule engine → YAML data.
7. **Data and provenance** — 31 schemes, source workbook, `last_verified` policy, `verification_log.csv`.
8. **Run it locally** — 4 commands, copy-paste ready.
9. **Run the tests** — one command, with the current count.
10. **Limitations** — say what does not work. Judges trust projects that admit limits.
11. **Team and license.**

---

## 9. Five-minute demo script

1. **0:00** — "Meet Lakshmi. She is 34, a daily-wage worker in Guntur, and she does not know she may qualify for four schemes." Show the problem slide.
2. **0:30** — Type her situation in plain words. Show the extracted profile chips.
3. **1:15** — Show one scheme card. Point at the `[PASS]` and `[UNVERIFIED]` lines. Say: "It shows its reasoning, rule by rule."
4. **2:00** — Answer one follow-up question. Show the verdict change from "Needs verification" to "Likely eligible".
5. **2:30** — Open the scheme. Tick two documents. Show the steps and the deadline.
6. **3:15** — Save the application. Show the dashboard and the `.ics` reminder.
7. **3:45** — Show the source URL and the last-verified date on the same card. Say: "Every claim traces to an official page and a date."
8. **4:15** — Show the guardrails: paste a fake Aadhaar number, show it masked. Say: "We never store IDs."
9. **4:40** — Close with the roadmap: regional language, voice, and the NGO distribution model.

---

## 10. Answers to the three questions in the brief

The brief asks three questions. Have these answers ready. They are worth marks.

**Q1. What makes a person eligible or not, when the rule detail is unclear?**
The engine never guesses. Each rule returns one of three states: `PASS` (the profile meets a stated rule), `FAIL` (the profile breaks a stated rule), or `UNVERIFIED` (the data does not state the rule, or the user has not told us the fact). A scheme becomes `likely_eligible` only when **every** rule passes and no unresolved condition remains. If any rule is `UNVERIFIED`, the scheme drops to "Needs verification" and the app asks the exact question needed. If a scheme has no machine-readable rules at all (16 of 31 today), it can never be `likely_eligible`. It is shown as "read the terms and conditions" with the official link.

**Q2. How does the product stay accurate when scheme rules change?**
Three layers. (a) Rules are data, not code: one YAML file per scheme, editable by a non-programmer. (b) Every file carries `official_source` and `last_verified`, and `data/verification_log.csv` records who checked what and when. (c) Users can press "report outdated" on any scheme, which writes to `data/outdated_reports.jsonl` for review. The next step is a monthly review job that flags any scheme older than 90 days.

**Q3. Who pays?**
Not the citizen. The natural buyers are (a) NGOs and CSR programmes that already run welfare camps and need a triage tool, (b) district-level service centres (MeeSeva-style) that want fewer wrong-form visits, and (c) state departments that want scheme uptake data. The product is cheap to run because matching is deterministic and needs no per-query LLM cost. A single free-tier server handles a district pilot.

---

## 11. Honest limits of the current build

State these in the pitch. They are not weaknesses if you name them first.

- 16 of 31 schemes have no machine-readable rules. They are shown, but not scored.
- `last_verified` is empty for all 31 schemes. This is the top fix.
- Output is English only. The language selector does not change the result.
- Voice input is not implemented.
- Reminders are a calendar file, not a notification.
- The tracker has no login. It is a demo store, not a production one.
- Only Andhra Pradesh is supported. `CHOICE_FIELDS["state"]` has one value.

---

## 12. Do this first

If you only have one evening before the demo, do these five things in this order:

1. `.gitignore` and untrack `node_modules` (P0-1). 20 minutes. Biggest visible change.
2. Fill `last_verified` for all 31 schemes (P0-2). 60 minutes. Removes a direct requirement failure.
3. Write the README (P0-5). 45 minutes. First impression.
4. Add the forbidden words and the null-date test (P0-3, P0-4). 25 minutes. Proves the guardrails are real.
5. Delete the dead files and fix `requirements.txt` (P0-6, P0-7). 25 minutes. Removes obvious sloppiness.

That is about three hours of work, and it moves the project from "working prototype" to "small professional codebase".
