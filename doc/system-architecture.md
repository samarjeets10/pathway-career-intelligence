# 1. High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT / USER                           │
└───────────────────────────────┬─────────────────────────────────┘
                                │
                                │ HTTPS
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                      REACT FRONTEND                             │
│                                                                 │
│  UI Layer                                                       │
│  ├── Pages                                                      │
│  ├── Components                                                 │
│  ├── Forms                                                      │
│  └── Layouts                                                    │
│                                                                 │
│  State / Data Layer                                             │
│  ├── TanStack Query → Server State                              │
│  └── Redux Toolkit → Client/UI State                            │
│                                                                 │
│  Application Layer                                              │
│  ├── Auth                                                       │
│  ├── Resume                                                     │
│  ├── Jobs                                                       │
│  ├── Analysis                                                   │
│  ├── Interview                                                  │
│  └── Dashboard                                                  │
│                                                                 │
│  API / Service Layer                                            │
│  └── Axios / API Client                                         │
└───────────────────────────────┬─────────────────────────────────┘
                                │
                                │ REST API / JSON
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NODE.JS + EXPRESS API                        │
│                         MODULAR MONOLITH                        │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                    API / MIDDLEWARE                       │  │
│  │                                                           │  │
│  │ CORS │ Security │ Rate Limit │ Auth │ Validation │ Errors │  │
│  └──────────────────────────┬────────────────────────────────┘  │
│                             ▼                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                      ROUTES                               │  │
│  │                                                           │  │
│  │ /auth /users /resumes /jobs /analysis /interviews /pdf    │  │
│  └──────────────────────────┬────────────────────────────────┘  │
│                             ▼                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                    CONTROLLERS                            │  │
│  │                                                           │  │
│  │ HTTP request/response handling only                       │  │
│  └──────────────────────────┬────────────────────────────────┘  │
│                             ▼                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                     SERVICES                              │  │
│  │                                                           │  │
│  │ Auth │ Resume │ Job │ Analysis │ Interview │ PDF │ User   │  │
│  └───────────────┬───────────────────────┬───────────────────┘  │
│                  │                       │                      │
│                  ▼                       ▼                      │
│        ┌──────────────────┐     ┌──────────────────────────┐    │
│        │ BUSINESS LOGIC   │     │ EXTERNAL SERVICE LAYER   │    │
│        │                  │     │                          │    │
│        │ Skill Matching   │     │ Groq AI                  │    │ 
│        │ ATS Scoring      │     │ File Storage             │    │
│        │ Resume Logic     │     │ Puppeteer                │    │
│        │ Authorization    │     │ PDF Renderer             │    │
│        └────────┬─────────┘     └──────────────────────────┘    │
│                 │                                               │
│                 ▼                                               │
│        ┌──────────────────┐                                     │
│        │ DATA ACCESS      │                                     │
│        │                  │                                     │
│        │ Mongoose Models  │                                     │
│        └────────┬─────────┘                                     │
└─────────────────┼───────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                         MONGODB                                 │
│                                                                 │
│ users │ resumes │ resume_versions │ jobs │ job_analyses         │
│ skills │ interview_sessions │ interview_questions               │
│ generated_resumes │ refresh_tokens │ blacklisted_tokens         │
└─────────────────────────────────────────────────────────────────┘
```

That is the main architecture I would lock in.

# 2. The Most Important Architectural Decision

We're building a:

Modular Monolith

Not:

```
React → Microservice 1
      → Microservice 2
      → Microservice 3
      → AI Service
      → PDF Service
      → ...
```

That's unnecessary complexity for this project.

Instead:

```
                Express Application
                       │
        ┌──────────────┼──────────────┐
        │              │              │
      Auth           Resume          Jobs
        │              │              │
        └──────────────┼──────────────┘
                       │
              Shared Infrastructure


              Resume PDF ────────┐
                   │
Job Description ───┼──► AI Extraction
                   │
