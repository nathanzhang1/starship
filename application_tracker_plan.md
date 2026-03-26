# Job Application Tracker — Full Build Plan

## Project Overview

A web-based AI-integrated job application tracker for college students and new grads. Users log job applications by pasting a link or job description, track their process through the hiring funnel, manage resume versions with AI-powered fit scoring and optimization, and gain analytical insight into their application season.

---

## Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Calendar**: FullCalendar (React wrapper)
- **Charts**: Recharts
- **Tables**: TanStack Table
- **PDF Preview**: react-pdf
- **Rich Text / Journal Entries**: Tiptap editor

### Backend
- **Runtime**: Node.js
- **Framework**: Express (TypeScript)
- **ORM**: Prisma
- **Database**: PostgreSQL + pgvector extension
- **Job Queue**: BullMQ + Redis
- **Auth**: NextAuth.js (JWT sessions, Google OAuth + email/password)
- **File Storage**: AWS S3 (resume PDF uploads)
- **AI Layer**: LangChain.js
- **LLM**: Anthropic Claude API (claude-sonnet-4-5 for all AI tasks)
- **Embeddings**: OpenAI text-embedding-3-small (for pgvector similarity search)

### DevOps
- **Containerization**: Docker + Docker Compose (local dev)
- **CI/CD**: GitHub Actions
- **Deployment**: Vercel (frontend) + Railway or Render (backend + PostgreSQL)
- **Environment Management**: dotenv

---

## Repository Structure

```
application-tracker/
├── apps/
│   ├── web/                        # Next.js frontend
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   │   ├── login/
│   │   │   │   └── register/
│   │   │   ├── (dashboard)/
│   │   │   │   ├── layout.tsx      # Sidebar + topbar shell
│   │   │   │   ├── dashboard/      # Home / metrics overview
│   │   │   │   ├── applications/   # Application list table
│   │   │   │   ├── processes/      # Active process board
│   │   │   │   ├── calendar/       # FullCalendar view
│   │   │   │   ├── analytics/      # Full analytics page
│   │   │   │   ├── resumes/        # Resume version manager
│   │   │   │   └── settings/       # User settings + sponsorship flag
│   │   │   └── api/                # Next.js route handlers (thin proxy to Express)
│   │   ├── components/
│   │   │   ├── ui/                 # shadcn/ui primitives
│   │   │   ├── applications/       # ApplicationTable, LogModal, StatusBadge, etc.
│   │   │   ├── resumes/            # ResumeCard, ResumeCompare, FitScorePanel
│   │   │   ├── processes/          # ProcessCard, JournalTimeline
│   │   │   ├── analytics/          # MetricCard, WeeklyChart, FunnelChart
│   │   │   └── shared/             # Sidebar, Topbar, ConfirmDialog
│   │   └── lib/
│   │       ├── api.ts              # Typed API client (wraps fetch)
│   │       ├── store.ts            # Zustand stores
│   │       └── utils.ts
│   └── api/                        # Express backend
│       ├── src/
│       │   ├── routes/
│       │   │   ├── applications.ts
│       │   │   ├── resumes.ts
│       │   │   ├── processes.ts
│       │   │   ├── analytics.ts
│       │   │   ├── seasons.ts
│       │   │   ├── contacts.ts
│       │   │   └── ai.ts
│       │   ├── services/
│       │   │   ├── jd-parser.ts    # LangChain JD extraction
│       │   │   ├── fit-scorer.ts   # Resume vs JD fit scoring
│       │   │   ├── resume-optimizer.ts
│       │   │   ├── email-parser.ts # Status extraction from email text
│       │   │   ├── duplicate-detector.ts
│       │   │   ├── weekly-digest.ts
│       │   │   └── embeddings.ts   # pgvector upsert/query
│       │   ├── jobs/               # BullMQ job processors
│       │   │   ├── parse-jd.job.ts
│       │   │   ├── generate-fit.job.ts
│       │   │   ├── weekly-digest.job.ts
│       │   │   └── queue.ts
│       │   ├── middleware/
│       │   │   ├── auth.ts
│       │   │   └── error-handler.ts
│       │   ├── prisma/
│       │   │   └── schema.prisma
│       │   └── index.ts
│       └── Dockerfile
├── docker-compose.yml
├── .github/workflows/
│   ├── ci.yml
│   └── deploy.yml
└── README.md
```

