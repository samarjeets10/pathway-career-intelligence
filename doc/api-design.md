# Pathway — API Design

> Updated 2026-12-27. Base URL: http://localhost:<SERVER_PORT>/api (default port 8000; the client's VITE_API_URL must match). Legend: ✅ live · 🚧 in progress · ⏳ planned.

## 1. Conventions & Response Envelope
- **Success:** `{ "statusCode": 200, "data": ..., "message": "...", "success": true }` (`apiResponse`)
- **Error:** `{ "success": false, "message": "...", "errors": [] }`
- **Validation failures:** return `400` with `errors: [{ field, message }]`; unknown body fields are stripped by Zod.
- **Ownership:** every `:id` lookup scopes by the authenticated user; another user's resource returns `404`, not `403`.

## 2. Auth — `/api/auth` ✅ live, hardening pending

## 2. Auth — `/api/auth` ✅ live, hardening pending

| Method | Path | Access | Body | Status |
|---|---|---|---|---|
| POST | `/register` | Public | `{ username, email, password }` | ✅ — Zod validation ⏳ |
| POST | `/login` | Public | `{ email, password }` | ✅ — rate limit ⏳ |
| POST | `/logout` | Private | – | ✅ clears both cookies and unsets the stored refresh token |
| GET | `/get-me` | Private | – | ✅ |
| POST | `/refresh-token` | Refresh cookie | – | ✅ verifies the token, rejects it if it differs from the value stored on the user, then issues and stores a new pair (rotation) |

**Mechanism:** short-lived access token and longer-lived refresh token (`ACCESS_TOKEN_EXPIRY`, `REFRESH_TOKEN_EXPIRY`), separate secrets, both set as `httpOnly`, `sameSite: lax` cookies (`secure` in production). The auth middleware reads the access cookie (or `Authorization: Bearer`) and verifies it.

**Limits (Phase 1):** one stored refresh token per user (a single active session), no `jti`, the blacklist collection is unused and has no TTL.

## 3. Interview — `/api/interview` ✅ live

| Method | Path | Access | Body | Status |
|---|---|---|---|---|
| POST | `/` | Private | `multipart/form-data`: `resume` (PDF file), `selfDescription`, `jobDescription` | ✅ returns the saved report (score, matched/missing skills, gaps, questions, plan) |
| GET | `/` | Private | – | ✅ list the caller's own reports (owner-checked) |
| GET | `/:id` | Private, owner-checked | – | ✅ |

Upload constraint: PDF only (`%PDF` magic-byte check), 3 MB max (`multer` memory storage), 20s extraction timeout.

**AI-related error responses:**

| Status | Meaning |
|---|---|
| 413 | Input too large for the current AI plan's token limit — shorten resume or job description |
| 429 | AI service busy / rate limit — retry later |
| 502 | AI provider failure or invalid AI output (nothing was stored) |
| 504 | AI request timed out |

## 4. Resumes — `/api/resumes` ✅ live (versions/edit ⏳)