Self Description ──┘
                         │
                         ▼
                 Structured JSON
                         │
              ┌──────────┴──────────┐
              ▼                     ▼
       Candidate Profile       Job Requirements
              │                     │
              └──────────┬──────────┘
                         ▼
                Deterministic Engine
                         │
                         ▼
              Match Score + Skill Gaps
```

Everything is deployed as one backend initially, but internally the modules have clear boundaries.

That gives you the architectural benefits without pretending you're Netflix.

# 3. Backend Architecture

I'd structure the backend approximately like this:

```
server/
│
├── src/
│   │
│   ├── app.js
│   ├── server.js
│   │
│   ├── config/
│   │   ├── db.js
│   │   ├── env.js
│   │   └── ai.js
│   │
│   ├── modules/
│   │
│   │   ├── auth/
│   │   │   ├── auth.routes.js
│   │   │   ├── auth.controller.js
│   │   │   ├── auth.service.js
│   │   │   └── auth.validation.js
│   │   │
│   │   ├── users/
│   │   │
│   │   ├── resumes/
│   │   │   ├── resume.routes.js
│   │   │   ├── resume.controller.js
│   │   │   ├── resume.service.js
│   │   │   └── resume.validation.js
│   │   │
│   │   ├── jobs/
│   │   │
│   │   ├── analysis/
│   │   │
│   │   ├── interviews/
│   │   │
│   │   └── generated-resumes/
│   │
│   ├── models/
│   │
│   ├── services/
│   │   ├── ai/
│   │   ├── parser/
│   │   ├── pdf/
│   │   ├── storage/
│   │   └── matching/
│   │
│   ├── middleware/
│   │   ├── authenticate.js
│   │   ├── authorize.js
│   │   ├── validate.js
│   │   ├── upload.js
│   │   ├── rateLimiter.js
│   │   └── errorHandler.js
│   │
│   ├── utils/
│   └── constants/
│
├── tests/
├── package.json
└── .env
```

We can refine the exact structure when we start implementation.

# 4. Request Lifecycle

Current backend request pipeline:

```
Route
  ↓
Auth Middleware (auth.middleware)
  ↓
(Multer file upload, where applicable)
  ↓
Zod Validate Middleware (validate.middleware)
  ↓
Controller
  ↓
Service
  ↓
Model / Provider
```

Ownership is enforced inside database queries (`{ _id, user }`), returning `404` when a resource does not exist or belongs to another user.

Each layer has a responsibility.

Route

Defines:

POST /resumes/analyze
Middleware

Checks:

Is the user authenticated?
Is the request valid?
Is the file valid?
Controller

Deals with:

```
req
res
```

and delegates the actual work.

**Service**

Contains:

business logic
Model

Handles:

MongoDB interaction

That's the separation we want.

# 5. Frontend Architecture

The tutor's four-layer concept is good, but we'll adapt it to our stack.

```
React Application
│
├── UI Layer
│   ├── Components
│   ├── Pages
│   ├── Layouts
│   └── Forms
│
├── Feature Layer
│   ├── Auth
│   ├── Resume
│   ├── Jobs
│   ├── Analysis
│   ├── Interviews
│   └── Dashboard
│
├── State/Data Layer
│   ├── TanStack Query
│   └── Redux Toolkit
│
└── Service Layer
    ├── API Client
    ├── Auth API
    ├── Resume API
    ├── Job API
    └── Interview API
```
Important distinction

We'll use:

```
TanStack Query → server state
```

Examples:

resumes
jobs
analysis results
interview sessions

And:

```
Redux Toolkit → client/application state
```

Examples:

UI preferences
temporary client state
global UI state

## Current Frontend Structure (2026-12-05)

Feature folders (`client/src/features/<feature>/`) follow `services → hooks → pages` (with shared `components/` where needed). TanStack Query holds server state; resume mutations invalidate the `["resumes"]` query key, which also refreshes `["resumes", id]` detail queries. `AtsPanel` is shared between `ResumeDetail` (`/dashboard/resumes/:id`) and `ResumeAnalysis` (`/dashboard/analysis`).

Features are auth, interview, resumes and jobs. The Jobs form uses React Hook Form + Zod (the client schema mirrors the server rules), and job queries use keepPreviousData so lists don't flicker while paging. Links styled as buttons use buttonVariants because the base-ui Button has no asChild.

# 6. Authentication Architecture

Our authentication flow should be:

```
Register
   ↓