---

## Database Schema (Prisma)

```prisma
// schema.prisma

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgresqlExtensions"]
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  extensions = [pgvector(map: "vector")]
}

model User {
  id                String        @id @default(cuid())
  email             String        @unique
  name              String?
  passwordHash      String?
  requiresSponsorship Boolean     @default(false)
  createdAt         DateTime      @default(now())
  updatedAt         DateTime      @updatedAt
  seasons           Season[]
  resumes           Resume[]
  applications      Application[]
  contacts          Contact[]
}

model Season {
  id           String        @id @default(cuid())
  userId       String
  user         User          @relation(fields: [userId], references: [id])
  name         String        // e.g. "2026 Summer Internship"
  isActive     Boolean       @default(true)
  startDate    DateTime?
  endDate      DateTime?
  createdAt    DateTime      @default(now())
  applications Application[]
}

model Resume {
  id          String              @id @default(cuid())
  userId      String
  user        User                @relation(fields: [userId], references: [id])
  tag         String              // e.g. "Apr25 PM", "Aug26 General"
  filename    String
  s3Key       String              // S3 object key
  parsedText  String              // Extracted plain text for LLM use
  createdAt   DateTime            @default(now())
  updatedAt   DateTime            @updatedAt
  applications ApplicationResume[]
}

model Application {
  id                String              @id @default(cuid())
  userId            String
  user              User                @relation(fields: [userId], references: [id])
  seasonId          String?
  season            Season?             @relation(fields: [seasonId], references: [id])
  
  // Core fields (auto-parsed + manually editable)
  companyName       String
  positionName      String
  location          String?             // comma-separated if multiple
  industry          String?
  applicationLink   String?
  jobDescription    String              // full JD text
  
  // Status
  status            ApplicationStatus   @default(SUBMITTED)
  dateApplied       DateTime            @default(now())
  
  // AI-assigned tags
  roleType          RoleType?           // FRONTEND, BACKEND, FULLSTACK, MOBILE, PM, AI_ML
  importance        ImportanceLevel?    // HIGH, MEDIUM, LOW
  sponsorshipStatus SponsorshipStatus?  // STATED, NOT_STATED, UNCLEAR
  
  // Embeddings for duplicate detection (stored via pgvector raw SQL)
  // jdEmbedding is managed outside Prisma via raw SQL
  
  createdAt         DateTime            @default(now())
  updatedAt         DateTime            @updatedAt
  
  resumes           ApplicationResume[]
  events            CalendarEvent[]
  process           Process?
  contacts          ApplicationContact[]
}

model ApplicationResume {
  id              String      @id @default(cuid())
  applicationId   String
  application     Application @relation(fields: [applicationId], references: [id])
  resumeId        String
  resume          Resume      @relation(fields: [resumeId], references: [id])
  type            ResumeType  // BASE or OPTIMIZED
  wasUsed         Boolean     @default(false)
  fitScore        Int?        // 0-100
  fitBreakdown    Json?       // { strongMatches: [], gaps: [], talkingPoints: [] }
  optimizedText   String?     // LLM-generated optimized resume text
  createdAt       DateTime    @default(now())
}

model CalendarEvent {
  id            String      @id @default(cuid())
  applicationId String
  application   Application @relation(fields: [applicationId], references: [id])
  title         String
  type          EventType   // OA_DEADLINE, PHONE_SCREEN, INTERVIEW, OFFER_DEADLINE
  scheduledAt   DateTime
  notes         String?
  reminderSent  Boolean     @default(false)
  createdAt     DateTime    @default(now())
}

model Process {
  id            String        @id @default(cuid())
  applicationId String        @unique
  application   Application   @relation(fields: [applicationId], references: [id])
  isActive      Boolean       @default(true)
  entries       JournalEntry[]
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
}

model JournalEntry {
  id        String   @id @default(cuid())
  processId String
  process   Process  @relation(fields: [processId], references: [id])
  date      DateTime
  content   String   // rich text (HTML from Tiptap)
  createdAt DateTime @default(now())
}

model Contact {
  id           String               @id @default(cuid())
  userId       String
  user         User                 @relation(fields: [userId], references: [id])
  name         String
  role         String?
  company      String?
  linkedinUrl  String?
  email        String?
  notes        String?
  metHow       String?
  createdAt    DateTime             @default(now())
  updatedAt    DateTime             @updatedAt
  applications ApplicationContact[]
}

model ApplicationContact {
  applicationId String
  contactId     String
  application   Application @relation(fields: [applicationId], references: [id])
  contact       Contact     @relation(fields: [contactId], references: [id])
  isReferral    Boolean     @default(false)
  referralSeniority String?

  @@id([applicationId, contactId])
}

enum ApplicationStatus {
  SUBMITTED
  OA
  PHONE_SCREEN
  INTERVIEW
  OFFER
  REJECTED
  WITHDRAWN
  GHOSTED
}

enum RoleType {
  FRONTEND
  BACKEND
  FULLSTACK
  MOBILE
  PM
  AI_ML
  DATA
  DEVOPS
  OTHER
}

enum ImportanceLevel {
  HIGH
  MEDIUM
  LOW
}

enum SponsorshipStatus {
  STATED
  NOT_STATED
  UNCLEAR
}

enum ResumeType {
  BASE
  OPTIMIZED
}

enum EventType {
  OA_DEADLINE
  PHONE_SCREEN
  INTERVIEW
  OFFER_DEADLINE
  OTHER
}
```

