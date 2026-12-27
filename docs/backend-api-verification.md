# Backend API inventory and verification

This record includes historical API checkpoints and the 002.9B/002.9C-S contracts. On 7 December 2026 GitHub `main` was verified at `332cf6023382fbe819bf402526634dd89c98ab36`, including commits `06d1395` and `601d14d`. Publication and CI are not production approval; see the [master plan roadmap](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap) for acceptance and remaining checks.

## Feature 3.1 student records workspace — 22 December 2026

Published implementation: `c8139bd7a82ba590020664ab9cd89d1f5ed4be55`.
The frontend offers table and card presentations of the same paginated school-scoped
results. Search, status (`active`, `completed`, `withdrawn`), archived inclusion
for writers, and page size apply to the shared request; changes to these filters
reset the page. Both presentations link to the authorised student profile. The
compact list remains limited to student ID, school student number, name and
status; it does not expose contact details or the central person ID. Profile
contact visibility remains subject to the existing school and role rules. The
API and pagination contract below is unchanged by this frontend feature.

Feature Implementation reported 97 frontend tests, typecheck and build, 29
focused backend isolation tests and a diff check passing for the published
change. The added synthetic isolation test covers own-school profile email and
phone for institution administrators, administrative staff and read-only
staff, foreign record denial, compact-list omission and revoked membership.
Testing separately reported 97 frontend tests, typecheck/build, 164 SQLite
backend tests with five PostgreSQL-only skips, Ruff, Django and drift checks on
the reviewed candidate, and an independent security review found no in-scope
tenant, role or disclosure blocker. The six reviewed App, Students, Students
test, CSS, isolation-test and logo blobs match `c8139bd`; this blob comparison
does not itself rerun those checks. Independent live-browser and PostgreSQL
verification of this candidate were not reported. At the publication handoff,
GitHub Actions had no run listed; current CI outcome and owner visual acceptance
remain unverified. Publication alone is not acceptance. This record does not
establish live-data or public-logo approval.

## Feature 3.2 student profile and record management

The implementation was reported pushed at `d9fa12945e228c00356281fffb110993b4c1dcdd`;
local `main` and the cached `origin/main` reference match that commit. The
desktop profile and editor arrange existing information, contacts, history and
record actions in labelled sections. The edit form offers an optional gender
selection of blank, Male, Female or Other and retains an existing non-listed
value. Creation retains its text input. No backend files changed between
`c8139bd` and `d9fa129`; this feature does not introduce an API or schema change.
The approved scope and required checks are in the [feature brief](features/3.2-student-profile-record-management.md).

Testing reported 104 frontend tests, typecheck, build and diff check passing on
the candidate, and a separate security reviewer reported 43 focused tests and
no in-scope role, tenant, conflict-handling or silent legacy-value-loss blocker.
Roadmap Organisation checked that the eight reviewed frontend blobs match
`d9fa129`; this does not constitute a new full-commit test run. The implementation
lead reported a synthetic desktop Chrome check. Independent desktop browser and
live-API verification, PostgreSQL at this candidate, exact Figma comparison and
owner acceptance remain unverified. GitHub reported no Actions run when the
commit was published; a subsequent local attempt to check CI could not reach
GitHub, so current remote CI is unverified. Publication is not acceptance.

## Feature 3.3 administrative dashboard

GitHub reported the implementation pushed to `main` at `ca78af68e3f88c4e73105b667db1953cad45f7d7`;
local `HEAD` and the cached `origin/main` match. The selected-school dashboard
uses the existing authenticated, tenant-scoped student-list API twice:
`GET /api/v1/students/?page=1&page_size=25` for total and the same request with
`status=active` for active. Both counts exclude archived and deleted records.
Each response also contains up to 25 authorised compact rows; this is not a
count-only endpoint. The requests are separate snapshots: concurrent changes
can make the counts inconsistent. The interface notes their separate timing and
rejects negative, invalid or active-greater-than-total values, but cannot detect
every timing inconsistency. A failed request shows a retry state; stale results
from an aborted school scope are not displayed. No new endpoint, schema or
permission is introduced. See the [approved brief](features/3.3-administrative-dashboard.md).

The publication handoff reports 110 frontend tests, typecheck/build, 23 focused
backend pagination tests and a diff check passing. Testing separately reported
110 frontend and 52 SQLite checks, typecheck/build, Ruff, Django, migration drift
and diff checks on the candidate, plus a separate security review with no
in-scope blocker. The seven candidate blobs listed in the central register match
`ca78af6`; that comparison does not rerun the tests. Independent live-browser
and API checks, PostgreSQL and owner acceptance remain unverified. No GitHub
Actions run was listed at the publication check; current remote CI is unverified.
Publication does not constitute acceptance or deployment.

## Feature 3.4 advanced student search

GitHub reported the implementation pushed to `main` at `d7a3ca89dad5407ffd7bf6f95a7fc3d86d596ad2`;
local `HEAD` and the cached `origin/main` match. For `q`, all whitespace-separated
name words must match case-insensitive substrings in that same record's first,
middle or last name, in any order. The whole trimmed query can still match a
student number, an individual name field, email or phone. Existing school scope,
status and archive filters, deletion visibility and paginated response apply.
Search input longer than 512 characters or containing more than 32 words returns
HTTP 400 with `{"q":"Search is too long."}`; the raw character limit is checked
before trimming. Values at the limits are accepted. No list fields are added.

The student page updates search after a 300 ms delay, clears stale results while
waiting, resets to page one and retains Search/Enter. The interface explains the
size limit on the corresponding error. See the [approved brief](features/3.4-advanced-student-search.md).

The publication handoff reports 114 frontend tests, typecheck/build, 49 focused
backend search and pagination tests, Ruff and diff check passing. Testing reported
114 frontend tests, typecheck/build and a separate security review with no
in-scope isolation or stale-response blocker; earlier candidate evidence includes
78 SQLite checks and the oversized-query 400 check. The four recorded candidate
blobs for the student UI/test and backend view/test match `d7a3ca8`; the hash
comparison is not a new test run. School switching during pending debounce,
live-browser expiry/revocation, an independent live-API browser check, PostgreSQL
and current GitHub CI remain unverified. The owner approved Feature 3.4, while
final acceptance still requires the applicable verification gate. No Actions run
was listed at the publication check; publication does not establish acceptance
or deployment.

## Feature 3.5 custom-fields foundation