Hash Password
   ↓
Store User
   ↓
Login
   ↓
Verify Password
   ↓
Issue Access Token
   +
Issue Refresh Token
   ↓
Authenticated Requests
   ↓
Access Token Middleware
```

```
Logout:

Logout
   ↓
Revoke Refresh Token
   ↓
Blacklist Access Token
   ↓
Client clears session
```

And every protected request:

```
Request
 ↓
Extract Token
 ↓
Verify JWT
 ↓
Check Blacklist
 ↓
Identify User
 ↓
Authorization / Ownership Check
 ↓
Continue
```

## Current implementation (2026-12-27)
- Login/register issue an access token and a refresh token with separate secrets, set as `httpOnly`, `sameSite: lax` cookies (`secure` in production).
- The refresh token is also stored on the user. `POST /api/auth/refresh-token` verifies it, rejects it if it differs from the stored value, then issues and stores a new pair (rotation).
- `POST /api/auth/logout` clears both cookies and unsets the stored refresh token.
- The client's axios interceptor refreshes on a 401 and retries the original request once.
- Limits: one stored refresh token per user (a single session), no `jti`; the blacklist collection is unused and has no TTL. Planned: a `refreshtokens` collection with `jti`, per-device sessions and a TTL index (Phase 1).


# 7. Resume Processing Architecture

This will be one of our main pipelines.

                 USER
                   │
                   ▼
              Upload PDF
                   │
                   ▼
            File Validation
                   │
                   ▼
             File Storage
                   │
                   ▼
           Text Extraction
                   │
                   ▼
            Text Cleaning
                   │
                   ▼
          Resume Extraction
                   │
                   ▼
       Structured Resume Data
                   │
             ┌─────┴─────┐
             ▼           ▼
         MongoDB      AI Analysis

The key point:

Parsing and AI analysis are separate concerns.

## Current Resume Parser (2026-12-05)

`resumeParser.service` runs deterministically at upload (no AI call):
- **Heading detection:** splits normalized resume text into standard sections (`summary`, `experience`, `education`, `projects`, `skills`, `certifications`, `achievements`, `languages`, `publications`).
- **Alias-based skill detection:** scans text against canonical skill aliases; URLs and emails are stripped before matching so contact links don't trigger false positives.
- **Ambiguous aliases:** common English words (`go`, `next`, `spring`, `rest`, `express`, etc.) are only counted inside the `Skills` section, except capitalized acronyms `REST` and `RAG` which count anywhere.

## ATS analysis

`ats.service` is a pure function (`analyzeResumeAts`) computed on demand and not stored:
- **Weights:** `contact` 15, `sections` 25, `length` 10, `bullets` 30, `readability` 10, `keywords` 30 (when a job is supplied), `title` 5 (when a job title is supplied), `skillEvidence` 0 (informational).
- **Scoring:** weighted average of applicable checks (`rulesVersion: "ats-v1"`). It is a transparent estimate, not a real ATS score.

# 8. Job Analysis Architecture

```
Job Description
       │
       ▼
 Text Extraction
       │
       ▼
 Requirement Parser
       │
       ├── Required Skills
       ├── Preferred Skills
       ├── Keywords
       ├── Experience
       └── Responsibilities
```

Then:

```
              Resume
                 │
                 ▼
          Resume Skill Set
                 │
                 │
Job Skill Set ───┼──→ Skill Normalization
                 │
                 ▼
           Matching Engine
                 │
        ┌────────┼─────────┐
        ▼        ▼         ▼
     Matched   Missing   Partial
                 │
                 ▼
            Score Engine
                 │
                 ▼
             AI Insights
