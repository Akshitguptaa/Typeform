# Typeform Builder

A full-stack Typeform-inspired web application built with Next.js 16 on the frontend and FastAPI with SQLite on the backend. The project replicates the core Typeform experience: building forms in a drag-and-drop builder, publishing them behind a shareable link, collecting answers through the signature one-question-at-a-time conversational flow, and reviewing responses with summary statistics, completion tracking, and CSV export.

---

## Table of Contents

1. [Live Features](#live-features)
2. [Mocked and Placeholder Features](#mocked-and-placeholder-features)
3. [Tech Stack](#tech-stack)
4. [Setup Instructions](#setup-instructions)
5. [Architecture Overview](#architecture-overview)
6. [Database Schema](#database-schema)
7. [API Reference](#api-reference)
8. [Deployment](#deployment)
9. [Assumptions and Limitations](#assumptions-and-limitations)

---

## Live Features

**Form builder**

- Three-pane builder: question list, live canvas, and settings panel
- Nine question types: short text, long text, multiple choice (single or multi-select), dropdown, email, number, yes/no, rating, and file upload
- Add, duplicate, and delete questions; reorder by drag-and-drop (mouse or keyboard)
- Inline editing of question titles and descriptions directly on the canvas
- Per-question settings: required toggle, description, placeholder, number limits, choice editor, star count, and file size and type limits
- Change a question's type after creating it
- Editable welcome screen and thank-you screen (with optional link button)
- Desktop and mobile preview widths on the canvas, plus a full-screen preview that runs the real form without saving anything
- Debounced autosave with a live saved, saving, or error indicator

**Logic jumps (conditional branching)**

- "If the answer is X, jump to question Y or to the end" rules per question
- Condition operators suited to each question type (is, is not, contains, greater than, less than, is answered, is not answered)
- An "Otherwise" path for answers that match no rule
- Forward-only jumps, so a form can never loop
- Branch marker on questions that have rules

**Themes and design**

- Five one-click theme presets
- Font picker with six typefaces
- Colour pickers for questions, answers, buttons, button text, and background, with a contrast warning
- Background image upload
- Changes preview live on the canvas and apply identically to the public form

**Form management**

- Dashboard listing every form with status (draft or published), response count, and last updated time
- Create, rename, duplicate, and delete forms
- Publish and unpublish with a stable shareable link, plus copy-link and open actions
- Themed thumbnail for every form
- Search across forms

**Respondent experience**

- Full-screen, one question at a time, with smooth direction-aware transitions
- Keyboard navigation: Enter to continue, Shift+Enter for a line break, arrow keys to move, A to Z for choices, Y and N for yes/no, digits for ratings
- Progress bar and "x of y answered" indicator
- Client-side and server-side validation (required, email format, number limits, option membership, file rules) with inline messages
- Branching that follows the form's logic rules
- Welcome and thank-you screens
- No login required to fill a published form

**Results**

- Summary tab with per-question statistics: option counts, rating average and distribution, number min, average, and max, recent text answers, and file counts
- Completion statistics: responses, completed, completion rate, and average time to complete
- Drop-off breakdown showing the last question abandoned respondents reached
- Responses tab with a paginated table and a completed or partial filter
- Full single-response drawer with timing, every answer, and file downloads
- Delete individual responses
- CSV export of all, completed, or partial responses

**Platform**

- Partial-response tracking: a response is recorded on first interaction and saved as the respondent advances
- File upload question type with size and extension limits
- Dark mode for the dashboard, builder, and results, persisted and defaulting to the operating system setting
- Toast notifications, confirmation modals, and loading, empty, and error states throughout
- Seeded demo data so the app is usable immediately

---

## Mocked and Placeholder Features

The following features are intentionally stubbed for the purposes of this demo, as permitted by the assignment brief. The first three show a visible "Coming soon" notice in the UI.

| Feature | Current State | Location |
|---|---|---|
| Integrations and webhooks | Not implemented. A "Coming soon" panel replaces the content. | Builder, Connect tab |
| Team collaboration and sharing | Not implemented. A "Coming soon" card describes the planned feature. | Builder, Share tab |
| Payment question type | Not implemented. The picker notes that more types such as payment are coming soon. | Builder, "Add a question" dialog |
| Creator authentication | Simplified. Every creator endpoint acts as one seeded default creator. There is no login screen, password, or session. | Whole creator area |
| Advanced logic | Basic forward-only branching is implemented. Complex expressions, loops, and calculations are not. | Builder, Logic tab |

---

## Tech Stack

### Frontend

- Framework: Next.js 16 with the App Router and React 19
- Language: TypeScript
- Styling: Tailwind CSS v4
- Animation: Framer Motion
- Drag and drop: dnd-kit
- Icons: Lucide React
- Notifications: Sonner
- Build tool: Turbopack

### Backend

- Framework: FastAPI (Python 3.11+)
- Database: SQLite via SQLAlchemy 2 ORM
- Validation: Pydantic 2
- Server: Uvicorn (ASGI)
- File uploads: python-multipart
- Data seeding: Custom seed.py script runs automatically on first startup

---

## Setup Instructions

### Prerequisites

- Node.js 20.19 or higher (22.13 or higher also works)
- Python 3.11 or higher
- Git

### 1. Clone the repository

```
git clone https://github.com/Akshitguptaa/Typeform.git
cd Typeform
```

### 2. Backend setup

```
cd backend

# Create and activate a virtual environment
python -m venv .venv

# On Windows PowerShell:
.\.venv\Scripts\Activate.ps1

# On macOS/Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the development server (auto-seeds data on first run)
uvicorn app.main:app --reload --port 8000
```

The API will be available at http://localhost:8000.
Interactive API documentation (Swagger UI) is at http://localhost:8000/docs.

The SQLite database file typeform.db is created automatically in the backend/ directory on first startup, and uploaded files are stored in backend/uploads/. The seed script populates demo forms, questions, and responses. You do not need to run any migration commands.

### 3. Frontend setup

Open a second terminal:

```
cd frontend

# Install dependencies
npm install

# Start the Next.js development server
npm run dev
```

The application will be available at http://localhost:3000. If that port is taken, Next.js picks the next free one and prints it. The backend accepts requests from any localhost port in development.

Other useful commands: `npm run lint` and `npm run build`.

### 4. Environment

No .env file is required for local development. The frontend calls http://localhost:8000 by default and the backend uses a local SQLite file. For deployment, these variables are available:

| Variable | Where | Default | Purpose |
|---|---|---|---|
| NEXT_PUBLIC_API_URL | Frontend | http://localhost:8000 | Base URL of the API |
| CORS_ORIGINS | Backend | empty | Comma-separated frontend origins allowed in production. Any localhost port is always allowed for development |
| DATA_DIR | Backend | backend/ | Folder holding typeform.db and uploads/. Mount a persistent volume here in production |
| DATABASE_URL | Backend | SQLite file in DATA_DIR | Overrides the SQLAlchemy database URL |
| SEED_ON_START | Backend | 1 | Set to 0 to skip seeding an empty database |

### 5. Demo data

On first startup the backend seeds the following forms. Open the public links directly, or manage them from the dashboard.

| Form | Status | Public link | Highlights |
|---|---|---|---|
| Customer Feedback Survey | Published | /f/customer-feedback | Welcome screen, rating, multi-select, yes/no with a logic jump, dropdown |
| Tech Summit 2027 Registration | Published | /f/event-registration | Dark custom theme with a serif font, number limits, logic jump to the end |
| Frontend Engineer Application | Published | /f/job-application | Lavender theme, 10-star rating, file upload with type and size limits |
| Product Survey (draft) | Draft | not published | Unpublished form to try the publish flow |

Each published form includes about 20 seeded responses, a mix of completed and abandoned, so Results, completion rate, drop-off, and CSV export are populated straight away.

To reset to a clean seed, stop the backend, delete backend/typeform.db and the files in backend/uploads/, then start it again. You can also run `python -m app.seed` after deleting the database.

### 6. Keyboard shortcuts

| Key | Action |
|---|---|
| Enter | Continue to the next question (or start from the welcome screen) |
| Shift + Enter | Insert a line break in a long text answer |
| Arrow Up and Arrow Down | Previous and next question when no text field is focused |
| A to Z | Choose the matching option in a multiple choice question |
| Y and N | Answer a yes/no question |
| 1 to 9 (0 for 10) | Select a rating |
| Escape | Close the preview, dialogs, and the response drawer |

---

## Architecture Overview

```mermaid
flowchart TD
    subgraph Browser ["Browser - Next.js 16 / React 19 / Tailwind CSS"]
        direction TB
        UI["Pages and Components - dashboard, builder, player, results"]
        API_LIB["lib/api.ts - typed HTTP client"]
        MIRROR["lib/validation.ts and lib/logic.ts - client mirrors of server rules"]
        UI --> API_LIB
        UI --> MIRROR
    end

    subgraph Backend ["FastAPI Backend - Uvicorn ASGI / port 8000"]
        direction TB
        MW["CORS Middleware"]
        ROUTERS["Routers: forms / questions / responses / uploads / public"]
        SCHEMAS["Pydantic Schemas - request and response validation"]
        SERVICES["Services: forms, questions, responses, uploads, stats, csv"]
        RULES["Rules: validation.py, logic.py, question_types.py"]
        ORM["SQLAlchemy ORM"]
        MW --> ROUTERS
        ROUTERS --> SCHEMAS
        ROUTERS --> SERVICES
        SERVICES --> RULES
        SERVICES --> ORM
    end

    DB[("SQLite - typeform.db")]
    FILES[("uploads/ - files on disk")]

    API_LIB -- "HTTP REST JSON and multipart" --> MW
    ORM -- "SQL queries" --> DB
    SERVICES -- "read and write files" --> FILES
```

### Project structure

```
backend/app
  main.py            FastAPI app, CORS, router mounting, startup seeding
  db.py              Engine, session, UTC-aware datetime type
  models.py          SQLAlchemy models
  schemas.py         Pydantic request and response models
  deps.py            Default-creator dependency
  routers/           forms, questions, responses, uploads, public
  services/          Business logic, validation, branching, stats, CSV
  seed.py            Demo data

frontend/app
  forms/                       Dashboard
  forms/[id]/edit              Builder
  forms/[id]/results           Results
  f/[slug]                     Public respondent page
frontend/components
  player/            FormPlayer, usePlayer state machine, question screen, input components
  builder/           Question list, canvas, settings, logic and design panels, useBuilder
  results/           Summary cards, responses table, response drawer, completion stats
  dashboard/, ui/    Cards, modals, and shared UI primitives
frontend/lib         API client, question-type registry, validation, logic, theme, formatting
```

### Request flow

1. The user performs an action in the browser (edit a question, publish, answer a question, open results).
2. The Next.js frontend calls a function in lib/api.ts, which sends an HTTP request to the FastAPI backend.
3. The relevant router validates the request using a Pydantic schema and hands it to a service.
4. The service applies the business rules (validation, branching, ownership checks) and queries or mutates the SQLite database or the uploads folder.
5. The router returns a JSON response, which the frontend renders.

### Authentication model

Authentication is simplified, as allowed by the assignment. Creator endpoints depend on get_current_user, which returns a single seeded default creator, so there is no login, password, JWT, or session. The users table and the user_id foreign key on forms are already in place, so real authentication would only need a login flow and a user lookup in that one dependency.

Respondent endpoints under /api/public are open by design. A form can only be reached when it is published, through its unguessable slug.

### Form lifecycle: draft and published

A form starts as a draft. Publishing requires at least one question and assigns a short random slug that is kept when the form is later unpublished, so the link is stable. While unpublished, the public link returns 404. Edits to a published form go live as soon as autosave stores them.

### Respondent lifecycle: partial and completed

1. When a respondent first interacts, the frontend creates a response with status partial.
2. Each time they advance, the answers so far are saved and last_question_id records where they are.
3. On submit, the server resolves the path the answers take through the form's logic, enforces required questions only on that path, discards stale answers to skipped questions, and marks the response completed.

Completion rate, abandoned responses, and per-question drop-off all come from the status and last_question_id columns.

### Branching logic

Each question stores its rules as JSON, for example:

```json
{
  "rules": [{ "op": "equals", "value": "yes", "goto": "<question id>" }],
  "default_goto": null
}
```

Rules run top to bottom and the first match wins. If none match, default_goto applies, otherwise the next question in order. A jump may only target the end of the form or a later question. Reordering or deleting questions prunes any rule that would now point backwards, in the client and again on the server.

### Key design decisions

- One FormPlayer for everything. The public form, the builder's full-screen preview, and the live canvas all render the same components with the same theme variables, so what you design is what respondents get.
- A question-type registry (lib/questionTypes.ts) holds each type's label, icon, defaults, and logic operators in one place. The input components are an exhaustive switch, so a new type without an input fails to compile.
- Validation and branching are implemented on both sides with identical rules and messages. The client versions give instant feedback. The server always re-validates and is the source of truth.
- Builder autosave sends the whole ordered question list in one transaction. Saves are debounced and serialised, and the server response never overwrites local state, so typing is never disturbed by server-side normalisation.
- Uploads are stored under random names with size and extension limits, and are served as attachments with X-Content-Type-Options: nosniff. CSV cells beginning with =, +, -, or @ are escaped against formula injection. The thank-you button only renders http and https links.

---

## Database Schema

SQLite, designed for this application (backend/app/models.py). Question, form, response, and upload ids are short random URL-safe strings. Foreign key constraints are enforced using SQLite PRAGMA foreign_keys = ON.

### users

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | Integer | PK | Auto-increment id |
| name | String(120) | Not Null | Display name |
| email | String(255) | Unique, Not Null | User email address |

### forms

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String(16) | PK | Random id |
| user_id | Integer | FK -> users.id, Indexed | Owning creator |
| title | String(255) | Default: Untitled form | Form name |
| status | String(16) | Default: draft | "draft" or "published" |
| slug | String(32) | Unique, Indexed, Nullable | Public link id, null until first publish |
| welcome | JSON | Default: {} | Welcome screen: enabled, title, description, button_text |
| thank_you | JSON | Default: {} | Thank-you screen: title, description, button_text, button_url |
| theme | JSON | Default: {} | Font, colours, background image, mode |
| created_at | DateTime | Default: now | Record creation timestamp |
| updated_at | DateTime | Default: now | Last updated timestamp |
| published_at | DateTime | Nullable | When the form was last published |

### questions

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String(16) | PK | Random id, can be assigned by the client so logic can reference new questions |
| form_id | String(16) | FK -> forms.id (cascade) | Parent form |
| position | Integer | Indexed with form_id | Order within the form |
| type | String(24) | Not Null | short_text, long_text, multiple_choice, dropdown, email, number, yes_no, rating, file_upload |
| title | Text | Default: empty | Question text |
| description | Text | Default: empty | Help text |
| required | Boolean | Default: False | Whether an answer is mandatory |
| properties | JSON | Default: {} | Type-specific options: choices, allow_multiple, rating_max, min, max, placeholder, max_size_mb, allowed_extensions |
| logic | JSON | Default: {} | Branching rules and default jump |

### responses

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String(16) | PK | Random id |
| form_id | String(16) | FK -> forms.id (cascade), Indexed with status | Form answered |
| status | String(16) | Default: partial | "partial" or "completed" |
| last_question_id | String(16) | Nullable | Last question reached, used for drop-off |
| started_at | DateTime | Default: now | First interaction |
| updated_at | DateTime | Default: now | Last save |
| submitted_at | DateTime | Nullable | Set when completed |

### answers

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | Integer | PK | Auto-increment id |
| response_id | String(16) | FK -> responses.id (cascade), Indexed | Parent response |
| question_id | String(16) | Not Null | Question answered (see note below) |
| value | JSON | Not Null | String, number, boolean, list of strings, or file reference |

A unique constraint on (response_id, question_id) allows one answer per question per response. The question_id column is deliberately not a foreign key: deleting a question in the builder must not be blocked by, or silently wipe, historical answers.

### uploads

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String(16) | PK | Random id, used in the download URL |
| form_id | String(16) | FK -> forms.id (cascade) | Owning form |
| response_id | String(16) | FK -> responses.id (set null), Indexed, Nullable | Response the file belongs to, null until submitted or for theme backgrounds |
| question_id | String(16) | Nullable | File-upload question, null for theme backgrounds |
| original_name | String(255) | Not Null | Name shown to users |
| stored_name | String(255) | Not Null | Random file name on disk |
| mime | String(120) | Default: application/octet-stream | Content type |
| size | Integer | Default: 0 | Size in bytes |
| created_at | DateTime | Default: now | Record creation timestamp |

### Entity relationships

```
users
  |-- (user_id)      forms
                       |-- (form_id)      questions
                       |-- (form_id)      responses
                       |                     |-- (response_id)  answers
                       |                     |-- (response_id)  uploads
                       |-- (form_id)      uploads
```

Deleting a form removes its questions, responses, answers, and upload rows, and the files on disk. Deleting a response removes its answers and its files. Datetimes are stored as UTC and always returned with a Z suffix.

---

## API Reference

Base URL: http://localhost:8000
Interactive Swagger docs: http://localhost:8000/docs

Creator endpoints act as the seeded default creator and need no header. Public endpoints under /api/public are open to anyone who has the form's slug.

Validation errors on answers return 422 with this shape, where the keys are question ids:

```json
{
  "detail": {
    "message": "Some answers need attention",
    "errors": { "<question id>": "Hmm... that email doesn't look right" }
  }
}
```

---

### Health

#### GET /api/health

Returns the service status.

Response: `{ "status": "ok" }`

---

### Forms

#### GET /api/forms

Returns every form belonging to the creator, most recently updated first, with counts computed in SQL.

Response: FormListItem[] (id, title, status, slug, response_count, completed_count, question_count, theme, created_at, updated_at, published_at)

---

#### POST /api/forms

Creates a draft form with default welcome, thank-you, and theme settings.

Body:
```json
{ "title": "Customer feedback" }
```

Response: FormOut (201)

---

#### GET /api/forms/{id}

Returns the full form including its ordered questions.

Response: FormOut

---

#### PATCH /api/forms/{id}

Updates the title, welcome screen, thank-you screen, or theme. All fields are optional, and the JSON objects are merged over their defaults.

Body:
```json
{
  "title": "Renamed form",
  "theme": { "font": "Lora", "answer_color": "#6D28D9" }
}
```

Response: FormOut

---

#### DELETE /api/forms/{id}

Deletes the form, its questions, responses, answers, and uploaded files.

Response: 204 No Content

---

#### POST /api/forms/{id}/duplicate

Copies the form (not its responses) as a new draft titled "... (copy)". Logic jump targets are remapped to the copied questions.

Response: FormOut (201)

---

#### POST /api/forms/{id}/publish

Publishes the form and assigns a slug on first publish. Returns 400 if the form has no questions.

Response: FormOut

---

#### POST /api/forms/{id}/unpublish

Returns the form to draft. The public link stops working immediately and the slug is kept.

Response: FormOut

---

#### POST /api/forms/{id}/background

Uploads a theme background image (PNG, JPG, WEBP, or GIF, up to 5 MB). Multipart form field: file.

Response: UploadOut (201)
```json
{ "id": "abc123", "name": "bg.png", "size": 20480, "mime": "image/png", "url": "/api/uploads/abc123" }
```

---

### Questions

#### PUT /api/forms/{id}/questions

Replaces the form's question list in one transaction. Array order becomes the position. Used by builder autosave.

Behaviour:
- Questions with an existing id are updated, new ones are inserted, and omitted ones are deleted.
- A new question may carry a client-generated id so logic rules can reference it in the same request.
- Type-specific properties are normalised (blank and duplicate choices removed, ranges clamped).
- Logic rules that point to a missing question, to the same question, or backwards are removed rather than rejected.
- Returns 409 if an id already belongs to another form, and 422 above 100 questions.

Body:
```json
{
  "questions": [
    {
      "id": "q1",
      "type": "yes_no",
      "title": "Do you like it?",
      "description": "",
      "required": true,
      "properties": {},
      "logic": {
        "rules": [{ "op": "equals", "value": "no", "goto": "q3" }],
        "default_goto": null
      }
    },
    { "id": "q2", "type": "short_text", "title": "Why?", "required": false },
    { "id": "q3", "type": "email", "title": "Your email", "required": true }
  ]
}
```

Response: FormOut

---

### Responses and Results

#### GET /api/forms/{id}/responses

Returns a paginated list of responses, newest first.

Query parameters:

| Parameter | Type | Description |
|---|---|---|
| status | string | Optional filter: partial or completed |
| page | int | Page number, default 1 |
| page_size | int | Page size, default 25, max 100 |

Response:
```json
{
  "items": [
    {
      "id": "r1",
      "status": "completed",
      "last_question_id": "q3",
      "started_at": "2026-11-18T01:27:22Z",
      "updated_at": "2026-11-18T01:30:58Z",
      "submitted_at": "2026-11-18T01:30:58Z",
      "answers": { "q1": false, "q3": "ada@example.com" }
    }
  ],
  "total": 20,
  "page": 1,
  "page_size": 25
}
```

---

#### GET /api/forms/{id}/responses/{response_id}

Returns one response in full.

Response: ResponseOut

---

#### DELETE /api/forms/{id}/responses/{response_id}

Deletes a response, its answers, and any files uploaded with it.

Response: 204 No Content

---

#### GET /api/forms/{id}/summary

Returns aggregate statistics for the Results page.

Response:
```json
{
  "total_responses": 20,
  "completed": 15,
  "partial": 5,
  "completion_rate": 0.75,
  "average_completion_seconds": 153.2,
  "questions": [
    {
      "id": "q1",
      "title": "How would you rate us?",
      "type": "rating",
      "required": true,
      "answered": 18,
      "dropped_here": 2,
      "rating_max": 5,
      "average": 3.72,
      "distribution": [{ "label": "1", "count": 3 }]
    }
  ]
}
```

Each question also carries type-specific fields: choices for multiple choice and dropdown, yes and no counts for yes/no, min, max, and average for numbers, and recent samples for text and email.

---

#### GET /api/forms/{id}/responses.csv

Downloads responses as a UTF-8 CSV file with a header row (Response ID, Status, Started at, Submitted at, then one column per question). Optional query parameter status (partial or completed).

Response: text/csv attachment

---

#### GET /api/uploads/{id}

Downloads an uploaded file. Served as an attachment with X-Content-Type-Options: nosniff, except theme background images, which are served inline.

Response: file

---

### Public (respondent) endpoints

All paths below are relative to /api/public/forms/{slug}. They return 404 unless the form is published.

#### GET /api/public/forms/{slug}

Returns what a respondent needs to fill the form: title, welcome and thank-you screens, theme, and ordered questions.

Response: PublicFormOut

---

#### POST /api/public/forms/{slug}/responses

Starts a partial response on the respondent's first interaction.

Response: `{ "id": "r1" }` (201)

---

#### PATCH /api/public/forms/{slug}/responses/{response_id}

Saves the answers so far as the respondent advances. Answers are type-checked, but required fields are not enforced yet. Returns 409 if the response was already submitted.

Body:
```json
{
  "answers": { "q1": false },
  "last_question_id": "q3"
}
```

Response: `{ "status": "partial" }`

---

#### POST /api/public/forms/{slug}/responses/{response_id}/submit

Final validation and completion. The server merges any answers in the body with those already saved, resolves the path through the form's logic, enforces required questions on that path, drops answers to skipped questions, and marks the response completed.

Body (optional):
```json
{ "answers": { "q3": "ada@example.com" } }
```

Response: `{ "status": "completed" }`

Returns 422 with per-question errors if anything on the path is missing or invalid.

---

#### POST /api/public/forms/{slug}/uploads

Uploads a file for a file-upload question. Multipart form fields: question_id and file. The size limit and allowed extensions come from that question's settings. Returns 413 if the file is too large, 415 for a disallowed type, and 400 if it is empty. The returned id goes into the answer value.

Response: UploadOut (201)

---

## Deployment

The frontend is a standard Next.js application: deploy the frontend/ folder (for example to Vercel or Render) and set NEXT_PUBLIC_API_URL to the backend URL. The backend is a FastAPI process plus a disk. SQLite and uploaded files live in DATA_DIR, so the host should provide a persistent disk.

### Backend on Render

1. Create a new Web Service from this repository.
2. Set the Root Directory to `backend`. Choose the Docker runtime, which uses backend/Dockerfile. (Without Docker, use the Python runtime with the build command `pip install -r requirements.txt` and the start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.)
3. Set the Health Check Path to `/api/health`.
4. Add the environment variable `CORS_ORIGINS` set to the deployed frontend URL, for example `https://your-frontend.onrender.com`. Render provides `PORT` automatically, and the Dockerfile already sets `DATA_DIR=/data`.
5. Optional but recommended: attach a Persistent Disk mounted at `/data` so the database and uploaded files survive restarts and redeploys. Persistent disks are only available on paid instance types.

On Render's free tier the disk is ephemeral, so data resets on every restart or redeploy, and the service sleeps after a period of inactivity, so the first request after a pause is slow. The seed script recreates the demo data on each fresh start, so the demo stays usable, but responses and forms created by testers will not persist.

### Frontend

Set `NEXT_PUBLIC_API_URL` to the backend's public URL at build time (it is baked into the bundle), then deploy frontend/ as a Next.js app (build command `npm run build`, start command `npm run start`, or use Vercel's default settings).

An empty database seeds itself on first boot, so a fresh deployment is usable immediately. The Docker image has not been built in the development environment because no Docker daemon was available. The runtime dependency set was verified in a clean virtual environment.

---

## Assumptions and Limitations

- Creator authentication is intentionally simplified. All creator endpoints act as one default creator, so anyone who can reach the API can edit forms. Adding real authentication needs a login flow and filtering by user_id, which the schema already supports.
- Uploaded-file and published-form URLs are unguessable but public by design, because respondents need no login. Files that are uploaded but never submitted are not garbage-collected.
- SQLite allows one writer at a time. That is fine for this scope but not for heavy concurrent writes.
- A published form reflects saved edits immediately, with no separate publish step for updates. Changing a question's choices later does not rewrite earlier answers.
- Branching supports forward jumps with simple comparisons, not the full expression logic of Typeform.
- The look and feel is modelled on Typeform from memory of its design and was not pixel-compared against the live product.
- Next.js 16 runs with Cache Components enabled, so dynamic routes carry a loading.tsx Suspense boundary.
- This project was built with AI assistance (Claude), as the assignment allows. The decisions documented above are written down so they can be explained end to end.
