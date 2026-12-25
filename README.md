# Horseracing School Admin Project

Synthetic-data, non-production prototype for the four prospective education tenants named in [`School Admin Project Master Plan.md`](<School Admin Project Master Plan.md>). BHA is represented separately as an oversight organisation. No institution has approved or adopted this software.

## What is in the prototype

Task 001 and Task 002 are complete within their verified synthetic-prototype scope. Final verification passed at `2783473`; current status and revision-specific evidence are in the master plan. See [§24.3](<School Admin Project Master Plan.md#243-task-002-completion-roadmap>) for separate implementation, test, acceptance and publication status. The prototype is not approved for production or real personal data.

- Django 5.2/DRF backend with custom users, organisations, memberships, unverified persons, and minimal student records.
- Tenant-scoped student list, search, detail, create, edit, archive and archive restoration, plus school-writer recoverable deletion/recovery and emergency-contact management. The backend enforces institution roles, validates writes, and rejects stale edits.
- Protected student and contact change history for own-school writers, with encrypted before/after values for supported changes and separately recorded history reads. Older events may not contain values.
- Demo session login and logout, CSRF protection, active membership checks, and a 60-minute idle timeout.
- Idempotent synthetic seed command for BRS, SRA, NHC, The National Stud, BHA, demo role accounts, and one fictional student per school.
- React demo sign-in, protected selected-school dashboard with total and active student counts, institution switching, and sign-out. The counts use separate requests and can reflect different moments; see the [dashboard contract](docs/backend-api-verification.md#feature-33-administrative-dashboard).
- Searchable student table and card views with status filtering, record links and details, staff creation with permanent school IDs, versioned edit forms, and 48-hour emergency-contact recovery. Search accepts partial name words in any order and updates after a short typing delay. The student list uses server pagination with a default of 25 and a choice of 25 or 50 per page. See the [search contract](docs/backend-api-verification.md#feature-34-advanced-student-search) and [workspace contract](docs/backend-api-verification.md#feature-31-student-records-workspace--22-december-2026) for scope and verification boundaries.
- The desktop student profile and edit layout groups existing information and record actions; editing offers an optional gender selection and preserves non-listed saved values. See the [profile record](docs/backend-api-verification.md#feature-32-student-profile-and-record-management) for the reviewed scope and outstanding verification.
- Local PostgreSQL Compose service and CI checks.

**Next direction:** Prepare an SRA-focused administrative demonstration, planned for 5 January 2027 with Hannah (owner-provided date), and refine a later evaluation MVP with stakeholder feedback. Features 3.1–3.4 and the custom-fields delivery of 3.5 are separately owner-authorised; consult the [central register](<School Admin Project Master Plan.md#central-feature-register--section-3-sra-administrative-mvp>) for current implementation, verification and acceptance. Feature 3.5 visibility and other Task 003 features require separate approval. No real SRA data or institutional adoption is authorised.

## Project roadmap and chats

Future planning uses **Section → Feature → Delivery Lead → Independent Verification → Acceptance**: one lead owns the whole authorised feature, with specialist reviews where required. Historical Task 001/002 numbering remains intact.

The [Task 002 roadmap in the master plan](<School Admin Project Master Plan.md#243-task-002-completion-roadmap>) is the source for task assignments, dependencies and current implementation, test and GitHub status.

- **Roadmap Organisation** owns planning and feature status.
- **GitHub** tracks authorised repository operations and CI.
- **Feature Implementation** delivers each approved feature end to end.
- **Context Management** prepares concise evidence-based handoffs.
- **Documentation** maintains accurate project records.
- **Testing** coordinates independent verification and release evidence.

See the [feature development workflow](docs/feature-development-workflow.md) for approvals, Git reporting and independent-review safeguards.

Before changing the repository, follow [AGENTS.md](AGENTS.md): read the [project-wide safety rules](<School Admin Project Master Plan.md#04-project-wide-safety-and-task-reading>), current roadmap entry and next handoff, and the requirements, [approved decisions](<School Admin Project Decisions.md>), contracts and gates relevant to your task. Expand reading for affected areas or uncertainty; use this README for setup when needed. The [documentation index](<School Admin Project Master Plan.md#05-document-navigation>) links to the full authoritative references, task briefs and handoffs. Use the named lead and verify prerequisites. Other Task 003 features require separate approval.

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
The frontend uses the [paginated listing contract](docs/backend-api-verification.md#student-listing-pagination-0025). Omitting `page` and `page_size` returns the first page of 25 compact rows.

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
Use the status filter and table/card buttons to view the same scoped results; selecting a student or **View record** opens the authorised profile. The table and cards do not show contact details. The supplied SRA logo appears on the SRA records workspace; public use requires applicable institutional permission and must not imply endorsement.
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