```

This is where our project starts becoming more technically interesting than the tutor's version.

# 9. AI Architecture

This deserves its own boundary.

```
Application
     │
     ▼
 AI Service
     │
     ├── Resume Analyzer
     ├── Job Analyzer
     ├── Interview Generator
     ├── Answer Evaluator
     ├── Resume Optimizer
     └── Resume Tailor
             │
             ▼
       Prompt Builder
             │
             ▼
       Groq Provider
             │
             ▼
       Structured Output
             │
             ▼
      Schema Validation
             │
             ▼
       Application Logic
```

The application shouldn't know Groq's implementation details.

For example:

```
resumeService
     ↓
aiService.analyzeResume()

rather than:

resumeService
     ↓
Groq(...)
```

That separation will pay off later.

## Current implementation (2026-12-28)

```
interview.service
   ├── careerExtraction.service ─┐
   └── ai.service ───────────────┤
                                 ▼
                     structuredAI.service   parse JSON → Zod validate → retry
                                 ▼
                       groq.provider        transport, error mapping, token-budget guard
                                 ▼
                               Groq
```

| Layer | Responsibility |
|---|---|
| `groq.provider` | Transport (`generateJson()`), error mapping to `apiError`, and token-budget guard (`GROQ_TPM_LIMIT`). Time budget: **40s** per call, `maxRetries: 0`. No business knowledge. |
| `structuredAi.service` | `generateStructured()`. Parses JSON, validates with the feature's Zod schema, retries only on provider schema rejection, bad JSON, or Zod failure — never on 429 or timeouts (extraction: 1 attempt; report: 1 attempt on the free tier). |
| Feature services | `careerExtraction.service` and `ai.service` build prompts, pass the Zod schema, and post-process/clamp harmless overflow. |

Rules: no SDK import outside the provider; metadata-only logs (never resume or model text); AI output is untrusted until Zod passes.


# 10. AI + Deterministic Logic

This is one of our core architectural principles.

We don't want:

```
Everything → Groq
```

Instead:

```
                    Job Analysis
                         │
               ┌─────────┴─────────┐
               │                   │
               ▼                   ▼
        Deterministic          Groq AI
           Engine                  │
               │                   │
        ┌──────┼──────┐            │
        ▼      ▼      ▼            ▼
      Skill  Score  Keywords    Insights
      Match
               │                   │
               └─────────┬─────────┘
                         ▼
                    Final Result
Deterministic
```

We calculate:

Match score
Skill matching
Keyword coverage
Missing skills
Partial skills
ATS metrics
AI

Groq handles:

Explanations
Recommendations
Resume improvements
Interview questions
Answer evaluation
Tailoring suggestions

This is much more defensible technically.

# 11. Interview Architecture

```
The tutor's flow:

Resume Analysis
      ↓
Interview Report
      ↓
Questions
      ↓
Roadmap
```

We'll retain that.

But our architecture allows us to expand it:

```
Job
 │
Resume
 │
 ▼
Interview Generator
 │
 ├── Technical
 ├── Behavioral
 ├── Resume Based
 ├── Project Based
 └── Job Specific
 │
 ▼
Interview Session
 │
 ▼
Question
 │
 ▼
User Answer
 │
 ▼
AI Evaluation
 │
 ├── Accuracy
 ├── Relevance
 ├── Clarity
 ├── Completeness
 └── Feedback
 │
 ▼
Interview Score
 │
 ▼
Progress Tracking
```

# 12. Resume Generation Architecture

Our final resume pipeline:

```
Original Resume
      │
      ▼
Resume Version
      │
      +
Target Job
      │
      +
Template
      │
      ▼
Resume Tailoring Service
      │
      ▼
Validated Resume Data
      │
      ▼
HTML Template
      │
      ▼
CSS
      │
      ▼
Puppeteer
      │
      ▼
PDF
      │
      ▼
File Storage
      │
      ▼
GeneratedResume
```

Again, the AI does not directly generate arbitrary HTML and get trusted blindly.

# 13. Database Architecture

Our database sits behind the service layer:

```
Services
   │
   ▼