All routes are private (`authMiddleware`, scoped to `req.user._id`; another user's resource returns `404`).

| Method | Path | Body / Params | Notes | Status |
|---|---|---|---|---|
| POST | `/` | `multipart/form-data`: `title` (1–80 chars), `resume` (PDF) | Returns `201 { resume, version }` (no `rawText`). Errors: `400` validation or non-PDF, `409` over 10 resumes, `413` file over 3 MB, `422` unreadable/scanned/under 100 chars/over 30,000 chars/extraction timeout. | ✅ |
| GET | `/` | – | List caller's resumes, each with a `latestVersion` summary. | ✅ |
| GET | `/:id` | – | Resume plus `latestVersion` including `rawText`. | ✅ |
| PATCH | `/:id` | `{ title?, isDefault?: true }` | Only "make default" (`isDefault: true`) is allowed. | ✅ |
| DELETE | `/:id` | – | Deletes resume and its versions; if it was default, promotes the most recently updated remaining resume. | ✅ |
| POST | `/:id/ats` | `{ jobId? \| jobDescription?, jobTitle? }` | Not both `jobId` and `jobDescription` (`400`). Returns `{ resumeId, versionId, versionNumber, jobId, analysis: { rulesVersion, score, summary, checks[] } }`. Deterministic (`ats-v1`), no AI. | ✅ |
| GET | `/:id/versions` | – | Version history | ⏳ |
| POST | `/:id/versions` | – | Edit content / re-upload → new immutable version | ⏳ |

## 5. Jobs — `/api/jobs` ✅ live

All routes are private (scoped to `req.user._id`; another user's resource returns `404`).

| Method | Path | Body / Query | Notes | Status |
|---|---|---|---|---|
| POST | `/` | `title`, `company`, `description` (50–15,000 chars) required; optional `location`, `employmentType`, `sourceUrl` (`http`/`https` only), `status`, `notes`, `requiredSkills`, `preferredSkills` | Derives skills from `description` unless provided. Max 200 jobs per user, then `409`. | ✅ |
| GET | `/` | Query: `status?`, `page?`, `limit?` (max 50) | Returns `{ items, pagination }` and omits `description` and `notes`. | ✅ |
| GET | `/:id` | – | Full saved job | ✅ |
| PATCH | `/:id` | Partial job fields | Editing `description` re-derives skills unless skill lists are sent in the same request. | ✅ |
| DELETE | `/:id` | – | Delete saved job | ✅ |

Allowed `status` values: `saved`, `applied`, `interviewing`, `offer`, `rejected`, `archived`.

## 6. Analysis — `/api/analysis` ⏳ Phase 4

| Method | Path | Notes |
|---|---|---|
| POST | `/` | `{ resumeVersionId, jobId }` → runs the deterministic engine (`skillMatching.service.js`, already ✅), persists a `JobAnalysis` |
| GET | `/` | List past analyses, filterable by `jobId` or `resumeVersionId` |
| GET | `/:id` | Full result: matched/missing/preferred + AI insights once Phase 5 lands |

This is a synchronous, cheap request — no AI call, no rate limiting needed beyond the general API limit.

## 7. AI-heavy endpoints ⏳ Phase 5

| Method | Path | Notes |
|---|---|---|
| POST | `/analysis/:id/insights` | Runs Gemini/Groq explanation on top of an existing `JobAnalysis` — **rate-limited** (NFR-S5) |
| POST | `/resumes/:id/ats/suggestions` | AI-backed ATS suggestions for a resume version (deterministic ATS is live on `POST /api/resumes/:id/ats`) |
| POST | `/resumes/:id/tailor` | `{ jobId, template }` → tailored content, feeding Phase 6's PDF pipeline |

All AI-heavy routes: `authUser` → per-user rate limiter → controller → application service → AI service (never called directly from a controller, per the AI Rule).

## 8. PDF — `/api/generated-resumes` ⏳ Phase 6

| Method | Path | Notes |
|---|---|---|
| POST | `/` | `{ resumeVersionId, jobId, template }` → Puppeteer render, stores `fileUrl` |
| GET | `/:id/download` | Owner-checked; streams the file, never a public URL |

## 9. Interview practice — `/api/interviews` ⏳ Phase 7 (supersedes the current `/api/interview` single-shot flow)

| Method | Path | Notes |
|---|---|---|
| POST | `/sessions` | Generate a session (questions) from a resume version + job |
| GET | `/sessions/:id` | |
| POST | `/sessions/:id/answers` | `{ questionId, answer }` → AI evaluation → score + feedback, persisted |
| GET | `/sessions` | History for progress tracking |

## 10. Dashboard — `/api/dashboard` ⏳ Phase 8
| Method | Path | Notes |
|---|---|---|
| GET | `/` | Aggregated summary — resumes, recent analyses, skill-gap trends, interview progress |

## 11. Cross-Cutting Rules (all future routes)
1. **Auth:** every route except register/login/refresh-token requires the auth middleware
2. **Ownership:** every `:id` lookup filters by { _id, user: req.user._id } in the query itself — never fetch-then-check in application code. Not found or not owned → `404`.
3. **Validation:** Zod schema per route, applied in middleware before the controller runs.
4. **Errors:** Errors are thrown from services and controllers; Express 5 forwards rejected async handlers to the central error middleware (no asyncHandler needed).
5. **Rate limiting:** general limiter on all routes; a stricter limiter on `/auth/login`, `/auth/register`, and every AI-heavy route.
6. **File responses:** streamed with ownership check first; never a public/guessable URL.

## 12. Known Deviations to Fix
- Auth bodies are not Zod-validated; no rate limiting or `helmet`.
- One stored refresh token per user (single session); `blacklistedtokens` has no TTL and is unused on logout.
- `get-me`, auth-middleware 401s and interview endpoints skip the response envelope.
- No API versioning (`/api/v1`) yet.