> **pgvector note**: The `jdEmbedding` column (vector(1536)) on the `Application` table must be added via a raw migration after Prisma creates the schema:
> ```sql
> ALTER TABLE "Application" ADD COLUMN "jdEmbedding" vector(1536);
> CREATE INDEX ON "Application" USING ivfflat ("jdEmbedding" vector_cosine_ops) WITH (lists = 100);
> ```

---

## API Routes

All routes are prefixed `/api/v1`. Auth middleware (`requireAuth`) validates JWT on every route.

### Applications

| Method | Path | Description |
|--------|------|-------------|
| POST | `/applications/parse` | Parse a JD or URL → return structured preview (no save yet) |
| POST | `/applications` | Save a new application (after preview confirmed) |
| GET | `/applications` | List applications with filtering, sorting, pagination |
| GET | `/applications/:id` | Get single application with all relations |
| PATCH | `/applications/:id` | Update any application field |
| DELETE | `/applications/:id` | Soft-delete application |
| POST | `/applications/:id/status` | Update status by pasting email text |
| POST | `/applications/check-duplicate` | Check embedding similarity before logging |

### Resumes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/resumes` | List all resume versions for user |
| POST | `/resumes` | Upload resume PDF (multipart/form-data) |
| PATCH | `/resumes/:id` | Update resume tag |
| DELETE | `/resumes/:id` | Delete resume version |
| POST | `/resumes/:id/fit` | Trigger fit score + optimize for a given JD text |

### Seasons

| Method | Path | Description |
|--------|------|-------------|
| GET | `/seasons` | List all seasons |
| POST | `/seasons` | Create a season |
| PATCH | `/seasons/:id` | Rename / set active |
| DELETE | `/seasons/:id` | Delete season (does not delete its applications) |

### Processes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/processes` | List all active processes |
| GET | `/processes/:id` | Get process with journal entries |
| POST | `/processes/:applicationId` | Promote application to a process |
| POST | `/processes/:id/entries` | Add journal entry |
| PATCH | `/processes/:id/entries/:entryId` | Edit journal entry |
| DELETE | `/processes/:id/entries/:entryId` | Delete journal entry |

### Calendar

| Method | Path | Description |
|--------|------|-------------|
| GET | `/calendar` | Get all events for the user, optionally filtered by date range |
| POST | `/calendar` | Create a calendar event tied to an application |
| PATCH | `/calendar/:id` | Edit event |
| DELETE | `/calendar/:id` | Delete event |

### Contacts

| Method | Path | Description |
|--------|------|-------------|
| GET | `/contacts` | List all contacts |
| POST | `/contacts` | Create contact |
| PATCH | `/contacts/:id` | Update contact |
| DELETE | `/contacts/:id` | Delete contact |
| POST | `/contacts/:id/link/:applicationId` | Link contact to application |

### Analytics

