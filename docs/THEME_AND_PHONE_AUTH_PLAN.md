# Theme and phone OTP login plan

Status: plan only. Nothing here is implemented yet.

This plan covers two changes:

1. Move the UI to the "civic paper" theme in the two reference images.
2. Add login with a phone number and a one-time code (OTP), so the saved
   applications belong to a real person.

The rule engine, the guardrails and the scheme files do not change.

## 1. The theme

### What the reference images show

- A dark charcoal page frame with a fine dot grid. The app sits inside a large
  ivory "paper" panel with rounded corners.
- Warm cream paper, deep ink text and one strong accent: royal purple.
- Serif display headings ("Claim What's Yours") with a clean sans-serif body.
- Pill buttons and pill chips. Primary is solid purple; secondary is a light
  outline on cream.
- A rose warning strip for the "Do not enter Aadhaar, PAN or bank details" note.
- A header with a small shield mark, the title, the line "Free public schemes
  guide · No middlemen" and a "My Applications" pill on the right.
- Language picker as a circular arc of language chips over an etched drawing
  of the Parliament building. The active language is a solid purple pill.
- Screen one: a centred hero with the language arc and a "Continue" button.
- Screen two: one page. Left side: hero text and the language arc. Right side:
  a card marked "01 Describe your situation" with a state pill, quick-start
  chips, a text area with a "Speak now" pill inside, the warning strip and a
  full-width "CHECK SCHEMES" button.

### Design tokens (suggested)

| Token | Value | Use |
| --- | --- | --- |
| frame | `#14141A` | outer page, dot grid `#2A2A33` |
| paper | `#FBF7F1` | main panel |
| card | `#FFFCF8` | inner cards, border `#E8E0E4` |
| ink | `#1C1A1F` | headings and body |
| muted | `#6B6470` | helper text |
| purple | `#5B2A86` | primary buttons, active language |
| purple-dark | `#431D66` | hover |
| lilac | `#F0E7F7` | field fill, chips, soft badges |
| rose | `#FBE3E0` bg / `#8A2B22` text | safety warning strip |

These go into CSS variables in `app/src/styles.css`, and the Tailwind theme
reads them. One place to change colour later.

### Fonts

- Display: Fraunces or Playfair Display (both free, SIL Open Font License).
- Body: Inter (free, SIL OFL).
- Telugu and Hindi headings need their own glyphs. Use Noto Serif Telugu and
  Noto Serif Devanagari as fallbacks, also free.
- Host the font files in the app (`app/public/fonts/`) so the UI does not
  depend on an outside font service. Use `font-display: swap`.
- Keep the body sans-serif. The serif is only for headings and numbers.

### The Parliament drawing

The images are mock-ups. Do not copy their pixels. Use either:

- a public-domain or freely licensed photo of the new Parliament building
  from Wikimedia Commons, with the licence and credit recorded in the repo and
  shown in the footer, treated to a sepia etching look with CSS filters, or
- a simple original SVG etching made for this project.

Mark it as decoration (`alt=""`, `aria-hidden="true"`). It must not hide text
or controls, and it must not slow the first load.

### Screen structure after the change

- One page with two visual states, as in the images:
  - Start: centred hero, language arc, "Continue".
  - Main: hero on the left, input card on the right.
- On phone widths the arc becomes a row of chips and the two columns stack.
- Language arc: the two small round arrow buttons rotate the arc. All language
  chips are also normal buttons in the tab order. The active chip is marked
  `aria-pressed`.
- The voice feature keeps its Start and Stop buttons and the 3D orb. Recolour
  the orb from blue-violet to the theme purple so it matches.
- The warning strip keeps its wording in all three languages. It stays visible,
  not hidden behind a tooltip.
- Results, scheme detail, My Applications and the error banner get the same
  paper and purple styling.

### What the mock shows that the app does not have

The mock shows Tamil and Bangla, a "Select State" control, and a
"Women & Family" quick-start chip. Today the app has English, Telugu and Hindi,
schemes for Andhra Pradesh only, and three samples (student, farmer, daily
wage). Decide one of these for each:

- show only the three supported languages and hide the rest, or
- add Tamil and Bangla (needs full translation of every UI string and samples).