Mongoose
   │
   ▼
MongoDB

Core relationships:
```

```
User
 │
 ├──── Resumes
 │       │
 │       └──── Resume Versions
 │
 ├──── Jobs
 │       │
 │       └──── Job Analyses
 │
 ├──── Interview Sessions
 │       │
 │       └──── Interview Questions
 │
 ├──── Generated Resumes
 │
 ├──── Refresh Tokens
 │
 └──── Blacklisted Tokens
```

And:

```
Skills
  ↑
  │
Resumes
  │
  │
Jobs
  │
  ↓
Job Analyses
```

We'll use references where entities are independent and embedded documents where the data is tightly coupled.

# 14. Storage Architecture

We have two kinds of data:

Structured application data
MongoDB
Files
Resume PDFs
Generated PDFs

We'll keep files outside normal MongoDB documents:

```
              Application
                   │
        ┌──────────┴──────────┐
        ▼                     ▼
     MongoDB              File Storage
        │                     │
   Metadata/URLs          PDF/Binaries

```

For local development, we can initially use local storage.

For production, we'll use proper object storage.

# 15. Security Boundary

I'd visualize security like this:
```
                 Internet
                    │
                    ▼
              Express API
                    │
           ┌────────┴────────┐
           │ Security Layer  │
           │                 │
           │ CORS            │
           │ Rate Limit      │
           │ Headers         │
           │ Authentication  │
           │ Validation      │
           │ Authorization   │
           │ File Validation │
           └────────┬────────┘
                    │
                    ▼
               Application
```

Security shouldn't be something we bolt on at the end.

# 16. Error Handling Architecture

Every layer should have predictable behavior.

```
Controller
    ↓
Service
    ↓
External Service / DB
    ↓
Error
    ↓
Central Error Handler
    ↓
Consistent API Response
```

For example:

```javascript
{
  "success": false,
  "message": "Resume analysis failed",
  "code": "RESUME_ANALYSIS_FAILED"
}
```

while internal logs can contain the actual technical details.

# 17. The Complete System Flow

This is probably the most useful diagram to put into our SYSTEM_ARCHITECTURE.md.

```
                         ┌──────────────┐
                         │     USER     │
                         └──────┬───────┘
                                │
                                ▼
                     ┌────────────────────┐
                     │   React Frontend   │
                     │                    │
                     │ UI / Features      │
                     │ TanStack Query     │
                     │ Redux Toolkit      │
                     └─────────┬──────────┘
                               │
                         HTTPS / REST
                               │
                               ▼
                ┌─────────────────────────────┐
                │       Express API           │
                │                             │
                │ Security                    │
                │ Authentication              │
                │ Validation                  │
                │ Authorization               │
                └──────────────┬──────────────┘
                               │
                               ▼
                ┌─────────────────────────────┐
                │        Controllers          │
                └──────────────┬──────────────┘
                               │
                               ▼
                ┌─────────────────────────────┐
                │          Services           │
                │                             │
                │ Auth                        │
                │ Resume                      │
                │ Job                         │
                │ Analysis                    │
                │ Interview                   │
                │ Generated Resume             │
                └───────┬───────────┬─────────┘
                        │           │
             ┌──────────┘           └───────────┐
             ▼                                  ▼
    ┌─────────────────┐                ┌──────────────────┐
    │ Business Logic  │                │ External Services│
    │                 │                │                  │
    │ Skill Matching  │                │ Groq             │
    │ ATS Scoring     │                │ File Storage     │
    │ Skill Gaps      │                │ Puppeteer        │
    └────────┬────────┘                └──────────────────┘
             │
             ▼
    ┌─────────────────┐
    │    Mongoose     │
    └────────┬────────┘
             │
             ▼
    ┌─────────────────┐
    │    MongoDB      │
    │                 │
    │ Users           │
    │ Resumes         │
    │ Jobs            │
    │ Analyses        │
    │ Interviews      │
    │ Skills          │
    │ Generated PDFs  │
    │ Tokens          │
    └─────────────────┘