| Method | Path | Description |
|--------|------|-------------|
| GET | `/analytics/overview?seasonId=` | Funnel counts, response rate, offer rate |
| GET | `/analytics/weekly?seasonId=` | Applications per week (for chart) |
| GET | `/analytics/by-role-type?seasonId=` | Breakdown by role type |
| GET | `/analytics/by-industry?seasonId=` | Breakdown by industry |
| GET | `/analytics/digest` | Trigger / retrieve latest weekly AI digest |

### Settings

| Method | Path | Description |
|--------|------|-------------|
| GET | `/settings` | Get user preferences |
| PATCH | `/settings` | Update requiresSponsorship and other preferences |

---

## AI Service Specifications

### 1. JD Parser (`jd-parser.ts`)

**Trigger**: `POST /applications/parse` with `{ input: string, inputType: "url" | "text" }`

**What it does**:
- If URL: use `cheerio` or Puppeteer to scrape and extract the main job posting body
- Run LangChain extraction chain with structured output schema

**LLM prompt (system)**:
```
You are a job description parser. Extract structured data from the provided job posting text.
Return ONLY valid JSON matching the schema. If a field cannot be determined, return null.
```

**Output schema**:
```typescript
{
  companyName: string,
  positionName: string,
  locations: string[],
  industry: string | null,
  roleType: "FRONTEND" | "BACKEND" | "FULLSTACK" | "MOBILE" | "PM" | "AI_ML" | "DATA" | "DEVOPS" | "OTHER",
  sponsorshipStatus: "STATED" | "NOT_STATED" | "UNCLEAR",
  sponsorshipNote: string | null,   // excerpt of the relevant text if sponsorship is mentioned
  importance: "HIGH" | "MEDIUM" | "LOW",  // based on company tier signals in JD
  requiresCitizenshipOrGreenCard: boolean,
  fullText: string  // cleaned JD text
}
```

**Importance heuristics**: instruct the LLM to assign HIGH for FAANG/top-tier companies (Google, Meta, Apple, Microsoft, Amazon, OpenAI, Anthropic, etc.), MEDIUM for well-known mid-tier, LOW otherwise. The user can override.

---

### 2. Duplicate Detector (`duplicate-detector.ts`)

**Trigger**: Called automatically inside `POST /applications` before saving

**What it does**:
1. Embed the incoming JD text using OpenAI `text-embedding-3-small`
2. Run pgvector cosine similarity query against existing applications for this user:
   ```sql
   SELECT id, "companyName", "positionName", 
          1 - ("jdEmbedding" <=> $1::vector) AS similarity
   FROM "Application"
   WHERE "userId" = $2
   ORDER BY similarity DESC
   LIMIT 5;
   ```
3. If any result has similarity > 0.88, return those matches to the frontend
4. Frontend shows a modal: "This looks similar to [Company - Position] (92% match). Continue anyway?"

**Response shape**:
```typescript
{
  isDuplicate: boolean,
  matches: Array<{
    applicationId: string,
    companyName: string,
    positionName: string,
    similarity: number,
    dateApplied: string
  }>
}
```

---

### 3. Fit Scorer + Resume Optimizer (`fit-scorer.ts`, `resume-optimizer.ts`)

**Trigger**: `POST /resumes/:id/fit` with `{ applicationId: string }`

This is a two-step process queued via BullMQ (`generate-fit` job) to avoid blocking the HTTP response.

**Step 1 — Fit Score**

System prompt:
```
You are a senior technical recruiter. Analyze how well the provided resume matches the job description.
Return ONLY valid JSON. Be precise and honest.
```

Input: `{ resumeText: string, jobDescription: string }`

Output:
```typescript
{
  score: number,           // 0–100
  strongMatches: string[], // up to 5 bullet points where the resume matches well
  gaps: string[],          // up to 5 missing skills or experience areas
  talkingPoints: string[], // 3 suggested angles to pitch during interviews
  summary: string          // 2–3 sentence plain-English summary
}
```

**Step 2 — Optimized Resume Generation**

Only runs after fit score is complete. Uses the gaps and JD to rewrite the resume text.

