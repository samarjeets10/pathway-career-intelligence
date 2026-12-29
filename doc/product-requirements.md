# Pathway — Product Requirements

> Updated 2026-12-27. Legend: ✅ done · 🚧 in progress · ⏳ planned.

## 1. Purpose
Pathway compares a user's resume against a target job with a **deterministic** score and skill-gap list, then layers AI explanations, interview practice, and tailored PDF generation on top. Portfolio goal: every requirement must be defensible in an interview.

## 2. User
Single role: the job-seeker. No recruiter/admin/org roles (non-goal).

## 3. Product Principles
1. Deterministic first, AI second — scores/matches are computed in code; AI explains, never decides numbers.
2. AI never invents facts (experience, skills, employers, achievements).
3. AI output is untrusted input — schema-validated before storage.
4. Every resource is owner-scoped.
5. Analyses are reproducible (pinned to a specific resume version).

## 4. Scope
**In:** accounts, multi-resume + versions, job tracking, deterministic matching, AI insights, interview prep/practice, ATS analysis, tailored PDF, dashboard.
**Out (non-goals):** recruiter features, RBAC, job-board scraping, payments, microservices, TypeScript, websockets.

## 5. Functional Requirements

### 5.1 Auth
| ID | Requirement | Status |
|---|---|---|
| A1 | Register / login / logout / get-me | ✅ (basic) |
| A2 | Access + rotating refresh tokens, silent refresh | ✅ (refresh token stored per user; client retries once on 401) |
| A3 | Per-device revocation by `jti` + TTL cleanup | ⏳ Phase 1 (logout currently clears cookies and unsets the stored refresh token) |
| A4 | Input validation (Zod) on register/login | ⏳ Phase 1 |
| A5 | Rate limit `/login`, `/register` | ⏳ Phase 1 |
| A6 | Secure cookie flags (`httpOnly`, `secure` in production, `sameSite`) | ✅ |

### 5.2 Resumes
| ID | Requirement | Status |
|---|---|---|
| R1 | Upload PDF with `%PDF` magic-byte check and 3 MB limit | ✅ |
| R2 | Text extraction | ✅ |
| R3 | Deterministic parsing into sections and skills | ✅ |
| R4 | Multiple named resumes per user (cap 10) | ✅ |
| R5 | Edit and new versions (`Resume` + `ResumeVersion`) | ⏳ |
| R6 | Default resume flag (one per user via partial unique index) | ✅ |
| R7 | List/view/rename/delete, owner-scoped | ✅ |

### 5.3 Jobs
| ID | Requirement | Status |
|---|---|---|
| J1 | Save job manually (title, company, desc, sourceUrl, status...) | ✅ |
| J2 | Store derived required/preferred skills (with manual override) | ✅ |
| J3 | CRUD + filter by status + pagination, owner-scoped (cap 200) | ✅ |

### 5.4 Deterministic Matching
| ID | Requirement | Status |
|---|---|---|
| M1 | Alias normalization (`JS`→`javascript`) | ✅ |
| M2 | Matched/missing for required & preferred | ✅ |
| M3 | Weighted score (required ×2, preferred ×1) | ✅ |
| M4 | Partial/implied matching | ⏳ (implication map exists, disabled in code) |
| M5 | Gap severity by rule, not hard-coded | ⏳ (currently always `"medium"`) |
| M6 | `JobAnalysis` pinned to a `ResumeVersion` | ✅ decided, pinned to `ResumeVersion` |
| M7 | Many-to-many resume↔job analysis | ⏳ Phase 4 |

### 5.5 AI Insights / ATS
| ID | Requirement | Status |
|---|---|---|
| AI1 | Structured extraction (candidate+job), schema-validated | ✅ |
| AI2 | Skill-gap explanations | ✅ inside the interview report |
| AI3 | Resume improvement suggestions | ⏳ Phase 5 |
| AI4 | ATS suggestions (keywords, sections, bullets, length) | ⏳ Phase 5 |
| AI5 | AI metadata recorded (provider, model, tokens, time) | ⚠️ provider returns model/usage/duration; not yet persisted |
| AI6 | Suggestions checked against source data before use | ⏳ Phase 5 |
| ATS1 | Deterministic ATS analysis (8 checks, weighted score, `ats-v1`) | ✅ |

### 5.6 Tailored Resume / PDF
| ID | Requirement | Status |
|---|---|---|
| P1 | Generate tailored resume: version + job + template | ⏳ Phase 6 |
| P2 | Puppeteer HTML→PDF | ⏳ Phase 6 |
| P3 | Owner-only storage/serving | ⏳ Phase 6 |

### 5.7 Interview
| ID | Requirement | Status |
|---|---|---|
| I1 | Report: score + gaps + questions + plan from resume+job | ✅ generated, validated, saved; list and detail live |
| I2 | Question types + difficulty | ⏳ Phase 7 (schema ready) |
| I3 | Practice: answer → AI eval → score/feedback | ⏳ Phase 7 |
| I4 | History for progress tracking | ⏳ Phase 7 |