```

# 18. What We're Taking From the Tutor vs Adding

This distinction should actually go into our documentation.

| Area                        | Tutor            | Our Version                   |
| --------------------------- | ---------------- | ----------------------------- |
| MERN                        | Yes              | Yes                           |
| JWT                         | Yes              | Yes                           |
| Token blacklist             | Yes              | Improved                      |
| Resume upload               | Yes              | Yes                           |
| Resume parsing              | Yes              | More structured               |
| Groq                        | Yes              | AI service abstraction        |
| Skill gaps                  | Yes              | Deterministic matching engine |
| Match score                 | Yes              | Own scoring engine            |
| Interview questions         | Yes              | Expanded practice system      |
| Interview report            | Yes              | Persistent sessions/history   |
| Preparation roadmap         | Yes              | Retained + improved           |
| ATS optimization            | Yes              | Expanded                      |
| Puppeteer PDF               | Yes              | Template-based pipeline       |
| Multiple resumes            | No/limited       | **Yes**                       |
| Resume versions             | No               | **Yes**                       |
| Job history                 | No/limited       | **Yes**                       |
| Skill dictionary            | No/limited       | **Yes**                       |
| Interview answer evaluation | No/limited       | **Yes**                       |
| Interview progress          | No               | **Yes**                       |
| Resource ownership          | Basic            | **Explicit**                  |
| Validation                  | Basic            | **Systematic**                |
| Error handling              | Basic            | **Centralized**               |
| Rate limiting               | Limited          | **Yes**                       |
| AI response validation      | Limited          | **Yes**                       |
| AI provider abstraction     | No/limited       | **Yes**                       |
| Database indexes            | Basic            | **Planned**                   |
| TTL token cleanup           | No/limited       | **Yes**                       |
| Testing                     | Limited          | **Yes**                       |
| Deployment                  | Basic            | **Production deployment**     |
| Documentation               | Tutorial-focused | **Engineering documentation** |



# 19. The Architecture Principle I Want Us to Follow

There is one sentence that summarizes the whole system:

React handles presentation and client state; Express handles API orchestration; services contain business logic; specialized services handle AI, parsing, matching and PDF generation; MongoDB persists application state; external providers remain behind abstractions.

That is the architecture I would put into the project documentation.

One correction from the tutor's architecture

The tutor describes:

```
UI → Hooks → State Management → Service → Database/Backend
```

That's perfectly reasonable from a frontend perspective.

But we shouldn't carry the phrase "Service → Database" into the overall system architecture.

The frontend service layer talks to the API, not directly to the database.

The correct boundary is:

```
React
  ↓
Frontend API Service
  ↓
HTTP
  ↓
Express Backend
  ↓
Backend Services
  ↓
Mongoose
  ↓
MongoDB
```

That separation is important and worth understanding.

What I would do next

Now that we have the architecture direction, don't start coding the models yet.

We should turn this into our actual docs/SYSTEM_ARCHITECTURE.md, then create the next foundation documents around it:


```
docs/
│
├── PROJECT_CONTEXT.md
├── PRODUCT_REQUIREMENTS.md
├── SYSTEM_ARCHITECTURE.md     ← NOW
├── DATABASE_DESIGN.md
├── API_DESIGN.md
├── AUTHENTICATION.md
├── AUTHORIZATION.md
├── AI_ARCHITECTURE.md
├── RESUME_PROCESSING.md
├── SKILL_MATCHING.md
├── PDF_GENERATION.md
├── SECURITY.md
├── ERROR_HANDLING.md
├── TESTING_STRATEGY.md
├── DEPLOYMENT.md
├── DECISIONS.md
└── DEVELOPMENT_ROADMAP.md
```

The next logical document after this is API_DESIGN.md, because once we know the architecture and database entities, we can define exactly how the frontend will communicate with the backend—endpoints, request bodies, responses, authentication requirements, validation, and ownership rules—before we start implementing controllers and routes.