System prompt:
```
You are an expert resume writer. Given the candidate's original resume and a target job description,
rewrite the resume to better match the role. Rules:
- Do not fabricate experience, skills, or metrics the candidate does not have
- Reorder and reframe existing bullets to emphasize relevance
- Add keywords from the JD where they are genuinely applicable
- Preserve all factual content; only adjust framing and emphasis
- Output the full rewritten resume as plain text, preserving section headers
```

Both outputs are saved to the `ApplicationResume` record (type `BASE` for the original, type `OPTIMIZED` for the rewritten version).

**Frontend flow**:
1. User opens log modal → selects base resume from dropdown → clicks "Analyze Fit"
2. Backend enqueues job, returns `jobId`
3. Frontend polls `GET /jobs/:jobId/status` every 2 seconds
4. When complete, shows fit score panel inline in the log modal
5. User sees score, breakdown, and a toggle: "Use optimized resume? Yes / No"
6. On save, `wasUsed` is set on the appropriate `ApplicationResume` record

---

### 4. Email Status Parser (`email-parser.ts`)

**Trigger**: `POST /applications/:id/status` with `{ emailText: string }`

System prompt:
```
You are an email classifier for job applications. Given an email from a company,
determine what application stage update it represents. Return ONLY valid JSON.
```

Output:
```typescript
{
  newStatus: "OA" | "PHONE_SCREEN" | "INTERVIEW" | "OFFER" | "REJECTED" | "WITHDRAWN" | "GHOSTED" | null,
  confidence: "HIGH" | "MEDIUM" | "LOW",
  extractedDates: Array<{ type: string, date: string }>,  // e.g. OA deadline, interview time
  summary: string  // one-sentence plain-English interpretation
}
```

If `confidence` is LOW, the frontend asks the user to confirm before updating.

Extracted dates are automatically created as `CalendarEvent` records.

---

### 5. Weekly Digest (`weekly-digest.ts`)

