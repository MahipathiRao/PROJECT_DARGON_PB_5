# Architecture

This page shows how the parts fit together, what happens during one request, and where each kind of file lives.

The tool has two big ideas:

1. **The rule engine is the only source of truth.** It is plain Python. There is no language model in the matching path. The same profile always gives the same answer.
2. **Rules are data, not code.** Each scheme is one YAML file. A non-programmer can edit it.

## Diagram

```mermaid
flowchart TD
    U[User] -->|types a situation| W[React + Vite UI<br/>app/src]
    W -->|POST /api/analyze| A[FastAPI<br/>api/main.py]
    A --> L[Request log<br/>api/logging_config.py]
    A --> M[Rule engine<br/>engine/match.py]

    M --> G[Guardrails<br/>engine/guardrails.py<br/>mask numbers, check wording]
    M --> E[Profile extractor<br/>engine/extract_profile.py]
    E --> G
    M --> S[Scheme cache<br/>loads every file once,<br/>reloads when a file changes]
    S --> D[(DATA_DIR/schemes/*.yaml<br/>31 scheme files<br/>read only)]
    M --> T[Text catalogs<br/>engine/i18n/en, te, hi.json]

    A --> R[Tracker and reminders<br/>reminders/reminders.py]
    R --> ST[(STATE_DIR/tracker.json<br/>STATE_DIR/outdated_reports.jsonl<br/>writable)]
    R --> D

    M -->|schemes, verdicts, reasons,<br/>questions, source lines| W

    subgraph UI text
        W --> UI[app/src/i18n.js<br/>en, te, hi]
    end

    subgraph Checks
        C1[engine/schema.py<br/>Pydantic model]
        C2[tests/]
    end
    C1 -. validates every load .-> S
    C2 -. runs .-> C1
```

## The parts

| Part | Folder | What it does |
|---|---|---|
| User interface | `app/src` | One page. The user types a situation, checks the result, opens a scheme, saves an application. |
| API | `api/` | FastAPI app. It connects the UI to the engine. It adds a request id to each request and writes one JSON log line. |
| Rule engine | `engine/match.py` | Reads the profile, checks each rule, and returns a verdict with reasons. |
| Profile extractor | `engine/extract_profile.py` | Finds fields in free text: age, income, category, occupation and others. It uses regex and keywords only. It runs offline. |
| Guardrails | `engine/guardrails.py` | Masks Aadhaar, PAN and bank-like numbers before any matching. Blocks risky words such as "guaranteed" and "pre-qualified". |
| Schema | `engine/schema.py` | Pydantic model for a scheme file. Bad data fails at load time, not at demo time. |
| Tracker and reminders | `reminders/reminders.py` | Saves applications. Makes deadline and follow-up reminders. Exports a `.ics` file. |
| Data | `data/schemes/*.yaml` | 31 scheme files. 11 converted, 6 partial, 14 not structurable. 23 rules in all. |
| State | `state/` or `data/` | Files the app writes. Never mixed with the scheme files in Docker. |

## Request flow, in plain words

The main path is `POST /api/analyze`. It has seven steps.

1. **The UI sends the text.** The browser sends the user's sentence and the language code (`en`, `te` or `hi`).
2. **The API gives the request an id.** The middleware makes a short id. It times the request. It answers with the same id in the `X-Request-ID` header. It writes one JSON log line.
3. **The guardrails mask numbers.** Any string that looks like an Aadhaar, PAN or bank number is replaced before the engine reads it. A warning goes into the result if this happened.
4. **The extractor builds a profile.** It finds only the fields it can see in the text. It does not guess. A field with no match stays empty.
5. **The engine scores each scheme.** Each scheme gets a relevance score from keyword groups. Each rule gets `PASS`, `UNVERIFIED` or `FAIL`. The verdict follows from the rules:
   - Any `FAIL` gives `not_eligible`.
   - Any `UNVERIFIED` gives `possibly_eligible`.
   - All `PASS` with no open condition gives `likely_eligible`.
   - A scheme with no rules always gets `needs_verification`.
6. **The engine adds sources and questions.** Every reason carries a `source` object: official page, rule basis, date last checked and who checked it. Fields that the rules need but the profile lacks become questions with a text in the chosen language.
7. **The wording check runs last.** All text the engine wrote is checked against the blocked word list. Risky text raises an error, so it never reaches the user.

The result goes back to the UI. The UI shows the schemes, the reasons, the source line under each reason, and the follow-up questions. If the user answers a question, the UI sends `POST /api/answers` with the same profile and the new answers. The engine runs the same steps again and adds the language.

Two more paths write files:

- `POST /api/tracker` checks the entry, then writes `tracker.json`. One entry per user and scheme. A second save for the same pair replaces the first.
- `POST /api/report-outdated` appends one line to `outdated_reports.jsonl`. It never changes a scheme file.

`GET /api/tracker/{user_id}` reads the entries and builds the reminders. `GET /api/reminders/ics` sends those reminders as a calendar file. `GET /api/meta` reads the data folder and returns the counts, the date range of `last_verified` and the language list.

## Where the files sit

### Rule data

```
data/
  schemes/
    <scheme_id>.yaml      one file per scheme, read only
  rule_overrides.yaml     curated rules for schemes the extractor could not parse
  verification_log.csv    who checked which scheme, and when
```

Each YAML file holds the rules, the official link, `last_verified`, the documents and the steps. The engine caches the parsed files. The cache key is the name, change time and size of each file. An edit takes effect on the next API call, with no restart.

`engine/schema.py` validates every file at load time and again in `tests/test_schema.py`. A typo in a key, a bad date or an unknown profile field stops the app with a clear error.

### The state folder

`config.py` sets the two folders from the environment:

| Setting | Default | Holds | In Compose |
|---|---|---|---|
| `DATA_DIR` | `data/` | The scheme files. Read only. | `./data` mounted at `/app/data:ro` |
| `STATE_DIR` | same as `DATA_DIR` | `tracker.json` and `outdated_reports.jsonl`. Written by the API. | named volume `api-state` at `/app/state` |

The files in `STATE_DIR` are:

- `tracker.json` — all saved applications, as one JSON list. There is no database and no login.
- `outdated_reports.jsonl` — one JSON line per report from a user. Append only.

This split keeps the rule files safe. In Docker the app runs as user 10001 and can write only to the volume. A bug in the app cannot change a scheme file.

### The language files

```
engine/i18n/
  en.json    engine text: disclaimer, verdicts, questions, explanations, value names
  te.json
  hi.json
app/src/i18n.js   interface text: buttons, labels, notes, plus field and option names
```

Two places, on purpose.

- `engine/i18n/*.json` holds the text the engine writes. `engine/i18n.py` loads one file, falls back to English, then falls back to the key. The chosen language also travels in the response, so the UI can label the result.
- `app/src/i18n.js` holds the text the browser writes.

Scheme text — name, benefit, steps and documents — stays in English. It comes from the dataset and is official wording. The UI says this in the chosen language.

A test checks that `en`, `te` and `hi` have the same keys. A missing key fails the build.

## Checks

- `engine/schema.py` validates each scheme file.
- `engine/guardrails.py` blocks risky words in the text the engine writes.
- `.github/workflows/ci.yml` runs `ruff`, `black --check`, `mypy`, `pytest` with coverage, and the frontend build on every push and pull request.

## What is not here

- No language model and no external service in the matching path. The engine needs no network.
- No database. The tracker is a JSON file, for a demo.
- No login. The user id comes from the browser.
- No push, email or SMS reminder. The user downloads a `.ics` file.

These limits are in the README too. We state them on purpose.