GitHub reported the partial foundation pushed to `main` at
`a16a996ad518acc8fc9ef6b6abec7945d3c266d0`; local `HEAD` and cached
`origin/main` match. Migration `students.0008` adds school configuration,
custom-field definitions and answers. The model methods normalise field names,
enforce per-school name uniqueness and reject cross-school answers or a type
change to a populated field. A separate helper validates the six approved
value types; it is not yet integrated into student create or edit.

The preliminary read-only `GET /api/v1/students/field-configuration/` requires
an active institution membership and returns `{version, required_standard_fields,
fields}` for the selected school. Without a saved configuration, the response
defaults to version `1` and an empty standard-field list. Each field includes
`id`, `name`, `type`, `required`, `active`, `options` and `version`. Institution
administrators and administrative staff can see active and inactive definitions;
read-only staff see active definitions. Revoked membership returns `403`; the
response is marked not to cache. This is a preliminary read contract, not a
settings-write or student-answer API.

The publication handoff reports 25 focused SQLite tests, Ruff, Django system
check, migration drift and diff check passing. GitHub subsequently verified that
[Actions run 51776257292](https://github.com/bamswag/School-Admin/actions/runs/51776257292)
passed at `a16a996`. That CI result covers the published foundation only, not
the later uncommitted candidate. Early independent design review
identified unresolved scope/API, configuration snapshots and optimistic
concurrency, protected audit, retired-option handling, PostgreSQL migration and
race evidence. At `a16a996`, settings writes, standard requiredness enforcement,
student create/edit/profile integration, protected audit and concurrency were
incomplete. Later uncommitted work is tracked separately in the central register;
the foundation CI result does not verify it. Full feature verification, owner acceptance and
deployment are not established. Read-only visibility controls are a separately
unauthorised delivery. See the [approved brief](features/3.5-custom-fields-visibility.md).

### Feature 3.5 working candidate (uncommitted)

The working diff adds versioned school settings writes and custom answers on
student create, edit and detail. Migration `0012` validates existing answer
school relationships before backfill; PostgreSQL composite foreign keys bind
each answer to its student and field in the same school. Old writers must be
fenced before migration. The migration is forward-only and should be rehearsed
on a populated synthetic copy, including an invalid-data failure case, before
activation. PostgreSQL checks on this working candidate are described below;
independent verification and production activation remain separate gates.
On the uncommitted `0012` candidate, a disposable SQLite rehearsal migrated one
valid existing answer and retained its value while backfilling its school. A
separate database containing a cross-school answer rejected the migration and
retained its original answer and pre-migration schema. This does not establish
PostgreSQL behaviour or concurrent-writer safety.

An implementation-run PostgreSQL 17 suite passed 254 tests on the uncommitted
candidate. Tests observed blocking and successful resolution for competing
settings writes, settings versus student creation, contact versus student edits,
and answer insertion versus each parent-school change in both orders. The
contact/student test first exposed a lock-order deadlock; the candidate now
acquires the school lock before the student lock across those write paths.
Populated `0008`–`0013` upgrade retained a synthetic answer; an invalid
cross-school answer stopped `0012` with the old answer and schema intact. A
separate partial `0012`–`0013` upgrade retained the existing audit and returned
`503` on settings/student writes without fabricating history. On a disposable
database, an explicitly configured non-owner role had SELECT/INSERT and lacked
UPDATE/DELETE/TRUNCATE on both new audit tables; actual TRUNCATE was denied and
the append-only triggers rejected owner UPDATE/DELETE. These were synthetic
checks, not verification of any deployed role or a recovery procedure.
The relevant candidate blobs are `services.py` `c7e942a`, migration `0012`
`7ac2dd7`, migration `0013` `89807c8`, and PostgreSQL test `c3ebae4`.
After the lock-order changes, the implementation-run SQLite suite passed 242
tests with 12 PostgreSQL-only skips; Ruff, Django checks and migration drift
also passed. The frontend suite passed 125 tests, typecheck and production
build. A synthetic desktop keyboard check verified opening the field panel,
tabbing through its controls, saving, the success announcement and restored
heading focus. The corresponding settings UI and test blobs are `f88b16d` and
`7a4bd6e`.

Testing independently reported 254 PostgreSQL tests and 125 frontend tests
passing, with typecheck and build. A separate database reviewer reported 49
focused PostgreSQL passes, a populated `0011`–`0013` upgrade and a synthetic
restricted-role privilege check. A separate security reviewer reported no
obvious lock-order or tenant blocker; writes within a school now serialize on
the school row and throughput has not been measured. Testing independently
exercised the focus and save feedback in a synthetic mock desktop browser.
Testing subsequently reported a separate reviewer independently rehearsed the
dirty PostgreSQL upgrade: migration stopped, was not recorded, and the original
synthetic answer, foreign keys and pre-migration schema remained intact. A
separate security reviewer used a live synthetic Django API in desktop Chrome
to verify read-only settings denial, revoked membership clearing the draft and
discarding a delayed save after switching schools. Independent axe and deployed
privileges remain unverified. The old intermittent deletion-test timeout did
not recur in 10 focused implementation-run repetitions; its cause remains
unexplained.

The new `students_studentfieldsettingsaudit` table stores encrypted configuration
changes. Its runtime role must be a distinct non-owner without inherited DDL,
UPDATE, DELETE or TRUNCATE rights. Grant only the SELECT and INSERT privileges
needed by the application; verify effective privileges, inherited roles and default
grants. The trigger does not protect against a table owner or TRUNCATE privilege.
The working candidate also adds encrypted, per-school/version configuration
snapshots in `students_studentfieldconfigurationsnapshot`; the first snapshot
captures the rules actually present when an authorised write first needs them.
Subsequent settings changes retain the new rules transactionally, and new
students reference the applicable version. Legacy students with no version
remain unknown. Protect this table with the same non-owner SELECT/INSERT-only
runtime access and no inherited DDL or TRUNCATE. Missing keys and mismatched
current snapshots must fail closed. The snapshot design, PostgreSQL guards,
runtime ACLs and historical recovery remain under independent review; this note
is not evidence that they have passed. No settings-history access policy or
endpoint is introduced.

Migration `0013` does not invent snapshots for earlier writes. The published
`a16a996` foundation predates the settings-audit table, but a database used with
an unpublished `0009`–`0012` candidate may contain a settings-audit event for
the current version without a snapshot. In that case the first subsequent
settings change or student creation returns `503` and leaves data unchanged.
Inventory such synthetic databases before upgrading and resolve any incomplete
history under a reviewed recovery procedure; do not fabricate historical rules.

Testing's preliminary independent review of the uncommitted candidate reported
124 frontend tests passing, typecheck/build and 47 focused SQLite checks passing
with one PostgreSQL-only skip. A separate security reviewer reported 76 focused
SQLite checks passing with one PostgreSQL-only skip and 57 frontend checks
passing. Their raw-SQL checks rejected the reviewed cross-school answer and
parent-reassignment attempts on SQLite. These results do not establish the
PostgreSQL constraints, runtime privileges or complete feature acceptance.

### Current verification resolution — 15 December 2026

GitHub `main` was verified at `ac1619b`; [CI run 49399596618](https://github.com/bamswag/School-Admin/actions/runs/49399596618) succeeded. Final synthetic prototype evidence at `2783473` includes PostgreSQL receipt-failure injection, Chrome revocation/expiry and Safari main lifecycle; see [final verification](#00210-final-verification--14-december-2026). Earlier statements below that checks or CI were unverified describe their historical checkpoints, not current final-gate status. Actual 60-minute elapsed browser expiry and Safari-specific revocation remain unverified as recorded there; live deployment remains gated.

### Repository verification — 7 December 2026

At `332cf6023382fbe819bf402526634dd89c98ab36` on macOS, the working tree contained uncommitted Markdown changes only; application and migration files matched HEAD. New local checks used Python 3.12.10 and disposable pytest SQLite: from `backend/`, `../.venv/bin/python -m pytest -q -ra --tb=short -p no:cacheprovider` passed 145 and skipped five PostgreSQL-only tests; `manage.py check`, `manage.py makemigrations --check --dry-run` and `ruff check .` passed via `../.venv/bin`. From `frontend/`, Node 24.22.2 ran `npm test -- --run` (83 passed), `npm run typecheck` and `npm run build`, all passing. The default Node 25 executable failed to start due to a missing system `libsimdjson.33.dylib`; using Node 24 resolved the local check. Local PostgreSQL was not rerun.

GitHub [CI run 47813562402](https://github.com/bamswag/School-Admin/actions/runs/47813562402) at the same commit passed both jobs; the backend job log reports 150 PostgreSQL tests passed and Django, drift and Ruff checks passed. Frontend CI passed tests, typecheck and build; its test count was not independently extracted. Earlier independent reviews and browser results below are historical evidence, not rerun in this audit. Secondary browser, mixed-version failover, the 9A.3 revised-view PostgreSQL failure injection and the other limitations in §24.3 remain unverified. Manual screen-reader testing was not performed and is no longer required by owner decision.

## 002.10 final verification — 14 December 2026

Candidate: published `27834731151400f64bd642e788275b9876533c13`; the
documentation updates recording this evidence do not change application code.
The synthetic prototype gate
passed for the tested synthetic prototype, subject to the limitations below.

- **GitHub and CI passed:** `origin/main` pointed to `2783473` when checked.
  Both jobs in [Actions run 49164140454](https://github.com/bamswag/School-Admin/actions/runs/49164140454)
  passed at that revision. PostgreSQL 17 backend: 166 tests passed, Django
  check, migration drift and Ruff passed. Frontend: 91 tests, typecheck and
  build passed. The workflow does not run the 2.10-M rehearsal.
- **Backend passed:** Backend & API ran SQLite regression at `2783473`: 161
  passed and five PostgreSQL-only tests skipped. The skips cover audit triggers
  and PostgreSQL row locks. Local Django check, migration drift, Ruff and
  `pip check` passed; pip reported only an unwritable-cache warning.
- **Database passed:** Database & Migrations applied migrations through
  `students.0007` on disposable PostgreSQL 17 and ran 42 focused protected-audit,
  contact-version, deletion and validation tests. A PostgreSQL trigger forced
  history-receipt inserts to fail: metadata and protected-value requests both
  returned no-store 503 responses without the synthetic history value. After
  removing the trigger, retry succeeded and recorded its receipt. The temporary
  `receipt_failure.py` artifact had SHA-256
  `fa9611b4455fcfba73d709761b75a4bafea0b034cf5892446f29d8459666f953`;
  it is ephemeral, and the detailed command output remains in the Database &
  Migrations chat. Previously recorded 2.10-M evidence applies because backend
  files match `06cebd5`.
- **Security passed for synthetic scope:** independent focused SQLite checks
  passed 68 with three PostgreSQL-only skips, plus 14 authentication and
  permission checks. The review found no blocker in tested tenant, role, field,
  removed-record or protected-history boundaries. Matching earlier PostgreSQL
  and mixed-version evidence remains applicable.
- **Frontend passed within the tested Chrome scope:** Frontend & UX ran 91 tests,
  typecheck and build at `2783473`. In Chrome 159 against synthetic Django and
  Vite at 360px, creation, detail, editing, archive and restore, deletion and
  recovery, and school switching passed. Checked responses retained school IDs
  and omitted `person_id`. Revoking membership or clearing the session before
  archive restoration produced 403 and cleared the previous school's record and
  form. Keyboard Enter operated search, record selection, restore and submit;
  axe 4.14.1 reported zero violations on the tested archive restore form at 360px.
  The initial revocation assertion confused two synthetic students with the
  same name; the corrected school-specific number and form assertions passed.
- **Non-Chromium Safari lifecycle passed within the observed scope:** Frontend
  & UX subsequently used Safari 26.6.2 manually against isolated synthetic
  Django/SQLite and Vite at `2783473`. Writer login, create, single-term search,
  detail, edit, archive/restore, deletion/recovery and school switch passed;
  the same school number survived recovery, previous-school data cleared on
  switch, and the read-only user lacked writer/history controls and could not
  access the deleted-record route. Keyboard was used for the birth date and
  native selections. At 390×844, the list, search, table, pagination and school
  selector were visually within the viewport. The full keyboard-only journey,
  automated accessibility/overflow measurement and wider narrow-screen forms
  were not tested in Safari. Browser revocation was interrupted by an unavailable
  Safari window; the separate Chrome revocation check above passed. Server-side
  session invalidation returned Safari to sign-in, but an actual 60-minute idle
  period was not tested. Safari WebDriver was not used.
- **Combined-name search limitation:** In
  Safari the exact synthetic two-word name `Safari Synthetic` returned no
  results while `Safari` returned the record. The backend searches the complete
  query within individual name fields, rather than joining them. Roadmap &
  Decisions determined that the current Task 002 contract does not specifically
  define full-name token matching; authorised combined filters are scheduled as
  a post-2.10 advanced search slice. This remains a limitation, not a confirmed
  Task 002 defect or authorisation for expanded search.
- **CI & Release Verification local checks passed:** Django system check,
  migration drift, Ruff, `pip check`, Compose configuration validation and
  `git diff --check`. The synthetic prototype does not establish production
  security, legal-hold enforcement, live-data approval or Gate 3.

## 002.10-M mixed-version rehearsal — 12 December 2026

**Disposition: synthetic prototype verification passed**, subject to the
limits below; final Task 2.10 and live Gate 3 remain separate. See the
[completed rehearsal](#completed-prototype-maintenance-rehearsal) below.

**Earlier evidence, before the complete procedure:** Database & Migrations
rehearsed a populated upgrade on disposable synthetic PostgreSQL 17 from old
backend `2e1ff7398a971e21e1f9f091f19b3ab966deafd2` to
`06cebd5ff1ec35ec37cf922c326a1dd97d411570`. The backend is unchanged in
published `504cf2edeebb7f58fccf0fc311f141a979ba681b`. This is a database
handoff, not a CI run or independent security sign-off.

The old schema held six fictional students in two schools, including numbered
and legacy identifiers, archived state, contacts and audit history. After
`organisations.0002` and `students.0003`–`0007` were applied forward, comparisons
of prior student, contact and audit columns found no differences. Both school
number counters were 99, existing contact versions were 1, and legacy audit
values and reasons remained absent. The new application issued `BRS-0100`,
hid a deleted student with a 404, and recovered the same student with its
removed contact, status and audit intact. PostgreSQL rejected contact version
zero. Django system and migration-drift checks passed. No forward-only migration
was reversed.

A custom-format synthetic database dump was encrypted locally, decrypted and
restored into a separate disposable database. The restored rows, counters and
audit triggers were checked. A second dump captured a student while deletion
was active; after restore, ordinary detail returned 404 and authorised recovery
preserved Withdrawn status and the removed contact. This local exercise does
not establish independent off-host backups, production-grade authenticated
encryption or key custody, or live RTO/RPO. The synthetic CBC encryption used
for this exercise is not a production backup recommendation.

The old Django model, with owner database access, could read a logically deleted
student and removed contact. This demonstrates ORM exposure, not an HTTP
authorisation test. In a separate synthetic experiment a non-owner old role's
CONNECT and table rights were revoked and its existing database session was
terminated; that session failed and reconnect was denied while the owner could
still query. This demonstrates the constructed database credential fence only.
It does not demonstrate the actual deployment's ingress drain, process and
credential inventory, privileged access controls, or prevention of old versions
returning during recovery. Security reviewed the scripts but could not connect
to the disposable database for an independent rerun. Old-writer counter,
lifecycle and contact-version bypass and cross-school isolation after recovery
remain unverified. Failed or unverified fencing blocks release.

### Compatibility and recovery procedure

This is an AD-08 rehearsal procedure, not evidence that a deployment implements
these controls. The release owner must verify the actual deployment mechanisms.

1. Identify every application version, reader, writer, database credential and
   active session; notify affected users, protect unsaved work, close access and
   drain active work. Establish and verify an encrypted recovery point and the
   availability of the historical audit keys before proceeding.
2. Fence old writers before the `organisations.0002` number-counter backfill;
   retire incompatible readers and writers before contact removal and student
   deletion are enabled. Fence older writers before `students.0005` protected
   audit and `0007` contact-version enforcement. Verify actual process, traffic,
   credential and existing-session controls, including that retired versions
   cannot return. Restrict the audit runtime role from ownership, DDL, UPDATE,
   DELETE and TRUNCATE of protected audit tables.
3. On an isolated synthetic copy, seed a populated `2e1ff73` schema, retain
   snapshots of existing student/contact/audit columns, apply migrations forward
   with `06cebd5`, and compare snapshots, high-water counters, versions,
   constraints, lifecycle visibility and audit. Run Django system and migration
   drift checks. Exercise failure and recovery with only compatible code.
4. Restore a verified recovery point into a separate isolated database, retaining
   the matching audit keys. Check row and relationship integrity, hidden records,
   tenant boundaries, counters, audit values and guards before reopening access.
   If verification fails, keep traffic and old versions fenced; use an
   independently tested compatible roll-forward or restore path. Do not reverse
   forward-only migrations or restart an old reader against removed records.
   Reopen writes only after the required sign-offs.

The original synthetic scripts and dumps were retained at
`/private/tmp/schooladmin-210m-review.UidbzUz9` on the rehearsal host; they are
temporary and may disappear. No separate log was captured; command output is
in the Database & Migrations chat. The scripts use synthetic credentials and are
not a deployment runbook. Reproduction requires a fresh disposable PostgreSQL
17 instance, isolated old/new Git snapshots, synthetic data and test-only keys;
do not run the exposure or role-fencing experiments against shared databases.

### Completed prototype maintenance rehearsal

The owner authorised a maintenance-window procedure for the synthetic prototype
using Docker and PostgreSQL. Database & Migrations ran the retained
[procedure and scripts](../scripts/verification/210m/README.md) against fresh
disposable PostgreSQL 17, with old backend `2e1ff73` and new backend `06cebd5`
(identical to `504cf2e` under `backend/`). Existing populated-upgrade and
restore evidence above applies to those same backend files. The rehearsal scripts
were published at `2783473`; the hardened `old_bypass.py` SHA-256 is
`b5efa8f15791bb456d63de28d31da1d6e5d7e868752027def416b8a700e1e052`.

The controlled old Django process had a live connection using the separate
`synthetic_old` role. The migration administrator revoked its database CONNECT
and table and sequence privileges, including PUBLIC CONNECT, and terminated its
session. Its next query failed. Attempts to use that credential for number,
lifecycle and contact writes were denied at connection time before and after
the forward migration and against the separately fenced restored database.
Those probes cannot establish that an authorised old writer would enforce the
new rules. The hardened probe also failed as intended when access was allowed
or the error was unrelated. The new `synthetic_new` non-owner role, separate
from the migration administrator and restricted to SELECT and INSERT on audit
tables, issued and deleted a fictional student with protected audit. Following
local dump, test-only encryption and restore, that role confirmed ordinary detail
was hidden and recovered the student with audit preserved. Old access remained
denied. The old process was separately stopped, and the disposable container
was stopped. The written steps were rerun as controlled commands; the exit
cleanup trap's failure path was not independently exercised.

Security & Tenant Isolation independently exercised the constructed fence and
restored database, verified denial of the old live session and reconnect, and
confirmed that each tested school was denied the other school's records. A
deleted student remained hidden; after authorised recovery the removed contact
remained hidden and the foreign school was denied. Security signed off this
synthetic prototype scope with no remaining in-scope blocker. The procedure
controls the explicitly named old process, old PostgreSQL role and its sessions
in one disposable cluster; it does not inventory arbitrary processes or fence
owners/superusers. Application ingress drain, real deployment credentials,
off-host recovery, production encryption and key custody, live RTO/RPO and
Gate 3 remain unverified. The cleanup and security tests do not constitute a
production deployment or approval.

## Demo session API

Routes are under `/api/v1/auth/`. The backend uses Django session authentication. A session does not grant institution access on its own. Student requests still require an active institution membership matching `X-Organisation-Code`.

| Method | Path | Behaviour |
| --- | --- | --- |
| `GET` | `/session/` | Returns session state and sets the `csrftoken` cookie. Usable before sign-in. |
| `POST` | `/login/` | Accepts JSON `email` and `password`. On success, starts a session, rotates the CSRF token, and returns session state. |
| `POST` | `/logout/` | Clears the session and returns anonymous session state. |

Session state contains `authenticated`, `user` (an object with `id` and `email`, or `null`), and `memberships` (empty when anonymous). Each membership includes `role` and an `organisation` with `id`, `code`, `name`, and `type`. The response includes only active memberships in active organisations. BHA oversight memberships are distinct from institution memberships.

Send the current CSRF cookie value in the `X-CSRFToken` header for login, logout, and authenticated writes. Read the new cookie after sign-in. The server expires an idle session after 60 minutes and checks current access on the next request after revocation. Expected login errors include `400` for invalid input, generic `401` for invalid credentials, `403` for CSRF rejection, and `429` for throttling. The five-failure limit per email and per IP in five minutes is process-local and may overshoot under concurrent attempts.

## Institution API

Routes are under `/api/v1/students/`. Require authentication and an active institution membership matching `X-Organisation-Code`. Writes require institution administrator or administrative staff membership. The role is evaluated in the selected institution. BHA-only and platform-only users have no access through these routes.

| Method | Path relative to `/api/v1/students/` | Behaviour |
| --- | --- | --- |
| `GET` | `/` | Supports `q`, `status` and `include_archived=true`. Archived records are omitted by default. Always returns a paginated envelope. |
| `POST` | `/` | Creates a student with a server-issued `student_number`. See [student creation](#student-creation-0026). |
| `GET`, `PATCH` | `/{student_id}/` | Reads or edits a selected-school record. `PATCH` requires the current `version`. |
| `POST` | `/{student_id}/archive/` | Requires the current `version` and preserves lifecycle status. |
| `POST` | `/{student_id}/restore-archive/` | Restores an archived record with current `version` and an explicit `status` of `active`, `completed`, or `withdrawn`. Requires an own-school writer. |
| `POST` | `/{student_id}/delete/` | Recoverably deletes an own-school student using the current `version`. |
| `GET` | `/deleted/` | Lists recoverable own-school students for writers, paginated at 25. |
| `POST` | `/{student_id}/restore-deleted/` | Restores an in-window deleted student using the current `version`, preserving the prior archive and status state. |
| `GET` | `/{student_id}/history/` | At 2.8, this returned audit metadata to active same-school memberships, including read-only. The [protected history contract](#protected-student-history-0029a3) restricts both modes to own-school writers and offers paginated before/after values. |
| `GET`, `POST` | `/{student_id}/emergency-contacts/` | Lists or adds contacts under the selected student. `HEAD` is read-only. |
| `PATCH` | `/{student_id}/emergency-contacts/{contact_id}/` | Edits a contact only under its exact parent. Archived records reject contact writes. |

Invalid writes return `400` with safe validation errors. Role or membership denials return `403` for authenticated callers. Missing, malformed and out-of-scope record IDs use generic `404` responses. Stale writes return `409` with refresh guidance. Database errors use safe responses without SQL or internal diagnostics.

Archive restoration returns the existing student detail shape and retains the student ID, contacts and history. It clears the archive fields, increments the version and atomically records a protected `student.archive_restored` event. A current-version request for a non-archived student returns `409`. A retry with a stale version returns `409` and requires a refresh. The separate reasoned-reactivation rule for non-archived students remains in effect.

### Recoverable student deletion (002.9C-S school path)

The expiry-display fix at `d01f3b6` is included in published `988cdf5`. Displayed rows are hidden at the device's recovery deadline and the list is revalidated. The server enforces the recovery deadline. If a device clock is ahead, a still-recoverable row can be hidden until the clock is corrected; the interface prompts staff to check the clock. CI & Release Verification independently tested `d01f3b6`: PostgreSQL 150 passed, SQLite 145 passed with five PostgreSQL-only skips, and frontend 86 passed. Clean PostgreSQL migration, Ruff, Django, drift, typecheck and build passed. The backend and frontend code is unchanged at `988cdf5`, where both [GitHub CI jobs passed](https://github.com/bamswag/School-Admin/actions/runs/47856441923). Database & Migrations confirmed the backend is byte-identical to `332cf60`, where it independently verified reverse-order lifecycle races and a request crossing expiry while waiting for a PostgreSQL row lock. Security reviewed the final expiry diff. Frontend & UX verified actual deadline passage in Chrome and Brave at `988cdf5`, including one subsequent refresh and focus moving to the heading. Axe reported zero violations on populated and empty recovery views at 360px in each browser. The clock-ahead browser check confirmed that the server retained the eligible row while the interface displayed guidance. Brave and Chrome are Chromium-based; a non-Chromium engine remains unverified. Manual screen-reader testing was not performed and is no longer required by owner decision. See §24.3 for acceptance and publication status.

The owner subsequently separated this school path from the future privileged platform path, 002.9C-P. The latter is outside prototype-only 2.10 acceptance and is not implemented by this contract. Confirmed future hold policy is recorded in the [decision register](../School%20Admin%20Project%20Decisions.md#owner-decision--split-school-and-privileged-deletion); this school checkpoint does not demonstrate hold enforcement or live approval.

Own-school institution administrators and administrative staff may delete a student with `POST /{id}/delete/` and `{version}`. Success returns `id`, `deleted_at`, `restore_until` and the new `version`. The student is excluded from ordinary lists, detail, history and contact routes, including archived discovery. `GET /deleted/?page=1` returns `{count, next, previous, results}` with 25 recoverable records per page. Items contain `id`, `student_number`, `legal_first_name`, `legal_last_name`, `deleted_at`, `restore_until` and `version`.

`POST /{id}/restore-deleted/` accepts `{version}` and returns the ordinary student detail. Restoration before the 48-hour deadline retains the original ID, status, archived state and contacts. Missing, foreign and expired records return generic `404`; stale versions return `409`. Each successful change increments the version and commits a protected audit event in the same transaction. No physical deletion is performed. Fence all older readers and writers before enabling deletion. The forward-only `students.0006_student_recoverable_deletion` migration preserves existing records. The platform path requires separately reviewed MFA, confirmation, restricted audit and hold safeguards.

### Archive restoration verification (002.9B)

CI & Release Verification independently tested local commit `06d1395d59b10dd1946341c27acc4a52345ca9bd`: PostgreSQL 17 full suite 145 passed; SQLite 140 passed with five PostgreSQL-only skips; frontend 72 passed, with typecheck and production build passing. Ruff, Django checks, migration drift and the commit diff check passed. Database & Migrations independently tested PostgreSQL lock races and audit rollback on the matching implementation, with 36 focused passes; Security & Tenant Isolation found no in-scope blocker. Frontend & UX reported a synthetic Chrome/keyboard journey and zero axe violations on tested views at 360px. Frontend revocation during restore, manual screen reader, other browsers and GitHub CI remain unverified. See [§24.3](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap) for current implementation and push status. The separate 9A.3 revised-view PostgreSQL failure-injection rerun remains unverified.

**Historical baseline at `51d34a3`:** whole-profile PATCH used the loaded version, while contact PATCH had no per-contact version precondition. Reactivation and no-op handling changed in 002.9A.2; protected history followed in 002.9A.3 and school deletion recovery in 002.9C-S. At that historical baseline, full school detail and the legacy list included central `person_id`. Contact safeguards and identifier minimisation were subsequently implemented in 2.10-C/I; guarded platform operations and public correction links remain planned.

### Student listing pagination (002.5)

#### 002.10-I central identifier compatibility inventory

At `9dcbc3e`, the compact student list and deleted-student discovery omit the
central `person_id`. The shared full-record serializer exposes it in student
detail, creation, update, archive, archive restoration and deleted-student
restoration responses. The central `Person` foreign key is an internal data
relationship and must remain intact. Protected audit values use an allowlist
that does not include that relationship.

Repository searches and the Frontend & UX inventory found no frontend use of
`person_id` or `personId`; school flows use the student record ID. The owner
authorised the cutover for this synthetic, non-production project and is unaware
of external consumers of the affected school endpoints. That is not independent
proof that no external consumer exists. No known consumer was found in the
repository. The candidate removes `person_id` from the shared full-record
serializer while retaining the central foreign key and school record IDs.

The synthetic regression failed before the serializer change and passed after
it; it covers shared-person records across two schools, lifecycle responses,
contacts and both history modes. Create and update reject `person` and
`person_id`. A local full SQLite run passed 161 tests with five PostgreSQL-only
skips; the final test-only extension passed separately. Ruff, Django checks,
migration drift, dependency consistency and Git diff checks passed. Security
& Tenant Isolation independently reported no in-scope disclosure blocker.
Frontend & UX passed 91 tests, typecheck and build, and exercised the real
candidate in synthetic Chrome across creation, editing, archive and recovery,
and school switching. CI & Release Verification independently ran the full
suite against the same implementation and initial regression: PostgreSQL 17.12
166 passed and SQLite 161 passed with five PostgreSQL-only skips. Clean
PostgreSQL migration through 0007, Django and migration drift checks passed.
The final expanded privacy regression passed separately on both databases.
The reviewed code and tests were published at `06cebd5`; GitHub CI for that
revision remains unverified.

#### 002.10-P consumer inventory and cutover status

At baseline `988cdf5`, the repository's student list UI in `frontend/src/Students.tsx` requests `page` and consumes the paginated envelope. Student creation uses the same collection URL with `POST` and is a separate request contract. Student detail, history, contact, archive and deleted-student routes are separate consumers. The school-scope request helper accepts student API paths but does not itself parse list responses.

Backend regression consumers still exercise the legacy collection array. These include `tests/test_student_api.py`, `test_student_crud.py`, `test_archive_restore.py`, `test_student_isolation.py`, `test_emergency_contact_lifecycle.py` and the compatibility assertion in `test_student_pagination.py`. Some depend on full list fields such as `emergency_contacts`, so migration must preserve their assertions through an authorised detail request or an equivalent explicit regression. Existing pagination tests also request sizes 1 and 500, which require deliberate updates for the 25/50 contract.

Repository search identifies internal callers and fixtures only. On 9 December 2026 the owner confirmed through Roadmap & Decisions that no external users consume this API. This resolves the external-consumer gate for the authorised cutover. Internal callers and tests must still be migrated and verified, and the cutover must pass the scoped and large-dataset checks.

`GET /api/v1/students/?page=1` returns `{count, next, previous, results}`. Navigation links are URLs or `null`. `count` is the total matching the selected institution and the requested filters, before slicing the page. Ordering is by `legal_last_name`, `legal_first_name`, then `id`. Each paginated row includes only `id`, `student_number`, `legal_first_name`, `legal_middle_names`, `legal_last_name`, and `status`.

The collection always returns the paginated envelope. `page` defaults to 1 and `page_size` defaults to 25. The supported page sizes are 25 and 50. Invalid, blank or unsupported values return a field-keyed `400`; pages past the last return `404`. An empty first page returns `200` with `count: 0` and an empty `results` array. Supply the selected institution header on each request. The detail endpoint retains its existing response and access rules.

The owner confirmed there are no external users of this endpoint. Internal UI and regression callers are migrated to the paginated envelope. Clients needing contact or other full-record fields use the authorised student detail endpoint.

The 002.10-P candidate published at `bdec6cd` passed 156 backend tests on disposable PostgreSQL and 151 on SQLite, with five PostgreSQL-only skips. All 88 frontend tests, typecheck, build, Ruff, Django checks, migration drift, dependency consistency and Git diff checks passed. Database & Migrations independently traversed a synthetic PostgreSQL dataset of 1,203 and 623 records across two schools, confirming 25/50 page ordering, scoped counts, filters and links. Security & Tenant Isolation found no tenant, field or privilege-isolation blocker. Frontend & UX verified the candidate against a live synthetic Django backend in Chrome, including the default page, unsupported page size, 50-row paging, archive search and school switching. [GitHub CI](https://github.com/bamswag/School-Admin/actions/runs/48385160748) is in progress; its outcome is unverified.

## Local test evidence

### 002.5 student listing checkpoint `6e112e8`

Backend & API reported 14 focused pagination tests and 95 full backend tests passing on SQLite, with one PostgreSQL-only lock test skipped. All 96 backend tests passed on disposable PostgreSQL 17. Coverage includes the 25/50 page sizes, stable ordering and navigation links, tenant-filtered counts, existing filters and archive exclusion, minimal row fields, membership switching and revocation, and compatibility with the legacy list and detail endpoints. Ruff, Django checks, migration drift and Git diff checks passed.

CI & Release Verification reran the SQLite suite, Ruff, Django checks, migration drift, and the frontend tests, typecheck and build. All 23 frontend tests passed. The independent security review confirmed the fix that clears the previous student detail route after session expiry. The [2.5 roadmap entry](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap) records browser evidence and remaining checks.

Separately, both [GitHub Actions jobs](https://github.com/bamswag/School-Admin/actions/runs/46214502276) passed at `efb6942`. The backend log records 96 PostgreSQL tests; Django checks, migration drift and Ruff passed. Frontend tests, typecheck and build passed in CI. Browser, accessibility and production checks are separate.

### 002.3 authentication checkpoint `c78c81a`

The Backend & API handoff reports a clean migration apply on disposable PostgreSQL 17.12, **14 focused tests passed**, and **82 full backend tests passed**. Both session tests deferred from 002.2D passed. The lead also ran 14 focused tests on SQLite. Independent Security & Tenant Isolation review cleared the Basic authentication alternative path after it was removed and passed 39 focused authentication and isolation tests on SQLite. Ruff, Django system checks (local and production configuration), migration drift, and Git diff checks passed.

### 002.2D backend checkpoint `a822b7c`

This checkpoint integrates migration repair `2e1ff73` and stabilisation `2c9b56e` with the reviewed 002.2B isolation and 002.2C validation and integrity changes. The snapshot predates the 2.3 authentication commit.

Built an isolated snapshot from `git archive 2c9b56e backend` plus the seven reviewed student code and test files in this checkpoint. The committed authentication tests were left intact. The earlier 81-pass PostgreSQL run included pending 2.3 work and is baseline evidence for that combined working tree.

| Full backend suite | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| PostgreSQL 17.12 | 72 | 2 | 0 |
| SQLite | 71 | 2 | 1 |

PostgreSQL applied all migrations on a disposable database, including `students.0001` and `students.0002`. Pytest then created a clean test database. Passing cases covered student creation, editing, search, archive, emergency contacts, institution and role isolation, unauthorised-access denial, uniqueness and foreign keys, late-failure rollback, and concurrent stale-write handling. The concurrent test observed the second PostgreSQL session waiting on the first session's row lock and verified one saved version increment and one audit event. SQLite skipped that PostgreSQL-only test.

Both full suites exited 1 for two existing tests. Both names also failed on an untouched SQLite snapshot of `2c9b56e` with the same cause. `GET /api/v1/auth/session/` returned `404`, so the tests raised `KeyError: 'csrftoken'` before login. The tests were preserved at this checkpoint and passed at the later 2.3 checkpoint.

- `tests/test_permissions_and_auth.py::test_session_login_logout_and_memberships`
- `tests/test_permissions_and_auth.py::test_login_errors_are_generic_and_throttled`

Ruff, Django system checks and migration drift passed. Django checks and drift ran on both databases. `python -m pip check` reported no broken requirements in the Python 3.12.10 test environment. `git diff --check` passed.

To reproduce from the committed checkpoint, use the versions in `backend/requirements.lock` and run from `backend/`. For PostgreSQL, set the local `POSTGRES_*` variables for a disposable PostgreSQL 17 instance with permission to create a fresh test database, then run `python manage.py migrate --noinput` and `python -m pytest -q -ra --tb=short --create-db`. With `POSTGRES_DB` unset, the same pytest command uses SQLite. Run `ruff check .`, `python manage.py check`, `python manage.py makemigrations --check --dry-run` and `python -m pip check` in the same test environment.

## Student creation (002.6)

`POST /api/v1/students/` requires a current session, `X-CSRFToken`, and
`X-Organisation-Code` for an institution where the caller is an administrator
or administrative staff member. Send `legal_first_name`, `legal_last_name`,
and `date_of_birth` (ISO `YYYY-MM-DD`). The existing middle names, gender,
nationality, email, phone, address fields, and nested emergency contacts
remain optional. Future dates of birth return a field-keyed `400`.

Success returns `201` with the existing student response, including the
record UUID in `id` and the assigned school ID in `student_number`.
Existing IDs are preserved. Clients that previously sent `student_number`
must remove it from create and update requests. Supplying the server-owned
field now returns a field-keyed `400`, including when its value is null.

The forward-only `organisations.0002_student_number_high_water` migration
initialises each school's counter at its highest existing matching suffix
without renumbering records. Stop old API writers during the migration and
start the new code afterwards. The selected school's counter advances in the same transaction
as the student, unverified person, and creation audit event. Failed saves roll
back all four changes, and archiving or removing a record does not reset the
counter.

## Student editing (002.7)

The editor at `/app/students/:id/edit` uses the existing GET and PATCH
`/api/v1/students/{id}/` endpoints. It submits only changed legal name,
date of birth, gender, nationality, email, phone, and address fields, plus
the integer `version` that was loaded into the form. It sends the selected
`X-Organisation-Code` and current `X-CSRFToken`. Success is `200` with
the saved record and incremented version. The editor keeps identity,
institution, status, archive, history, and contacts outside its save payload.

Validation failures use field-keyed `400` responses. The existing API returns
`403` for a missing writer permission and generic `404` for unavailable
records. An archived record or a stale version returns `409` with distinct
`detail` text. A stale edit retains its draft while the user fetches and
compares the latest version. Loading the latest version requires confirmation
and a subsequent save requires a new explicit action.

The backend write path is unchanged. PostgreSQL contention was verified at
`a822b7c` and covered by the 2.6 PostgreSQL suite at `b15ff00`.

## Emergency contacts (002.8)

Use `/api/v1/students/{student_id}/emergency-contacts/` with the selected
`X-Organisation-Code`. `GET` lists active contacts. `POST` adds a contact and
`PATCH {contact_id}/` edits one. The fields are `full_name`, `relationship`,
`phone`, optional `email`, and optional `is_primary`. Write requests use the
current `X-CSRFToken`. Only institution admins and administrative staff can
write or access recovery for a non-archived student.

The 002.10-C candidate adds a server-controlled integer `version` to contact
responses, starting at 1. Contact `PATCH` requires the loaded version. A stale
version returns `409` with refresh guidance, even when the submitted fields
match current values. A valid no-op preserves the contact timestamp, version
and audit events. A meaningful edit increments the contact version and records
its protected audit event atomically. Contact edits do not increment the student
profile version. Removal and restoration each advance the contact version, so
an edit loaded before either transition cannot overwrite the restored contact.
Creation rejects client-supplied versions, including nested contact creation.
The `students.0007_contact_version` migration sets existing contacts to version
1, including removed contacts, and is forward-only. Fence and retire older
application writers before enabling this contract. Mixed-version rollout and
recovery remain subject to 2.10-M verification.

The 002.10-C candidate published at `9dcbc3e` passed 162 backend tests on
disposable PostgreSQL and 157 on SQLite, with five PostgreSQL-only skips.
Frontend passed 91 tests, typecheck and build. Ruff, Django checks, migration
drift, dependency consistency and Git diff checks passed. Database & Migrations
verified the populated upgrade, rollback, constraint and PostgreSQL write races.
Security & Tenant Isolation found no tenant, role or protected-audit blocker.
Frontend & UX verified a synthetic two-session stale-conflict and explicit reload
in Chrome; axe found zero violations on the tested conflict view at 360px.
[GitHub CI](https://github.com/bamswag/School-Admin/actions/runs/48618725366)
is in progress; its outcome is unverified.

`POST {contact_id}/remove/` returns `200` with `id`, `removed_at`, and
`restore_until`. `GET removed/` lists contacts eligible for recovery with those
three fields plus `full_name`. `POST {contact_id}/restore/` returns the full
active contact with the same ID. Undo expires 48 hours after removal and needs
a free slot. A restored contact comes back as regular if another is primary.
Removal hides a contact from ordinary responses and frees its slot immediately.

The maximum is two active contacts. A nested create above the limit returns a
field-keyed `400`; adding or restoring when full returns `409` with
`This student already has two emergency contacts.` Archived students remain
viewable and return `409` for otherwise eligible contact writes. Role denials
return `403`; unavailable, expired, foreign and wrong-parent contacts return
generic `404`s. Each successful write commits its audit event atomically.

Apply the forward-only `students.0003_emergency_contact_recovery` migration
with old application instances stopped. Once removal is enabled, keep old
instances retired during recovery or rollback because their serializers can
expose removed contacts. Existing rows remain active, and the
one-primary constraint applies to active contacts. Inspect the target database
for legacy students over the cap before rollout; retain their contacts and
block adds or restores until a slot is free. The checkout's local SQLite file
had no contact table, so a populated local count could not be verified.

Verification on the `b0e7c4d` baseline: 114 backend tests passed on disposable
PostgreSQL, including contested adds and add versus restore. SQLite passed
110 tests and skipped four PostgreSQL-only lock tests. Independent database
verification preserved three legacy contacts through a populated upgrade and
confirmed the one-primary constraint, rollback and actual lock contention.
Django checks, migration drift, Ruff and Git diff checks passed.

Frontend & UX reported 47 tests passing, plus typecheck and production build.
Chrome against migrated synthetic data covered add, edit, removal, restore,
read-only and archived views, and school switching with a draft. Keyboard
checks passed, and axe reported no violations on the tested contact form,
validation and recovery states at 360px. Manual screen reader tests, other
browsers, and GitHub CI remain unverified.

## Protected student history (002.9A.3)

`GET /api/v1/students/{id}/history/` retains its metadata array. Add
`include_values=true` and optional `page` for a `{count, next, previous, results}`
envelope with 25 events per page, newest first. An active institution admin or
administrative staff membership in the selected school is required in both modes.
Each successful read commits a separate receipt before returning the response.
History responses use private, no-store caching directives.

Rich events include `values_available`, `subject`, `student_version` and
`changes`. Legacy events retain their metadata and use `false` and `null`
for these fields. New events include an explicit student or contact subject,
the effective student version, and field-keyed `before` and `after` values.
An empty string means a saved blank value. `null` represents an absent value,
including the before state on creation. Nested contacts produce their own
creation events. Reactivation reasons retain their existing storage semantics
and stay outside both history projections. Missing keys, failed decryption or a
failed audit receipt produce a generic `503` with no history data.

For a fresh **disposable synthetic database**, set a dedicated audit keyring
before exercising student/contact writes. This command generates a synthetic
key without printing it. Keep the same keyring when reusing that database.

```sh
export STUDENT_AUDIT_KEYRING="$(.venv/bin/python -c 'import json, secrets; print(json.dumps({"active":"synthetic-1","keys":{"synthetic-1":secrets.token_urlsafe(32)+"="}}))')"
```

Supply the keyring externally as JSON with `active` and `keys`. Each value
in `keys` is a padded URL-safe Base64 encoding of 32 random bytes. When
rotating, add a fresh key ID and retain the old entries for reads. Losing an
old key makes its history pages unavailable. The audit envelope uses AES-256-GCM
and binds the ciphertext to event, school, student, actor, operation and
changed-field metadata. PostgreSQL append-only guards protect the outer
timestamp and order. Database owners, superusers and DDL authority can bypass
database-level protections. The envelope does not prove that an entire row
has never been removed by such an actor.

Fence old writers and run the additive `students.0005_protected_audit_history`
migration from the migration role. Keep the previous writers retired and use a
compatible roll-forward for recovery. Migration reversal is refused to protect
stored ciphertext and receipts. Use a distinct, non-owner PostgreSQL runtime
role with no inherited owner, DDL or `TRUNCATE` privileges on either audit table.
After granting normal application privileges, restrict the audit tables and
verify the resulting grants, including any inherited roles and database defaults.

```sql
REVOKE ALL ON students_auditevent, students_audithistoryread FROM PUBLIC, school_runtime;
GRANT SELECT, INSERT ON students_auditevent, students_audithistoryread TO school_runtime;
GRANT USAGE ON SEQUENCE students_audithistoryread_id_seq TO school_runtime;
```

Run protected history with Django debug and database statement/parameter logging
disabled. Keep server diagnostics from logging failing row details. Existing
reactivation reasons remain outside the encrypted envelope and require the same
database access controls as other plaintext fields. Live key custody, backup
recovery, retention and legal holds remain gated.
