# Pathway — Database Design

> Updated 2026-12-27. Legend: ✅ done · 🚧 in progress · ⏳ planned. See each model file for exact fields.

## Principles
- Every user-owned document has a `user` ref and every query is scoped by it.
- Unauthorized access returns 404, not 403.
- Reference independent entities, embed tightly coupled data.
- DB shapes don't mirror AI response shapes.

## Implemented
| Collection | Notes |
|---|---|
| `users` ✅ | Credentials plus one stored `refreshToken` (compared on refresh). Per-device sessions need a `refreshtokens` collection. The model is registered as `"users"` and refs must use that name. |
| `blacklistedtokens` ✅ | Legacy: no longer written on logout, no TTL. Decision pending: delete it or revive it for access-token revocation. |
| `interviewreports` ✅ | Per-user report: score, matched/missing skills, gaps, questions, plan. |

### `resumes` ✅
| Field | Type | Notes |
|---|---|---|
| `user` | ObjectId → `users` | owner, required |
| `title` | String | trimmed, ≤ 80 |
| `isDefault` | Boolean | default `false` |
| `latestVersion` | ObjectId → `ResumeVersion` | |
| timestamps | | `createdAt`, `updatedAt` |

Indexes: `{ user, createdAt: -1 }`; partial unique `{ user }` where `isDefault: true` (at most one default per user, enforced by the database).

### `resumeversions` ✅
| Field | Type | Notes |
|---|---|---|
| `resume` | ObjectId → `Resume` | required |
| `user` | ObjectId → `users` | denormalized for one-query ownership |
| `versionNumber` | Number | ≥ 1 |
| `source` | `upload` \| `manual_edit` | |
| `rawText` | String | `select: false`; opt in with `.select("+rawText")` |
| `sections` | embedded | `summary`, `experience`, `education`, `projects`, `skills`, `certifications`, `achievements`, `languages`, `publications` |
| `detectedSections` | `[String]` | |
| `detectedSkills` | `[String]` | canonical skill names |
| `stats` | embedded | `wordCount`, `pageCount` |
| `file` | embedded | `originalName`, `sizeBytes` (the PDF is not stored) |

Indexes: unique `{ resume, versionNumber }`; `{ user }`.

### `jobs` ✅
| Field | Type | Notes |
|---|---|---|
| `user` | ObjectId → `users` | owner, required |
| `title` | String | trimmed, ≤ 120, required |
| `company` | String | trimmed, ≤ 120, required |
| `location` | String | trimmed, ≤ 120 |
| `employmentType` | String | enum, default `"full-time"` |
| `description` | String | ≤ 15,000, required |
| `sourceUrl` | String | `http`/`https`, ≤ 500 |
| `requiredSkills` | `[String]` | derived or overridden |
| `preferredSkills` | `[String]` | derived or overridden |
| `status` | String | `saved`, `applied`, `interviewing`, `offer`, `rejected`, `archived` |
| `notes` | String | trimmed, ≤ 2,000 |
| timestamps | | `createdAt`, `updatedAt` |

Indexes: `{ user, createdAt: -1 }`; `{ user, status, createdAt: -1 }`.

## Planned ⏳
`jobanalyses` (pins `ResumeVersion` and `Job`), `generatedresumes`, `interviewsessions`, `interviewquestions`, `refreshtokens` (with `jti` and TTL), `skills`.

## Design notes
- Versions are immutable snapshots; analyses pin a `ResumeVersion` so scores stay reproducible.
- Creating a resume is two writes with no transaction: the version is created first, and the resume is saved after with cleanup on failure. A transaction is the upgrade path.