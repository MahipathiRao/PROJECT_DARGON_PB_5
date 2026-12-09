# Contributing

Thanks for helping. This project has one rule above all others: never tell a person that they are eligible. The tool shows **likely** eligibility and always shows the rule and its source.

## Set up

```bash
pip install -r requirements-dev.txt
pre-commit install          # optional, runs the hooks on each commit
cd app && npm install
```

Run the API with `uvicorn api.main:app --reload --port 8000`. Run the UI with `npm run dev` in `app/`. The dev server sends `/api` to port 8000.

## Checks before a pull request

```bash
ruff check .
black --check .
mypy engine api reminders
pytest
cd app && npm run build
```

CI runs the same commands on every push.

## Add or change a scheme

1. Copy an existing file in `data/schemes/` and keep the same keys.
2. Set `official_source` to the official page and `last_verified` to the date the rules were checked.
3. Add a row to `data/verification_log.csv` with the same date.
4. Run `pytest tests/test_schema.py`. The schema in `engine/schema.py` rejects unknown keys, bad dates and unknown profile fields.
5. If you add a rule field, add it to `PROFILE_FIELDS` in `engine/schema.py` and to the question text in `engine/i18n/*.json`.

Rules must be checkable. If a rule needs a document or a field visit, put it in `unresolved_conditions` and set `rule_conversion_status: partial`.

## Text and language

- Every string the engine or the interface writes goes in the three files `engine/i18n/en.json`, `te.json`, `hi.json` and in `app/src/i18n.js`. All three must have the same keys; a test fails if one is missing.
- Do not write "guaranteed", "pre-qualified", "approved", "assured", "entitled" or "confirmed eligible". `engine/guardrails.py` blocks these words and a test checks it.

## Privacy

- Never collect Aadhaar, PAN, bank numbers or OTPs.
- Details that look like these numbers are masked before matching. Keep it that way.
- Use sample profiles in `tests/sample_profiles/` only. Do not commit real user data.

## Commits

Short, plain messages in the imperative: `fix: keep the language on the answers step`. One change per commit. Say why in the body.

## Licence

By contributing you agree that your work is released under the MIT licence in `LICENSE`.
