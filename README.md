# Horseracing School Admin Project

Synthetic-data, non-production prototype for the four prospective education tenants named in [`School Admin Project Master Plan.md`](<School Admin Project Master Plan.md>). BHA is represented separately as an oversight organisation. No institution has approved or adopted this software.

## What is in the prototype

Archive restoration and school-staff deletion/recovery are present in the working tree and published on GitHub `main` at the verified `332cf60` checkpoint. See [§24.3](<School Admin Project Master Plan.md#243-task-002-completion-roadmap>) for separate implementation, test, acceptance and publication status. The prototype is not approved for production or real personal data.

- Django 5.2/DRF backend with custom users, organisations, memberships, unverified persons, and minimal student records.
- Tenant-scoped student list, search, detail, create, edit, archive and archive restoration, plus school-writer recoverable deletion/recovery and emergency-contact management. The backend enforces institution roles, validates writes, and rejects stale edits.
- Protected student and contact change history for own-school writers, with encrypted before/after values for supported changes and separately recorded history reads. Older events may not contain values.
- Demo session login and logout, CSRF protection, active membership checks, and a 60-minute idle timeout.
- Idempotent synthetic seed command for BRS, SRA, NHC, The National Stud, BHA, demo role accounts, and one fictional student per school.
- React demo sign-in, protected dashboard, institution switching, and sign-out.
- Searchable student table and details, staff creation with permanent school IDs, versioned edit forms, and 48-hour emergency-contact recovery. The table uses opt-in server pagination with a default of 25 and cap of 50 in the current API.
- Local PostgreSQL Compose service and CI checks.

## Project roadmap and chats

The [Task 002 roadmap in the master plan](<School Admin Project Master Plan.md#243-task-002-completion-roadmap>) is the source for task assignments, dependencies and current implementation, test and GitHub status.

- **Roadmap & Decisions** manages scope, sequencing and handoffs.
- **Backend & API** owns Django, authentication, business rules and API tests.
- **Frontend & UX** owns React, accessibility and browser tests.
- **Database & Migrations** owns PostgreSQL schema, migrations and constraints.
- **Security & Tenant Isolation** reviews tenant, role and field boundaries.
- **CI & Release Verification** owns CI, Docker and release evidence.

Before changing the repository, follow [AGENTS.md](AGENTS.md): read the [project-wide safety rules](<School Admin Project Master Plan.md#04-project-wide-safety-and-task-reading>), current roadmap entry and next handoff, and the requirements, [approved decisions](<School Admin Project Decisions.md>), contracts and gates relevant to your task. Expand reading for affected areas or uncertainty; use this README for setup when needed. The [documentation index](<School Admin Project Master Plan.md#05-document-navigation>) links to the full authoritative references, task briefs and handoffs. Use the named lead and verify prerequisites. Task 003 remains on hold.

## Local setup

Requires Python 3.12+, Node 24+, and Docker Compose.

```bash
python -m venv .venv
.venv/bin/pip install -r backend/requirements.lock
cp .env.example .env
docker compose --env-file .env -f infrastructure/docker-compose.yml up -d
set -a; source .env; set +a
.venv/bin/python backend/manage.py migrate
.venv/bin/python backend/manage.py seed_demo
```

The seed command reads `DEMO_ACCOUNT_PASSWORD`; no demo password is stored in the repository. All seeded email addresses use the reserved `.invalid` domain.
Before testing student or contact writes, [set up the synthetic audit keyring](docs/backend-api-verification.md#protected-student-history-0029a3) in the backend process environment.

Run the backend:

```bash
.venv/bin/python backend/manage.py runserver
```

Student routes require a valid session plus an `X-Organisation-Code` header matching an active institution membership. See the [backend API inventory](docs/backend-api-verification.md#institution-api) for routes, roles, and write errors.
The frontend uses the [paginated listing contract](docs/backend-api-verification.md#student-listing-pagination-0025). API callers that omit both `page` and `page_size` still receive the legacy list.

The demo session API uses server-side sessions with a 60-minute idle timeout.

- `GET /api/v1/auth/session/` returns session state and sets the `csrftoken` cookie.
- `POST /api/v1/auth/login/` accepts JSON with `email` and `password`, then returns session state and rotates the CSRF token.
- `POST /api/v1/auth/logout/` clears the session and returns anonymous session state.

Send the current `csrftoken` cookie value in the `X-CSRFToken` header on login,
logout, and authenticated writes. Read the fresh cookie after login rotates it.
The demo limiter tracks failed logins per email and IP in one process. See the
[session contract and verification evidence](docs/backend-api-verification.md#demo-session-api).

Run the frontend:

```bash
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite. Its development proxy forwards `/api/v1/` to
Django at `127.0.0.1:8000` so session and CSRF cookies stay same-origin.
`/login` is the demo sign-in page and `/app/dashboard` is the protected
institution shell. Choose an active institution from the switcher. Reloading
restores the server session and selects the first authorised institution.
Open **Students** to search and page through records for the selected school.
The list is at `/app/students` and read-only details are at `/app/students/:id`.
Authorised staff can create, edit and manage emergency contacts from the Students area.
Authorised writers can restore archived students with a chosen status and recover deleted students within 48 hours. The separate privileged platform deletion path remains deferred; consult the roadmap for acceptance and verification status.
Use only the synthetic accounts from `seed_demo` and the password you set locally.

## Checks

```bash
cd backend
../.venv/bin/python manage.py check
../.venv/bin/python manage.py makemigrations --check --dry-run
../.venv/bin/pytest
../.venv/bin/ruff check .

cd ../frontend
npm test
npm run typecheck
npm run build
```

This prototype is not authorised for real personal data or production use.
