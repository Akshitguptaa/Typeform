# Typeform Builder

A full-stack Typeform-inspired application: build forms in a drag-and-drop builder, publish them behind a shareable link, collect answers through the one-question-at-a-time conversational flow, and review results with summary stats, completion tracking, and CSV export. Frontend in Next.js 16, backend in FastAPI with SQLite.

### Live demo

| | Link |
|---|---|
| Application | https://typeform.sudolife.in |
| API (Swagger docs) | https://typeform-l1xp.onrender.com/docs |
| Source code | https://github.com/Akshitguptaa/Typeform |

Try the published forms without logging in: [Customer Feedback](https://typeform.sudolife.in/f/customer-feedback), [Event Registration](https://typeform.sudolife.in/f/event-registration), [Job Application](https://typeform.sudolife.in/f/job-application). Open [/forms](https://typeform.sudolife.in/forms) to build your own.

---

## Table of Contents

1. [Live Features](#live-features)
2. [Mocked and Placeholder Features](#mocked-and-placeholder-features)
3. [Tech Stack](#tech-stack)
4. [Setup Instructions](#setup-instructions)
5. [Architecture Overview](#architecture-overview)
6. [Database Schema](#database-schema)
7. [API Reference](#api-reference)
8. [Assumptions and Limitations](#assumptions-and-limitations)

---

## Live Features

**Builder**
- Three-pane layout: question list, live canvas, settings panel; autosave with a saved/saving indicator
- Nine question types: short text, long text, multiple choice (single or multi), dropdown, email, number, yes/no, rating, file upload
- Add, duplicate, delete, and drag-and-drop reorder (mouse or keyboard); edit titles inline on the canvas; change a question's type
- Per-question settings: required, description, placeholder, number limits, choices, star count, file size and type limits
- Editable welcome and thank-you screens; desktop and mobile canvas widths; full-screen preview that saves nothing

**Logic jumps**
- "If the answer is X, jump to question Y or the end" rules, with an "Otherwise" path
- Operators per question type (is, is not, contains, greater than, less than, answered, not answered)
- Forward-only jumps, so a form can never loop

**Themes**
- Five presets, six fonts, colour pickers (with contrast warning), background image upload
- Live on the canvas and identical on the public form

**Form management**
- Dashboard with status, response count, search, and themed thumbnails
- Create, rename, duplicate, delete, publish and unpublish, copy the public link

**Respondent experience**
- One question at a time, animated transitions, progress bar, no login
- Keyboard: Enter next, Shift+Enter line break, arrows move, A-Z choose, Y/N yes/no, digits rate, Esc closes dialogs
- Client and server validation with inline messages; branching follows the form's rules

**Results**
- Per-question summary (option counts, rating average and distribution, number stats, recent text answers)
- Completion rate, average time, and where abandoned respondents dropped off
- Paginated responses table with a completed/partial filter, full response drawer, file downloads, delete
- CSV export (all, completed, or partial)

**Platform**
- Partial-response tracking, file upload question, dark mode, toasts and confirmation modals, seeded demo data

---

## Mocked and Placeholder Features

Stubbed as permitted by the brief. The first three show a "Coming soon" notice in the UI.

| Feature | Current State | Location |
|---|---|---|
| Integrations and webhooks | Not implemented | Builder, Connect tab |
| Team collaboration | Not implemented | Builder, Share tab |
| Payment question type | Not implemented | "Add a question" dialog |
| Creator authentication | Simplified: every creator endpoint acts as one seeded default creator, no login | Whole creator area |
| Advanced logic | Basic forward-only branching only | Builder, Logic tab |

---

## Tech Stack

**Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, dnd-kit, Lucide React, Sonner

**Backend:** FastAPI (Python 3.11+), SQLite via SQLAlchemy 2, Pydantic 2, Uvicorn, python-multipart. A `seed.py` script seeds demo data on first startup.

---

## Setup Instructions

Prerequisites: Node.js 20.19+ (or 22.13+), Python 3.11+, Git.

### 1. Clone

```
git clone https://github.com/Akshitguptaa/Typeform.git
cd Typeform
```

### 2. Backend

```
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1        # Windows PowerShell
source .venv/bin/activate           # macOS/Linux
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API at http://localhost:8000, Swagger docs at http://localhost:8000/docs. The SQLite file `typeform.db` and the `uploads/` folder are created automatically in `backend/`, and the demo data is seeded on first start. No migrations are needed.

### 3. Frontend

In a second terminal:

```
cd frontend
npm install
npm run dev
```

App at http://localhost:3000 (Next.js uses the next free port if it is taken; the backend accepts any localhost port in development).

### 4. Environment

No `.env` is needed locally. For deployment:

| Variable | Where | Default | Purpose |
|---|---|---|---|
| NEXT_PUBLIC_API_URL | Frontend | http://localhost:8000 | API base URL (plain origin, no path; baked in at build time) |
| CORS_ORIGINS | Backend | empty | Comma-separated frontend origins allowed in production |
| DATA_DIR | Backend | backend/ | Folder for `typeform.db` and `uploads/` |
| SEED_ON_START | Backend | 1 | Set to 0 to skip seeding an empty database |

### 5. Demo data

Seeded on first startup (about 20 responses per published form, mixed completed and abandoned):

| Form | Status | Link | Highlights |
|---|---|---|---|
| Customer Feedback Survey | Published | /f/customer-feedback | Welcome screen, rating, multi-select, yes/no logic jump, dropdown |
| Tech Summit 2027 Registration | Published | /f/event-registration | Dark serif theme, number limits, logic jump to the end |
| Frontend Engineer Application | Published | /f/job-application | Lavender theme, 10-star rating, file upload with limits |
| Product Survey (draft) | Draft | not published | Try the publish flow |

To reset: stop the backend, delete `backend/typeform.db` and the files in `backend/uploads/`, then start it again.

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

    subgraph Backend ["FastAPI Backend - Uvicorn ASGI"]
        direction TB
        MW["CORS Middleware"]
        ROUTERS["Routers: forms / questions / responses / uploads / public"]
        SCHEMAS["Pydantic Schemas"]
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
  main.py        FastAPI app, CORS, routers, startup seeding
  models.py      SQLAlchemy models          schemas.py   Pydantic models
  routers/       HTTP layer                 services/    Business logic, validation, branching, stats, CSV
  seed.py        Demo data                  db.py, deps.py   Engine and default creator

frontend
  app/           forms (dashboard), forms/[id]/edit (builder), forms/[id]/results, f/[slug] (public form)
  components/    player/, builder/, results/, dashboard/, ui/
  lib/           API client, question-type registry, validation, logic, theme
```

### How it works

- **Request flow:** the browser calls `lib/api.ts`, a router validates the request with a Pydantic schema, a service applies the business rules and talks to SQLite or the uploads folder, and JSON comes back.
- **Authentication:** simplified, as the brief allows. Creator endpoints depend on one `get_current_user` that returns a seeded default creator. Respondent endpoints under `/api/public` are open, reachable only through a published form's unguessable slug. The `user_id` foreign key is already in place for real auth later.
- **Draft vs published:** publishing needs at least one question and assigns a slug that is kept on unpublish, so the link is stable. An unpublished link returns 404.
- **Partial vs completed:** a response is created `partial` on the respondent's first interaction and autosaved as they advance. On submit the server resolves the path the answers take through the logic, enforces required questions on that path only, drops answers to skipped questions, and marks it `completed`. Completion rate and drop-off come from `status` and `last_question_id`.
- **Branching:** each question stores `{ "rules": [{ "op", "value", "goto" }], "default_goto" }` as JSON. The first matching rule wins, then `default_goto`, then the next question. A jump may only go to the end or a later question; reordering or deleting prunes rules that would point backwards.

### Key design decisions

- **One `FormPlayer`** renders the public form, the builder preview, and the canvas with the same theme variables, so what you design is what respondents get.
- **Question-type registry** (`lib/questionTypes.ts`) keeps each type's label, icon, defaults, and logic operators in one place; the input components are an exhaustive switch.
- **Validation and branching exist on both sides** with identical rules. The client gives instant feedback; the server always re-validates and is the source of truth.
- **Autosave** sends the whole ordered question list in one transaction, debounced and serialised, and never overwrites local edits with the server response.
- **Security basics:** uploads use random file names with size and extension limits and are served as attachments with `nosniff`; CSV cells starting with `=`, `+`, `-`, `@` are escaped; the thank-you button only renders http(s) links.

---

## Database Schema

SQLite (`backend/app/models.py`). Form, question, response, and upload ids are short random URL-safe strings. Foreign keys are enforced with `PRAGMA foreign_keys = ON`.

### users

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | Integer | PK | Auto-increment id |
| name | String(120) | Not Null | Display name |
| email | String(255) | Unique, Not Null | Email address |

### forms

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String(16) | PK | Random id |
| user_id | Integer | FK -> users.id, Indexed | Owning creator |
| title | String(255) | Default: Untitled form | Form name |
| status | String(16) | Default: draft | "draft" or "published" |
| slug | String(32) | Unique, Indexed, Nullable | Public link id, null until first publish |
| welcome | JSON | Default: {} | Welcome screen settings |
| thank_you | JSON | Default: {} | Thank-you screen settings |
| theme | JSON | Default: {} | Font, colours, background image |
| created_at | DateTime | Default: now | Created |
| updated_at | DateTime | Default: now | Last updated |
| published_at | DateTime | Nullable | Last published |

### questions

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String(16) | PK | Random id (may be client-assigned so logic can reference new questions) |
| form_id | String(16) | FK -> forms.id (cascade) | Parent form |
| position | Integer | Indexed with form_id | Order in the form |
| type | String(24) | Not Null | short_text, long_text, multiple_choice, dropdown, email, number, yes_no, rating, file_upload |
| title | Text | Default: empty | Question text |
| description | Text | Default: empty | Help text |
| required | Boolean | Default: False | Answer mandatory |
| properties | JSON | Default: {} | Type-specific options (choices, rating_max, min, max, file limits...) |
| logic | JSON | Default: {} | Branching rules and default jump |

### responses

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String(16) | PK | Random id |
| form_id | String(16) | FK -> forms.id (cascade), Indexed with status | Form answered |
| status | String(16) | Default: partial | "partial" or "completed" |
| last_question_id | String(16) | Nullable | Last question reached (drop-off) |
| started_at | DateTime | Default: now | First interaction |
| updated_at | DateTime | Default: now | Last save |
| submitted_at | DateTime | Nullable | Set when completed |

### answers

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | Integer | PK | Auto-increment id |
| response_id | String(16) | FK -> responses.id (cascade), Indexed | Parent response |
| question_id | String(16) | Not Null | Question answered |
| value | JSON | Not Null | String, number, boolean, list, or file reference |

Unique on `(response_id, question_id)`. `question_id` is deliberately not a foreign key, so deleting a question in the builder neither is blocked by nor wipes historical answers.

### uploads

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String(16) | PK | Random id, used in the download URL |
| form_id | String(16) | FK -> forms.id (cascade) | Owning form |
| response_id | String(16) | FK -> responses.id (set null), Indexed, Nullable | Owning response (null until submitted, or for theme backgrounds) |
| question_id | String(16) | Nullable | File-upload question (null for backgrounds) |
| original_name | String(255) | Not Null | Name shown to users |
| stored_name | String(255) | Not Null | Random file name on disk |
| mime | String(120) | Default: application/octet-stream | Content type |
| size | Integer | Default: 0 | Bytes |
| created_at | DateTime | Default: now | Created |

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

Deleting a form removes its questions, responses, answers, upload rows, and files on disk. Deleting a response removes its answers and files. Datetimes are stored in UTC and returned with a `Z` suffix.

---

## API Reference

Base URL: http://localhost:8000 (Swagger docs at `/docs`). Creator endpoints need no header; public endpoints are open to anyone with a published form's slug.

### Creator endpoints (prefix `/api`)

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Service status |
| GET | `/forms` | List forms with response, completed, and question counts |
| POST | `/forms` | Create a draft form (`{ "title" }`) |
| GET | `/forms/{id}` | Full form with ordered questions |
| PATCH | `/forms/{id}` | Update title, welcome, thank-you, or theme (merged over defaults) |
| DELETE | `/forms/{id}` | Delete the form, its responses, and files |
| POST | `/forms/{id}/duplicate` | Copy as a draft; logic targets are remapped |
| POST | `/forms/{id}/publish` | Publish and assign a slug (400 if no questions) |
| POST | `/forms/{id}/unpublish` | Back to draft; the slug is kept |
| PUT | `/forms/{id}/questions` | Ordered bulk save used by autosave |
| POST | `/forms/{id}/background` | Upload a theme background image (PNG/JPG/WEBP/GIF, up to 5 MB) |
| GET | `/forms/{id}/responses` | Paginated list (`status`, `page`, `page_size`) |
| GET | `/forms/{id}/responses/{rid}` | One response in full |
| DELETE | `/forms/{id}/responses/{rid}` | Delete a response and its files |
| GET | `/forms/{id}/summary` | Per-question stats, completion rate, average time, drop-off |
| GET | `/forms/{id}/responses.csv` | CSV export (optional `status`) |
| GET | `/uploads/{id}` | Download an uploaded file |

**`PUT /forms/{id}/questions`:** array order becomes the position. Existing ids are updated, new ones inserted, omitted ones deleted, all in one transaction. Type-specific properties are normalised, and logic rules that point to a missing or earlier question are dropped instead of rejected. Returns 409 if an id belongs to another form and 422 above 100 questions.

```json
{
  "questions": [
    { "id": "q1", "type": "yes_no", "title": "Do you like it?", "required": true,
      "logic": { "rules": [{ "op": "equals", "value": "no", "goto": "q3" }], "default_goto": null } },
    { "id": "q2", "type": "short_text", "title": "Why?" },
    { "id": "q3", "type": "email", "title": "Your email", "required": true }
  ]
}
```

### Public endpoints (prefix `/api/public/forms/{slug}`)

All return 404 unless the form is published.

| Method | Path | Description |
|---|---|---|
| GET | (the form itself) | The form: title, screens, theme, ordered questions |
| POST | `/responses` | Start a partial response on first interaction (returns `{ "id" }`) |
| PATCH | `/responses/{rid}` | Autosave answers so far (type-checked, required not enforced; 409 if already submitted) |
| POST | `/responses/{rid}/submit` | Final validation along the logic path, then mark completed |
| POST | `/uploads` | Upload a file for a file-upload question (multipart: `question_id`, `file`) |

Uploads return 413 if the file is too large, 415 for a disallowed type, and 400 if it is empty. Answer validation errors return 422, keyed by question id:

```json
{
  "detail": {
    "message": "Some answers need attention",
    "errors": { "<question id>": "Hmm... that email doesn't look right" }
  }
}
```

---

## Assumptions and Limitations

- Creator authentication is intentionally simplified: all creator endpoints act as one default creator, so anyone who can reach the API can edit forms. Real auth needs a login flow and filtering by `user_id`, which the schema already supports.
- Published-form and uploaded-file URLs are unguessable but public by design (respondents need no login). Files uploaded but never submitted are not garbage-collected.
- SQLite allows one writer at a time, which is fine at this scope.
- Edits to a published form go live as autosave stores them; changing a question's choices later does not rewrite earlier answers.
- Branching supports forward jumps with simple comparisons, not Typeform's full expression logic.
- The demo runs on a free hosting tier without a persistent disk, so forms and responses created while testing may reset on a restart; the seeded demo forms are restored automatically.
- The look and feel is modelled on Typeform from memory and was not pixel-compared against the live product.
- Built with AI assistance (Claude), as the assignment allows.