For the state: either keep Andhra Pradesh fixed as a small label, or build
state selection in a later phase (the scheme data is the limit, not the UI).

Recommendation: show only what works. A visible button that does nothing hurts
trust more than a missing language chip.

## 2. Phone login with OTP

### Goals

- A user can log in with a phone number and a one-time SMS code.
- Saved applications, reminders and the calendar file belong to the logged-in
  phone account, not to a random browser id.
- The core flow (describe your situation, see schemes) stays usable without
  login. The app asks for a phone only when the user wants to save or view
  applications. This keeps the tool open to people who will not share a number.
- The only personal detail we store is the phone number. No Aadhaar, no name,
  no email, no date of birth. This keeps the existing guardrails.

### User flow

1. User finishes the scheme check and sees results (no login yet).
2. User taps "Save to My Applications".
3. Login sheet opens, styled in the new theme:
   - Step 1: enter a 10-digit mobile number with a fixed `+91` prefix
     (`inputMode="numeric"`, `autocomplete="tel"`). One line explains why:
     "We send one code by SMS. We never ask for Aadhaar."
   - Step 2: enter the 6-digit code in six boxes. "Resend code" is disabled
     for 30 seconds. "Change number" goes back to step 1.
   - On success the sheet closes and the entry is saved.
4. The "My Applications" pill in the header shows the app when logged in, and
   opens the login sheet when logged out.
5. Inside My Applications, the header shows the masked number
   (`+91 •••••• 1234`) and a "Sign out" button.

### API changes