### 5.8 Dashboard
| ID | Requirement | Status |
|---|---|---|
| D1 | Aggregate resumes/analyses/gaps/progress | ⏳ Phase 8 |

### 5.9 Frontend
| ID | Requirement | Status |
|---|---|---|
| F1 | Resume management UI (list, upload, default, delete, detail) | ✅ |
| F2 | ATS panel on resume detail and Resume Analysis page, with saved-job picker | ✅ |
| F3 | Jobs UI (list, add, edit, delete, status, filter, pagination) | ✅ |
| F4 | Interview report UI (new, list, detail) | ✅ |
| F5 | `JobAnalysis` UI | ⏳ Phase 4 |
| F6 | Dashboard aggregation (trends, progress) | ⏳ |

## 6. Non-Functional Requirements

**Security:** passwords hashed & hidden (`select:false`+`toJSON`) 🔒 · every route owner-checked, unauthorized access returns `404` not `403` 📝 · tokens short-lived/revocable in httpOnly cookies 🔒 → access + rotating refresh tokens in httpOnly cookies ✅ · Zod validation + upload content-type (not just extension) check ⏳ → Zod validation on resume/job routes ✅ (auth bodies ⏳) · upload %PDF magic-byte check ✅ rate limits on auth + every AI endpoint ⏳ · env vars validated at boot, fail fast ⏳ · no stack traces/secrets in prod error responses ⏳ · CORS restricted to configured origins (currently hard-coded to localhost:5173). → CORS restricted to CLIENT_ORIGIN with credentials ✅.

**Privacy:** resume text is personal data — never logged (the AI provider logs metadata only: purpose, duration, token counts — never resume or model text ✅) · deleting a resume cascades to its versions/derived data · extracted data only, no original PDFs stored ✅ (Q3).

**Reliability:** bad requests never crash the process ✅ (`server.js` has error/uncaughtException handlers) · AI failures return controlled errors ✅ (413 input too large for the plan, 429 busy/rate limit, 502 provider failure or invalid output, 504 timeout); nothing is stored on failure ✅ · DB connection failure must be surfaced, not silently logged.

**Performance/Cost:** deterministic engine runs in-process, no external calls, ms latency · output tokens auto-fit `GROQ_TPM_LIMIT` (default 8000) ✅ · every external step has a time limit: Groq 40s per call with no SDK retries, PDF extraction 20s ✅ · provider/model swappable without touching business logic (free-tier quotas are a real constraint).

**Maintainability:** strict route→middleware→controller→service→model/provider layering, no SDK calls outside the provider module · Mongoose models and Zod schemas kept explicitly in sync · unit tests for the deterministic engine first (it's pure) · consistent response envelope (`api-design.md`).

## 7. AI Guardrails
1. Prompts state: use only supplied facts, never invent, never calculate/alter the deterministic score or gaps. ✅ written into both prompts.
2. AI JSON is parsed and Zod-validated in `structuredAi.service → structuredAI.service.`. Harmless overflow is clamped in code. Structural problems are rejected, and nothing is stored on failure. ✅
3. AI response shape ≠ DB shape; a mapping step sits between them. ✅
4. Suggestions naming skills/employers/achievements are checked against source data before use. ⏳
5. Low temperature (0.2) for extraction and evaluation. ✅

## 8. Constraints
Stack fixed: Node/Express 5/Mongoose 9/React 19/Vite/Tailwind/JS-only/Zod. AI provider: **Groq** (`openai/gpt-oss-20b`, set by `GROQ_MODEL`) behind a provider module; free tier is 8000 tokens per minute (`GROQ_TPM_LIMIT`). Dev on Windows+nodemon (source of the process-level error-handling rules). Deployment workflow is manual paste-and-commit.

## 9. Success Criteria
**Product:** upload resume → save job → match score + matched/missing skills → AI explanation → interview practice → tailored PDF, end-to-end through the UI.
**Engineering:** developer can defend the auth design, prove ownership is enforced (tests), explain why scoring is deterministic and how AI output is validated, explain the data model's embed-vs-reference choices, and show a deployed, documented instance.

## 10. Open Questions
| # | Question | Blocks |
|---|---|---|
| Q1 | Final AI provider | ✅ Resolved: Groq behind the provider; swapping providers means reimplementing `generateJson` only |
| Q2 | `JobAnalysis` pins `ResumeVersion` or `Resume`? | ✅ Resolved: `ResumeVersion` |
| Q3 | Keep original PDFs or extracted data only? | ✅ Resolved: extracted data only, no original PDFs |
| Q4 | Rename `InterviewReport.user`→`userId` now (dev data, no migration cost yet)? | Phase 1 model pass |
| Q5 | Approve `helmet` + `express-rate-limit` (README mentions them; not yet agreed)? | Phase 1 |