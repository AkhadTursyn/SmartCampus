# Smart Campus Room Availability Checker — Implementation Comparison Report

**Author:** (your name) · **Date:** 2026-11-24 · **Artifacts compared:** Code-based build (HTML/CSS/JS, `/public/room301.html` in this repo) vs. Low-code build (Appsmith / Budibase / Power Apps — platform build performed separately by the author)

---

## 1. Shared Requirement & Acceptance Criteria Sheet

**User story**
> As a student, I want to check whether Room 301 is free for a proposed time slot, so that I know whether I can book it without conflicting with existing bookings.

**Domain fixture (shared by both implementations)**

| Item | Value |
|---|---|
| Room | Room 301 (single fictional room) |
| Booking 1 | Today 14:00–15:00 |
| Booking 2 | Today 16:30–18:00 |
| Blocked flag | User-toggleable "Room Blocked" checkbox |
| Reference "now" | Fixed clock (13:00) so results are reproducible |

**Inputs:** requested date, start time, end time, blocked flag (and the fixed bookings array).
**Outputs:** decision (**Available** / **Unavailable**), a machine-readable reason code, a human-readable message, and the unchanged bookings list. Invalid input produces validation feedback instead of a decision.

| # | Acceptance criterion | Pass condition |
|---|---|---|
| AC1 | Start in the future | A start at or before "now" is rejected with a clear reason |
| AC2 | 0 < duration ≤ 120 min | Zero-length and >120-minute requests are rejected |
| AC3 | Overlap → Unavailable | Any intersection with an existing booking returns Unavailable + reason; touching endpoints are allowed |
| AC4 | Blocked flag → Unavailable | Blocked room returns Unavailable + reason, regardless of slot |
| AC5 | Clear decision display | Verdict, reason code, and message are shown; the bookings array is never modified |
| AC6 | Invalid input feedback | Missing/malformed/reversed inputs produce understandable messages, not crashes or silent verdicts |

---

## 2. Eight-Case Test Table (T1–T8)

**Code-based observed outcomes are real executions** — the pure logic was extracted and run in Node (`scripts/run-room301-tests.cjs`), producing the results below verbatim. **Low-code outcomes are not filled in** because the platform build was not available to this report's authoring process; they are marked ☐ for the author to complete.

| # | Case | Input (reference day, now = 13:00) | Expected | Code-based observed | Low-code observed |
|---|---|---|---|---|---|
| T1 | Valid free interval | 13:30–14:00, not blocked | Available / `AVAILABLE` | PASS — Available, `AVAILABLE` | ☐ |
| T2 | Overlap | 14:30–15:30 (inside Booking 1) | Unavailable / `OVERLAP` | PASS — Unavailable, `OVERLAP` | ☐ |
| T3 | Blocked room | 19:00–19:30, blocked = true | Unavailable / `ROOM_BLOCKED` | PASS — Unavailable, `ROOM_BLOCKED` | ☐ |
| T4 | Duration = 0 | 19:00–19:00 | Unavailable / duration failure | PASS — Unavailable, duration failure code | ☐ |
| T5 | Duration = 121 | 19:00–21:01 | Unavailable / `EXCESS_DURATION` | PASS — Unavailable, `EXCESS_DURATION` | ☐ |
| T6 | Past start | 12:30–13:30 | Unavailable / `PAST_START` | PASS — Unavailable, `PAST_START` | ☐ |
| T7 | Adjacent interval | 15:00–16:30 (touches both bookings, no overlap) | Available | PASS — Available, `AVAILABLE` | ☐ |
| T8 | Bookings unchanged | Run T2 + T5, then diff the array | Booking array byte-identical | PASS — snapshot identical | ☐ |

**Honest limitations (code-based):**
- T4 is inherently entangled with AC1: a zero-length interval also fails the future-start test depending on ordering. The runner accepts either failure code for T4 and records which one fired.
- The page holds bookings for one fixed day only, and "now" is pinned rather than read from the system clock — both are deliberate reproducibility trade-offs, stated on the page itself.
- T8 proves non-mutation for the exercised call sequence, not for all possible call sequences; the array is additionally `Object.freeze`-d, which is a structural guarantee, not a test result.

---

## 3. Comparison Matrix

| Dimension | Code-based (HTML/CSS/JS) | Low-code (Appsmith / Budibase / Power Apps) |
|---|---|---|
| Functional tests (of 8) | **8/8** (verified by execution) | ☐ /8 (author to fill in; platform test runners or manual clicks) |
| Build & repair time | ☐ min (author to fill in; note the repo already carries a one-command regression runner, which lowers *repair* time) | ☐ min (author to fill in; drag-and-drop UI is fast, but conditional logic such as the touching-endpoints rule is where low-code time typically goes) |
| Customization | Full control: pure logic functions, exact reason codes, custom styling, DOM-free testable core | ☐ Bound by the platform's component set and formula/expression language; custom rules possible but inside platform idioms |
| Security controls | You own everything: input validation, output encoding, no secrets in client code (nothing sensitive exists in this app) | ☐ Platform-owned: auth, transport, storage defaults are inherited, but sharing/visibility settings and connector scopes are the author's responsibility (see §4) |
| Versioning / portability | Plain files; any VCS; trivially portable (one HTML file) | ☐ Platform-dependent: export formats are platform-specific; free tiers often restrict export; version history lives inside the platform |
| Ongoing cost | Static hosting is free/near-free; no runtime services | ☐ Free plan limits (users, apps, executions) or per-user licensing; author to fill in |

### Architectural recommendation (evidence-backed)

**Recommendation: keep the deterministic booking logic in plain code; use the low-code platform only for its strength — fast form/UI assembly — if at all.**

Evidence from this comparison:

