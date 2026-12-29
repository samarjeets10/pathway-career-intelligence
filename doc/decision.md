# Pathway — Decision Log

Format: decision · why · consequence.

**D1 — AI behind two layers (2026-11-04).** `groq.provider` (transport) + `structuredAi.service → structuredAI.service` (parse/validate/retry). Why: three more AI features are coming and each needs the same loop; one provider today means no factory or class hierarchy. Consequence: switching provider = reimplement `generateJson()`.

**D2 — Token-budget guard (2026-11-04).** The provider estimates input tokens and caps output to `GROQ_TPM_LIMIT − margin − input`. Why: Groq counts input + max output against the per-request limit; the report hit 413 with a 4000-token cap. Consequence: higher tier = change one env var. Output size is also bounded in the prompt (fixed question/day counts).

**D3 — Clamp harmless overflow, reject structural errors (2026-11-04).** Extra `skillGapsAddressed` items are sliced to 5 in code and the schema allows up to 15. Why: strict JSON mode strips `maxItems`, so the model can't see the cap, and rejecting a 13-second generation over a sixth array item wastes tokens.

**D4 — Retry policy (2026-11-04).** Retry only provider-side structure rejection, bad JSON or Zod failure; never 429 or timeouts. Extraction retries 1, report retries 1 on the free tier (a second 8k-token attempt cannot fit); raise to 2 after upgrading.

**D5 — Analyses pin `ResumeVersion` (Q2, 2026-11-04).** Why: reproducible scores after later edits.

**D6 — Don't store original PDFs (Q3, 2026-11-04).** Why: less sensitive data, simpler storage. Consequence: we keep extracted text only; re-parsing means re-uploading.

**D7 — Deterministic resume parsing at upload (2026-11-04).** Section/skill detection in code, no AI call. Why: zero token cost, instant, unit-testable, avoids the free-tier limit. Consequence: unusual headings fall back to the previous section; AI enrichment can be added later.

**D8 — Ambiguous skill aliases only count in the Skills section (2026-11-04).** `go`, `next`, `spring`, `rest`, `express` etc. are ordinary words ("next steps", "Spring 2024").

**D9 — One default resume enforced by a partial unique index (2026-11-04).** Why: application-level checks can race; the database cannot. Consequence: `PATCH` only needs to clear any previous default and set `isDefault: true` without risking two defaults.

**D10 — Cap of 10 resumes per user, and unreadable PDFs rejected (2026-12-05).** Why: prevents unbounded storage growth and rejects scanned/corrupted/oversized resumes (`< 100` or `> 30,000` chars) before saving useless versions. Consequence: users at 10 resumes must delete one first (`409`); scanned image PDFs fail fast with `422`.

**D11 — Zod `validate` middleware at the route boundary (2026-12-05).** Why: strips unknown fields and enforces consistent `400` `{ field, message }` errors before controllers run. Consequence: controllers and services receive sanitized `req.body`, `req.params`, and `req.validatedQuery`.

**D12 — ATS computed on demand with a versioned rule set (`ats-v1`) (2026-12-05).** Why: rules are deterministic, fast, and still evolving, so persisting scores separately adds little yet. Consequence: ATS checks run synchronously on `POST /api/resumes/:id/ats` and will be stored later alongside `JobAnalysis`.

**D13 — Job skills derived on save with manual override (2026-12-05).** Why: avoids requiring manual skill tagging on every job post while letting users correct extracted skills. Consequence: editing a job's description re-derives skills automatically unless `requiredSkills` or `preferredSkills` are sent in the same request.

**D14 — `sourceUrl` must be `http(s)` (2026-12-05).** Why: stored `javascript:` links are an XSS risk when rendered in the UI. Consequence: non-http(s) URLs are rejected at validation time (`400`).

**D15 — Frontend organized by feature folders with TanStack Query for server state (2026-12-05).** Why: keeps API calls, query hooks, and pages cohesive per domain (`auth`, `resumes`, `interview`) and avoids duplicating server data in Redux. Consequence: mutations invalidate query keys (e.g. `["resumes"]`) to refresh both list and detail views.

**D16 — `AtsPanel` is mounted on both resume detail and the dedicated `/dashboard/analysis` page until the `JobAnalysis` page exists (2026-12-05).** Why: lets users run ATS checks from the sidebar's "Resume Analysis" entry (selecting any resume, defaulting to the default resume, with a link to view parsed details) as well as directly on a resume detail page, without duplicating panel logic. Consequence: `AtsPanel` can also be embedded in or moved to the `JobAnalysis` view later with minimal rework.

**D17 — Bounded time budgets everywhere (2026-12-05).** Groq 40s with `maxRetries: 0`; PDF extraction 20s with non-blocking `destroy()` cleanup. Why: hung upstream calls or PDF cleanup must never stall the request past the client's 120s timeout. Consequence: the server always answers deterministically (with `422` or `504`) well before the client times out.

**D18 — React Hook Form + Zod for multi-field forms (2026-12-27).** Why: the job form has eight fields with validation, and uncontrolled inputs avoid re-rendering per keystroke. Consequence: the client Zod schema mirrors the server rules for instant feedback; the server remains the real validation boundary. Simple forms (resume upload) stay as plain controlled inputs.

**D19 — Links styled as buttons use `buttonVariants` on `Link` (2026-12-27).** Why: the base-ui `Button` has no `asChild` prop, so `<Button asChild><Link/></Button>` renders invalid markup. Consequence: navigation uses `<Link className={buttonVariants(...)}>`; real actions use `<Button>`.