**Trigger**: BullMQ cron job every Sunday at 8pm (user's timezone). Also triggerable manually via `GET /analytics/digest`.

**What it does**:
Pulls last 7 days of application activity for the user, then prompts the LLM:

System prompt:
```
You are a job search coach providing a weekly summary. Be direct, specific, and actionable.
Do not be generic. Reference the actual companies and numbers provided.
```

Input assembled from DB:
- Applications submitted this week (company names, roles, role types)
- Status changes this week
- Response rate (responses / total submitted this season)
- Role type breakdown this season

Output:
```typescript
{
  headline: string,          // e.g. "Strong week — 14 apps, 2 responses"
  insights: string[],        // 3–4 specific data-driven observations
  actionItems: string[]      // 2–3 concrete suggestions for next week
}
```

Stored in a `Digest` table (add to schema) and surfaced as a banner on the Dashboard page.

---

## Frontend Pages — Detailed Spec

### Layout (`(dashboard)/layout.tsx`)
- Fixed left sidebar (240px) with nav links: Dashboard, Applications, Processes, Calendar, Analytics, Resumes, Settings
- Top bar: active season selector dropdown, user avatar menu
- Season selector is a global Zustand store value; all data fetches pass `?seasonId=` from it

---

### Dashboard (`/dashboard`)
- **Weekly Digest banner** at top — card with headline + collapsed bullet list. "Dismiss" button.
- **Metric row**: 6 stat cards — Submitted, Rejected, OA, Phone Screen, Interview, Offer. Each clickable (filters Applications table).
- **Applications this week** mini chart (bar chart, last 4 weeks).
- **Upcoming events** widget — next 5 calendar events with dates and type badges.
- **Recent activity feed** — last 10 status changes in reverse chronological order.

---

### Applications (`/applications`)

**Table columns** (TanStack Table, all sortable):
- Company name
- Position name
- Role type (badge)
- Location
- Industry
- Season
- Date applied
- Status (colored badge: Submitted=gray, OA=blue, Phone Screen=purple, Interview=amber, Offer=green, Rejected=red)
- Importance (High/Med/Low icon)
- Sponsorship (icon: checkmark=stated, dash=not stated, question=unclear)
- Fit score (if resume was analyzed — 0–100 pill)
- Resume version used (tag badge)
- Actions (edit, delete)

**Filter bar** (above table):
- Season selector
- Status multi-select checkboxes
- Role type multi-select
- Importance filter
- Sponsorship filter
- Date range picker (applied date)
- Search box (searches company name + position name)

**Log Application modal** (triggered by "Log Application" button):

Step 1 — Input:
- Toggle: "Paste URL" or "Paste Job Description"
- Large textarea or URL input
- "Parse" button → calls `/applications/parse` → shows loading state

Step 2 — Review & Edit (fields pre-filled from AI parse, all editable):
- Company name (text input)
- Position name (text input)
- Location(s) (tag input, comma-separated)
- Industry (text input)
- Application link (URL input)
- Role type (select)
- Importance (select: High / Medium / Low)
- Sponsorship (read-only with note if extracted, otherwise select)
- Date applied (date picker, defaults to today)
- Season (select from user's seasons)
- **Sponsorship warning banner** (shown if `requiresCitizenshipOrGreenCard === true` and user has `requiresSponsorship === true`): red alert box with extracted sponsorship text, "Continue anyway" / "Cancel" buttons

Step 3 — Resume (optional, can skip):
- "Select base resume" dropdown (shows user's resume tags)
- "Analyze Fit" button → triggers background job, shows loading state
- Fit score panel (score ring + strong matches + gaps + talking points)
- Toggle: "Generate optimized resume" (auto-on when fit score < 70)
- After optimization completes: side-by-side diff view (base vs optimized resume text)
- Checkbox: "I submitted the optimized version"

Step 4 — Confirm:
- Summary of all fields
- "Save Application" button

**Duplicate detection**: triggered automatically at start of Step 2. If duplicates found, shows inline warning card above the form with links to the matching applications.

---

### Processes (`/processes`)

Two views toggled by tab:
- **Active Processes** (applications in OA / Phone Screen / Interview / Offer stage)
- **Past Processes** (Offer/Rejected/Withdrawn from process stage)

Each process card shows:
- Company name + position
- Current status badge
- Date entered process
- Last journal entry date + snippet
- "View" button → opens process detail panel (right drawer or separate page)

**Process detail page** (`/processes/:id`):
- Header: company, position, current status, date applied, date entered process
- Linked contact(s) with referral badge if applicable
- Timeline (vertical, most recent at top):
  - Each entry has: date, rich text content (Tiptap), edit/delete buttons
  - "Add Entry" button → inline form with date picker + Tiptap editor
  - Calendar events tied to this application are auto-inserted as timeline markers (read-only, styled differently)
- "View Job Description" collapsed section

---

### Calendar (`/calendar`)

- FullCalendar in month view (default) with week/agenda toggle
- Events color-coded by type: OA Deadline (blue), Phone Screen (purple), Interview (amber), Offer Deadline (green)
- Click event → popover with application name, event type, notes, "Edit" / "Delete"
- "Add Event" button → modal with application search/select, event type, date, time, notes
- Upcoming events list in right sidebar (next 14 days)

---

### Analytics (`/analytics`)

Season selector at top (defaults to active season).

Sections:
1. **Funnel chart** — horizontal bar or funnel showing count at each stage
2. **Response rate** — responses (OA+) / submitted, as a big percentage with week-over-week delta
3. **Applications per week** — bar chart (x = week, y = count, color = role type stacked)
4. **Stage breakdown** — donut chart (submitted / OA / interview / etc.)
5. **Role type breakdown** — donut or bar
6. **Industry breakdown** — horizontal bar chart sorted by count
7. **Sponsorship breakdown** — pie (stated / not stated / unclear)
8. **Fit score distribution** — histogram (for applications where fit was analyzed)
9. **Resume version performance** — table: resume tag → apps used on → response rate

---

### Resumes (`/resumes`)

- Grid of resume version cards
- Each card: tag name, upload date, file name, "Download", "Delete", usage count (how many applications used it)
- "Upload Resume" button → modal: file picker (PDF only, max 5MB) + tag input (e.g. "Aug26 General")
- Tag inline edit on each card
- "Rename" action

---

### Settings (`/settings`)

- **Profile**: name, email, change password
- **Sponsorship**: checkbox "I require visa sponsorship (H-1B etc.)" — when enabled, sponsorship warnings activate during logging
- **Notification preferences**: (future) email reminders X days before calendar events
- **Seasons**: manage seasons — create, rename, set active, archive
- **Danger zone**: delete account

---

## Background Jobs (BullMQ)

### Queue definitions

```typescript
// queue.ts
export const JD_PARSE_QUEUE = 'jd-parse'
export const FIT_SCORE_QUEUE = 'fit-score'
export const WEEKLY_DIGEST_QUEUE = 'weekly-digest'
```

### `parse-jd.job.ts`
- Input: `{ applicationId, rawText }`
- Calls `jd-parser.ts` → updates Application record with parsed tags + embeds JD → upserts `jdEmbedding` via raw SQL

### `generate-fit.job.ts`
- Input: `{ applicationResumeId, resumeText, jobDescription }`
- Runs fit score → runs optimizer → updates `ApplicationResume` with `fitScore`, `fitBreakdown`, `optimizedText`
- Emits a Redis pub/sub event so the frontend can stop polling

### `weekly-digest.job.ts`
- Cron: `0 20 * * 0` (Sunday 8pm UTC — adjust per user timezone if stored)
- For each user with applications in the last 7 days: runs digest LLM call → upserts `Digest` record

### Job status endpoint
```
GET /jobs/:jobId/status
→ { status: "pending" | "active" | "completed" | "failed", result?: any }
```
Uses BullMQ's `Job.fromId()` to check state.

---

## Auth Flow

1. User registers with email + password (bcrypt hash stored) OR signs in with Google OAuth
2. NextAuth.js issues a JWT stored in httpOnly cookie
3. Next.js middleware protects all `(dashboard)` routes — redirect to `/login` if no valid session
4. Express API validates JWT on every request via `requireAuth` middleware
5. All DB queries are scoped to `userId` from the JWT — never trust `userId` from request body

---

## Environment Variables

```env
# Backend
DATABASE_URL=postgresql://...
REDIS_URL=redis://localhost:6379
ANTHROPIC_API_KEY=...
OPENAI_API_KEY=...            # for embeddings only
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_S3_BUCKET=app-tracker-resumes
AWS_REGION=us-east-1
JWT_SECRET=...
NEXTAUTH_SECRET=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXTAUTH_URL=http://localhost:3000
```

---

## Implementation Phases

### Phase 1 — Foundation (Days 1–4)

Goal: auth works, can log an application, can see it in a table.

- [ ] Scaffold monorepo with `apps/web` and `apps/api`
- [ ] Set up Prisma schema + run migrations
- [ ] Docker Compose with PostgreSQL + Redis + pgvector
- [ ] Express server with auth middleware (JWT)
- [ ] NextAuth setup (email/password)
- [ ] `POST /applications/parse` — JD parser LangChain chain (no URL fetching yet, text only)
- [ ] `POST /applications` — save application, embed JD, store vector
- [ ] `GET /applications` — list with basic filtering
- [ ] `PATCH /applications/:id` — edit fields
- [ ] Application table page with sort, filter bar, status badges
- [ ] Log Application modal (Steps 1–2 only, no resume step yet)
- [ ] Sponsorship warning in log modal
- [ ] Duplicate detection check before save

**Checkpoint**: Can log a job by pasting a JD, see it in the table, edit it, and get warned about sponsorship/duplicates.

---

### Phase 2 — Tracking Core (Days 5–8)

Goal: status updates, calendar, processes, seasons.

- [ ] `POST /applications/:id/status` — email parser
- [ ] Status badge updates in table, with confirmation modal on LOW confidence
- [ ] Season CRUD + season selector in nav
- [ ] Application grouping by season in table
- [ ] Calendar page — FullCalendar setup
- [ ] `GET /calendar`, `POST /calendar`, `PATCH`, `DELETE`
- [ ] Auto-create CalendarEvents from email parser extracted dates
- [ ] Process promotion (application advances to OA+ → "Promote to Process" button)
- [ ] Processes page — active list
- [ ] Process detail page with journal timeline + Tiptap entry editor
- [ ] Dashboard page — metric cards + upcoming events widget

**Checkpoint**: Full tracking pipeline works. Log → status update via email → process journal.

---

### Phase 3 — Resumes + AI Depth (Days 9–14)

Goal: resume management, fit scoring, optimized resume generation, weekly digest.

- [ ] S3 setup for resume uploads
- [ ] Resume upload endpoint + PDF text extraction (use `pdf-parse` npm package)
- [ ] Resumes page — card grid, upload modal, tag editing
- [ ] BullMQ `generate-fit` job processor
- [ ] Fit score LangChain chain
- [ ] Resume optimizer LangChain chain
- [ ] `POST /jobs/:jobId/status` polling endpoint
- [ ] Resume step in Log Application modal (fit score panel, optimized diff view, wasUsed toggle)
- [ ] `ApplicationResume` records saved correctly (BASE + OPTIMIZED)
- [ ] Fit score column in applications table
- [ ] Resume version performance table in Analytics
- [ ] BullMQ `weekly-digest` job processor + cron
- [ ] Digest banner on Dashboard

**Checkpoint**: Full resume fit + optimize flow works end-to-end. Weekly digest generates.

---

### Phase 4 — Analytics + Polish (Days 15–20)

Goal: full analytics page, contacts, UI polish.

- [ ] Analytics page — all 9 chart/metric sections
- [ ] Contact CRUD
- [ ] Link contacts to applications
- [ ] Referral tracking on ApplicationContact
- [ ] URL scraping in JD parser (Puppeteer or `@mozilla/readability` + `node-fetch`)
- [ ] Settings page — sponsorship toggle, season management, profile
- [ ] Activity feed on Dashboard
- [ ] Empty states on all pages (first-time user experience)
- [ ] Error boundaries + toast notifications (react-hot-toast or sonner)
- [ ] Loading skeletons on table + cards
- [ ] Mobile-responsive layout (sidebar collapses to bottom nav on mobile)
- [ ] GitHub Actions CI pipeline (typecheck + lint + test)

**Checkpoint**: Feature-complete MVP. All 14 use cases implemented.

---

### Phase 5 — Nice to Haves (Post-MVP)

- [ ] UC16 — Browser extension (Chrome MV3): detect Greenhouse/Workday/Lever pages, extract JD, post to `/applications/parse`, open pre-filled log modal in a side panel
- [ ] Offer comparison tool
- [ ] Email reminder system (SendGrid) for calendar events
- [ ] Import from CSV (migrate from spreadsheet)
- [ ] Dark mode

---

## Key Implementation Notes for Claude Code

**Monorepo setup**: Use npm workspaces or pnpm workspaces. The `web` app imports types from `api` via a shared `@repo/types` package to keep API contracts in sync.

**Streaming AI responses**: For the fit score panel in the log modal, stream the LLM response using the Anthropic SDK's streaming API so the user sees output as it generates rather than waiting for the full response. Use the Vercel AI SDK `streamText` wrapper on the Next.js side.

**pgvector raw queries**: Prisma does not natively support vector types. Use `prisma.$executeRaw` for upserts and `prisma.$queryRaw` for similarity searches. Wrap these in a `embeddings.ts` service module so the rest of the codebase never writes raw SQL directly.

**PDF text extraction**: Use the `pdf-parse` npm package server-side to extract plain text from uploaded resumes before storing the `parsedText` field. This text (not the PDF) is what gets sent to the LLM.

**TanStack Table**: Configure column definitions with `enableSorting: true` and use `getSortedRowModel()` and `getFilteredRowModel()` from the library. Store sort/filter state in URL search params (use `nuqs` library) so the table state persists on page refresh and is shareable.

**Job polling**: Use TanStack Query's `refetchInterval` option set to 2000ms, with a condition that stops polling when job status is `completed` or `failed`.

**Tiptap**: Install `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-placeholder`. Keep the toolbar minimal: bold, italic, bullet list, ordered list. Store output as HTML in the `JournalEntry.content` field. Render with `dangerouslySetInnerHTML` in read-only mode (safe since it's user's own content).

**Resume diff view**: Use the `diff` npm package to compute word-level diffs between base and optimized resume text. Render additions in green and deletions in red using simple `<span>` elements — no library needed for display.

**Error handling**: All Express routes should be wrapped in a `tryCatch` utility that forwards errors to the global error handler middleware. Return consistent error shapes: `{ error: string, code: string }`.

**Rate limiting**: Add `express-rate-limit` on AI endpoints (`/parse`, `/fit`, `/status`) — 20 requests per minute per user. This prevents accidental loops from the polling client.