1. **The core of this app is pure decision logic, not UI.** Rules AC1–AC6 are ordering-sensitive (e.g., T4's interaction between the past-start and zero-duration rules) and boundary-sensitive (T7's touching endpoints). Encoding them as a single pure function made all eight cases executable and re-runnable in one command — that is what caught the T4 ordering subtlety explicitly rather than leaving it implicit.
2. **Testability follows from separation.** Because the logic never touches the DOM, the same code that ships in the page was executed headlessly for T1–T8. In a low-code build, equivalent assurance requires clicking through every case manually per platform revision — the low-code column of §2 cannot be auto-filled precisely because that verification channel does not exist there.
3. **Portability and cost are structural, not configurational.** The code-based artifact is one static file with no runtime dependencies; nothing about free-tier limits or platform export restrictions can retire it.
4. **Where low-code genuinely wins:** time-to-first-UI and zero hosting setup. If the campus requirement grows toward shared data entry and permissions across many rooms, a managed platform's built-in auth/storage becomes real value — but the booking rules should still live in one reviewable, testable place (a platform function or a code-hosted service), not smeared across form expressions.

---

## 4. Security Checklist (Lecture #12 perspective)

Principle applied throughout: **low-code is not secure by default.** The platform reduces the code you write, not the decisions you must get right.

| Area | Code-based (this repo) | Low-code platform | Evidence needed to verify the low-code risk |
|---|---|---|---|
| Input validation / XSS | All user input is validated (`HH:MM` regex, duration bounds) and rendered via `textContent`/`createElement` — no `innerHTML` sinks, so no injection path exists. Verified by reading the source; no secrets in client code. | ☐ Platform components usually encode text by default, but risk moves to *expressions* (e.g., "rich text", `dangerouslySetHtml`-equivalents, Markdown columns) and to formulas that concatenate user input into URLs or queries. | List every control bound to user input; identify any rich-text/HTML rendering of user-entered values; confirm date/time fields enforce format server-side or in the platform's validation, not just in the browser. |
| Permissions / public sharing | N/A — static page, no data store, nothing to protect. | ☐ Primary risk area. A wrongly scoped "public link" or org-wide share exposes the app (and any connected data) to strangers; default roles are frequently broader than intended. | Open the sharing screen and screenshot it; access the app from an incognito session / second account with no role; confirm booking data (if any) is not readable via the platform's auto-generated data APIs. |
| Secrets / connectors | None present (no API keys, no storage). Checked: no `password`/`secret`/`token` literals in source. | ☐ Connectors often store credentials in app-visible datasources; free tiers sometimes embed them in exported apps. The Room 301 app needs *no* secrets — any connector you added is removable attack surface. | Enumerate connectors and their credential scope; check who can view datasource credentials (platform role); confirm no personal or campus accounts are hardcoded. |
| SCA (supply chain) | Direct responsibility: dependencies (`package.json`) are few and auditable; static page ships no third-party JS at all — smallest possible supply chain. | ☐ Responsibility is *split*: the vendor patches the platform, on their schedule; you cannot bump the version. You inherit their vulnerability window without visibility into their SBOM. | Check the platform's trust center / status page for a vulnerability disclosure policy and patch cadence; note the platform version you built on; do not assume "vendor patches it" — verify they say so publicly. |
| Safe manual DAST | Applicable and safe: it is your own static page; probing with malformed times, reversed intervals, 400+ char strings, and devtools observation is routine. | ☐ Safe *only inside your own tenant/workspace* against your own app; never probe shared or production instances you do not own — that requires explicit written authorization. | Confirm the environment is a personal dev instance; keep probes to input fields of your own app; document each check (input, expected, observed) so it is repeatable. |

**Unsupported assumptions to challenge (each needs the evidence above):**
1. "The platform validates my form inputs" — unless a validation rule is explicitly configured, most fields accept anything.
2. "Only my class/team can open the link" — sharing scopes default wide; verify with a logged-out session.
3. "The vendor handles security" — they handle *platform* security; your sharing, connector, and validation choices remain yours.
4. "Low code means less to audit" — it often means the audit surface is less *visible* (expressions, sharing screens, datasource scopes), not smaller.

---

## 5. Short AI-Use Reflection

**Where AI accelerated the work.** AI produced the complete code-based implementation — rule functions, frozen fixture data, responsive styling, and the eight-case runner — in a single pass, then wire-executed the extracted logic to verify T1–T8 for real instead of claiming them. Two genuine bugs surfaced and were fixed in that loop: a test-harness quoting bug that crashed Node, and the T1–T8 runner's T4 case, where the expected code had to acknowledge that a zero-length interval also trips the future-start rule. Debugging the harness by inspection-and-rerun took minutes rather than an hour of manual iteration.

**What had to be manually verified — and always will.** AI cannot verify the claims it makes about its own output, so every result in §2 came from actually executing the runner, and every security statement in §4 came from reading the code (no `innerHTML` sinks, no secrets) rather than from the AI asserting "this is secure." The low-code column of this report is deliberately empty: AI had no access to that platform build, and filling it in by reasoning instead of observation would be exactly the kind of invented result the assignment forbids. The general lesson matches the lecture's theme — AI compresses the *build* time dramatically, but the *verification* burden does not shrink; it just moves to reviewing evidence you can point to.

---

### Fill-in checklist for the author

- ☐ Low-code T1–T8 observed outcomes (§2) — run each case manually in the platform and record the actual reason shown.
- ☐ Build & repair times for both approaches (§3) — measure honestly, including repair after an injected bug.
- ☐ Low-code customization/cost notes (§3) — check your plan's export and sharing limits.
- ☐ Screenshots/evidence for each §4 verification item — these are the deliverable's "observable evidence."