New endpoints:

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/otp/request` | start login: body `{phone}` |
| POST | `/api/auth/otp/verify` | check code: body `{phone, code}` |
| POST | `/api/auth/logout` | end the session |
| GET | `/api/auth/me` | current user, or 401 |
| DELETE | `/api/auth/account` | delete the account and its saved data |

Changed endpoints: `/api/tracker`, `/api/tracker/{user_id}`,
`/api/reminders/ics` drop the `user_id` from the URL or body and read the
logged-in user from the session. The old anonymous browser id stops being an
identity.

### Data model (new tables)

Use SQLite through the Python standard library `sqlite3`. No new dependency,
one file, works on one machine. Move to PostgreSQL when the app runs on more
than one machine, as the security plan already says.

- `users`: id, phone (unique, normalised to `+91XXXXXXXXXX`), created_at,
  last_login_at.
- `otp_codes`: id, phone, code_hash, expires_at, attempts, used_at,
  created_at.
- `sessions`: id, token_hash, user_id, expires_at, created_at, last_seen_at.
- `trackers`: user_id, scheme_id, status, application_id, applied_on,
  updated_at, unique on (user_id, scheme_id). This replaces `tracker.json`.

### Security rules for the code (hand-written, no extra dependency)

- Code: 6 random digits from a secure random source.
- Store only a keyed hash (HMAC with a server secret) of the code, never the
  code itself.
- Valid for 5 minutes. Single use. At most 5 wrong tries, then it is dead.
- Compare codes in constant time.
- Sending: one code per phone per 60 seconds, at most 5 per hour and 10 per
  day per phone. Per IP: at most 20 requests per hour, plus the nginx rate
  limit from the security plan.
- The request endpoint always answers the same way ("If the number is valid, a
  code has been sent") so it does not reveal which numbers have accounts.
- The code is never written to logs, never in a response body, and never in
  the browser storage.
- Numbers are masked in logs (`+91••••••1234`). The request logger already
  skips bodies.

### Sessions

- On a correct code, create a random 256-bit session token. Store only its
  hash in `sessions`.
- Send it as a cookie: `HttpOnly`, `SameSite=Lax`, `Secure` when served over
  HTTPS (needs the TLS step from the security plan), path `/`.
- Life: 30 days, extended on use. Sign out deletes the row and clears the
  cookie.
- State-changing requests check the `Origin` header. `SameSite=Lax` already
  blocks cross-site POST cookies.
- A session is not needed for `/api/analyze`, `/api/answers`, `/api/schemes`,
  `/api/meta` or `/api/health`.

### Sending the SMS (the free-resource limit)

An SMS gateway is the one part that costs money beyond a small free quota.
India also requires SMS senders to register on the DLT portal before
commercial SMS is delivered, and that takes days.

Plan:

1. Build a small sender interface with two drivers:
   - `dev`: prints the code to the server console only. Only enabled when
     `AUTH_DEV_MODE=1` and only for local runs and the hackathon demo. The UI
     shows a "demo code" hint only in that mode.
   - `sms`: one chosen provider for real use.
2. For real launch, pick one provider and check its current free quota:
   - Firebase Phone Auth (Google): has a free monthly verification quota,
     handles delivery, abuse checks and reCAPTCHA, and returns a token the
     backend can verify over HTTPS with `httpx` (already a dependency). Least
     custom code, but adds a Google dependency.
   - An Indian gateway (MSG91, Fast2SMS and similar) or Twilio: direct SMS,
     needs DLT registration and a paid plan after the trial.
3. Set these in `.env` (placeholders in `.env.example`):
   `AUTH_MODE=off|dev|sms`, `AUTH_CODE_SECRET`, `AUTH_PROVIDER`,
   provider keys, `AUTH_SESSION_DAYS=30`.

If the provider is not chosen yet, the app can ship with `AUTH_MODE=dev` for
the demo and real SMS can be switched on later without UI changes.

### Moving the old anonymous data

Today a random id in browser storage owns the tracker. On first login:

- If that browser has saved applications, show one line: "Import N saved
  applications from this device?" If yes, the server moves those entries to
  the account. If no, they stay where they are.
- Nothing is imported silently.

### Privacy

- Phone numbers are personal data. State in simple words in the login sheet
  what is stored and why.
- The user can delete the account and all saved entries from My Applications.
  This also clears the session.
- Export (the `.ics` file) still works for the logged-in user only.

## 3. UI work for the login

- New `LoginSheet.jsx` with the two steps, the resend timer and clear error
  messages for: wrong number, wrong code, code expired, too many tries, too
  many requests, SMS failed.
- All new text goes into `en`, `te` and `hi` in `app/src/i18n.js`. The parity
  test must pass.
- `api.js` sends the cookie (`credentials: 'same-origin'`) and handles `401`
  by opening the login sheet.
- On Android Chrome, add WebOTP autofill (`autocomplete="one-time-code"`).
  It is free and needs a matching SMS format from the provider.

## 4. Order of work

1. Theme foundation: tokens, fonts, page frame, header, language arc and
   drawing. No logic change. Build and tests stay green.
2. Restyle the input card, warning strip, voice orb, results, detail,
   applications and error banner. Check desktop and phone widths.
3. Backend: SQLite tables, config, `dev` sender, five auth endpoints, session
   dependency, tracker and reminder endpoints read the session. New tests for
   expiry, wrong tries, rate limits, single use, cookie flags and access to
   another user's tracker.
4. Frontend: login sheet, account pill, save flow, import old entries, i18n
   strings.
5. Hardening: set `Secure` cookies with TLS from the security plan, pick the
   SMS provider, delete-account test, README update.

Each step keeps the rule engine, the guardrails and the 100% passing test suite
as they are. New dependencies: none for the theme. For login, only the SMS
provider (if not Firebase) and the existing `httpx`.

## 5. Risks

- SMS cost and DLT registration delay. Mitigation: `dev` mode now, provider
  later.
- SMS pumping (bots that trigger many codes to expensive numbers). Mitigation:
  per-phone and per-IP limits, provider-side fraud controls.
- Login friction. Mitigation: login is optional and comes after the result.
- Phone as the only factor can be lost or shared. That is accepted for a
  hackathon build; the app stores no money or IDs.
- Phone number privacy. Mitigation: masked display, no logging, delete
  account.

## 6. For your review

Pick or change these before work starts:

1. Login timing: after results, on "Save to My Applications" (recommended), or
   at the start?
2. SMS path: `dev` mode for the demo and choose a provider later
   (recommended), Firebase Phone Auth, or an Indian gateway?
3. Languages: show only en/te/hi (recommended), or add Tamil and Bangla as
   the mock shows?
4. State: keep Andhra Pradesh fixed (recommended), or add a state selector?
5. Drawing: licensed photo with credit (recommended), or an original SVG?
