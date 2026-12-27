# Horseracing School Admin Project
## Consolidated Product Master Plan and Codex Reference — Decisions Through Section O

**Document ID:** HSRMS-MASTER-001  
**Version:** 2.3 (three-round architecture consolidation)\
**Originally prepared:** 18 November 2026  
**Updated:** 15 December 2026\
**Owner:** Independent software developer / prospective SaaS provider  
**Status:** USER-CONFIRMED DESIGN BASELINE; TASK 002 SYNTHETIC PROTOTYPE COMPLETE; TASK 003 ON HOLD; stakeholder and legal approvals pending\
**Delivery context:** Original one-month fictional-data prototype aspiration. Current Task 002 evidence and sequencing are tracked in §24.3.\
**Expected users:** BRS, SRA, NHC, The National Stud, and authorised BHA consumers (all prospective, not customers under contract)

> **AUTHORITATIVE RULE FOR CODEX:** This document, alongside `School Admin Project Decisions.md`, is authoritative for the *owner's confirmed intentions*, not for facts or requirements unverified with institutions, the BHA, legal advisers, or technical tests. Labels below have strict meanings. Never convert a proposal or TBD into a confirmed requirement. If a conflict arises, stop on the conflicting feature, record the conflict, and ask the owner. **Do not start Task 003** or implement planning requirements until the owner explicitly authorises it. Do not implement the full project in one unsupervised pass. Follow the phase gates and test criteria.

## 0. How to read this document: evidence, scope and priority

### 0.1 Authority and status

- **[CONFIRMED BY OWNER]** The owner explicitly chose this product outcome, including subsequent Sections A–O and final follow-ups. This is **not** legal/stakeholder approval.
- **[REPORTED IMPLEMENTED]** A historical implementation report. Use repository, test and GitHub evidence to determine current status.
- **[ENGINEERING RECOMMENDATION]** Proposed technical implementation for an approved outcome; Codex may choose an equally safe, tested approach after inspecting the code.
- **[STAKEHOLDER / LEGAL REQUIRED]** Requires actual institution/BHA approval, contract, data-protection review, or vendor verification before real data.
- **[DEFERRED]** Intended later capability; inclusion in this plan is not permission to code it now.
- **[OUT OF SCOPE]** Not part of the planned system.
- **TBD** An open implementation or external decision; document safe interim behaviour, do not guess.

**Milestones:** `P0-DEMO` = synthetic-data prototype; `P1-EVALUATION` = capabilities to trial with institutions using permitted data; `P2-PRODUCTION` = contractual/privacy/security requirements before any live personal data. The original one-month goal was a prototype ambition, not a production deadline.

**Authority order:** The latest explicit owner decision governs the affected issue; then the earlier six discovery sections; then engineering proposals. The updated discovery register records chronology. Institutional contracts/law may restrict live deployment even when the product behaviour is confirmed.

**Administrator MFA decision:** Human platform and BHA administrators require MFA; where this application implements the second step, use expiring, one-time codes sent to their verified registered email after secure primary authentication. Ordinary school staff MFA is optional unless the institution requires it; SSO follows institutional policy. BHA machine credentials do not use human email codes. This is a confirmed design choice, not an implementation or production assurance claim. See the [decision and security caveat](School%20Admin%20Project%20Decisions.md#confirmed-mfa-method--email-delivered-one-time-codes).

**Pending interpretation:** The confirmed BHA approval threshold is 150, but historical references use both rows and student records; consolidated and repeated-row counting is not settled. Likewise, same-school identity associations for graduate counts and a same-date intake exception are unapproved. See the [pending decisions](School%20Admin%20Project%20Decisions.md#pending-owner-decisions--three-planning-ambiguities); do not implement proposals or assume current wording resolves these cases.

### 0.2 Current execution state

| Item | Known status |
|---|---|
| Task 001 | Foundation present in baseline `57408d1`: Django/DRF tenant-scoped read API, base models, synthetic seed, React/Vite scaffold, Docker/CI configuration |
| Task 002 | **Complete for the synthetic prototype.** Final verification passed at `2783473`; see §24.3. Live approval and 002.9C-P remain separate. |
| Task 003 | **NOT AUTHORISED; ON HOLD.** This document update is not a Codex implementation command |
| Environments | **One development environment** for now, using fictional data only |
| Real institutional participation | No school/BHA adoption or data-sharing agreement verified |
| Real BHA data sharing | **Disabled until formal approved sharing arrangements**; synthetic grants may demonstrate how baseline policy would work |

### 0.3 Scope and core boundaries

1. Exactly four education institutions: **British Racing School (BRS), Scottish Racing Academy (SRA), National Horseracing College (NHC), The National Stud**. **BHA is an oversight consumer, not a school.**
2. Current student-record MVP: registration, authorised record CRUD, fields, history, status, archive, recoverable deletion, imports, BHA approved search/identity/exports. Courses, enrolments and retention/performance analytics are approved as a separate future scope only, without development authorisation or changes to the current roadmap. **No** courses or analytics in current work; no attendance, qualification, placement, finance, student accounts or V1 document uploads.
3. One website and one PostgreSQL database, with independent school-owned records and strict Django permission/tenant enforcement; evaluate PostgreSQL Row-Level Security as defence in depth.
4. No student data from a real school in development/test demos. No invented BHA integration or sharing authority.
5. Institution staff handle possible duplicate students within their school; **all authorised BHA staff** handle cross-school identity verification/link/unlink.
6. The planned platform administrator has **direct cross-school read, edit and recoverable delete** powers under a separate privileged path. Mandatory MFA, protected audit and institutional/legal approval are prerequisites for live use. Ordinary school users remain tenant-scoped.
7. See §3 and the [decision register](School%20Admin%20Project%20Decisions.md#architecture-decisions--30-november-2026) for Sections A–O and three architecture rounds. The formal supersession matrix resolves older wording. Product outcomes, engineering designs, actual implementation and live approvals are distinct.

### 0.4 Project-wide safety and task reading

Before any repository change, read `AGENTS.md`, this section, the relevant [roadmap entry, dependencies and next handoff](#243-task-002-completion-roadmap), and all requirements, approved decisions, contracts and verification gates applicable to the task. Read [README setup](README.md#local-setup) when needed. Inspect the current Git baseline and task-relevant files and tests. Expand reading when other areas, cross-cutting concerns or ambiguities are involved; stop affected work and raise unresolved requirements or conflicts with Roadmap Organisation. A task-specific reading path does not override a separately required audit, review or gate. The full master plan and [decision register](School%20Admin%20Project%20Decisions.md) remain authoritative references, not optional summaries.

- Work only within the expressly authorised task and milestone; Task 003 remains on hold. Do not invent requirements or treat future design as permission to implement it.
- Use synthetic data only. Do not add real institutional data, credentials, workflows or integrations without authorisation. Owner-supplied or otherwise authorised institutional logos are permitted; obtain applicable institutional permission before public use and do not imply endorsement. No student accounts, document uploads, courses, attendance, assessments, qualifications, placements, finance or training analytics.
- Enforce school ownership and tenant, role and field isolation server-side. BHA is a separate oversight consumer, not a school; no personal fields without an active approved grant, and no real-data disclosure without formal lawful approval. Any tenant, field or privilege leak blocks release.
- Preserve approved decisions, independent reviews and applicable release gates. Real data and live use require the governance, security and operational approvals in §§16–17 and 27. Report unverified claims as unverified; never infer school/BHA approval.

### 0.5 Document navigation

| Need | Read |
|---|---|
| Current status, dependencies and next handoff | [Current project status](#current-project-status--remaining-development-roadmap); [§24.3 Task 002 history](#243-task-002-completion-roadmap); [Workflow V2](docs/feature-development-workflow.md) |
| Requirements, workflows and permissions | [§4 requirements](#4-functional-requirements-with-acceptance-criteria-current-design), [§8 security boundaries](#8-permissions-role-matrix-and-security-boundaries), [§9 workflows](#9-core-application-workflows), and the affected task sections |
| Approved decisions and historical precedence | [Decision register](School%20Admin%20Project%20Decisions.md), including its [supersession matrix](School%20Admin%20Project%20Decisions.md#supersession-matrix); [decision log](docs/decision-log.md) |
| Existing API contracts and revision-specific checks | [Backend API verification record](docs/backend-api-verification.md); other verification records linked from the roadmap as applicable |
| Research and its limitations | [§25 research sources](#25-verified-research-sources-and-verification-caveats) |
| Decisions, requirements and risk traceability | [§29 traceability](#29-decision-traceability-and-risk-controls); [§23 open decisions](#23-remaining-decisions-and-approval-ownership) |
| Future work and release gates | [§28 future workstreams](#28-dependency-driven-future-workstreams); [§27 milestone gates](#27-end-to-end-milestone-gates) |
| Separate future scope | [Courses, enrolments and student retention analytics](docs/proposed-student-retention-analytics.md) — owner-approved future scope, planning only and outside the current MVP and roadmap. Read-only individual downloads remain a proposed permission change requiring security/privacy review and further approval. |
| Future course and enrolment decisions | [AN-01 course/intake planning](docs/future-an-01-course-intakes.md), [AN-02 enrolment decisions](docs/future-an-02-enrolment-progress.md), and [later Rounds A/B and 7–9](docs/future-an-planning-rounds-a-b-7-9.md); AN-05 owns detailed analytics calculations. Planning only, not implementation tasks. |

### Current Project Status & Remaining Development Roadmap

**Snapshot:** On 15 December 2026, local and GitHub `main` were verified at [`ac1619b`](https://github.com/bamswag/School-Admin/commit/ac1619bcea031ce289a7fac4dbb686976aa29dfc); [CI run 49399596618](https://github.com/bamswag/School-Admin/actions/runs/49399596618) succeeded. The final synthetic prototype evidence is for `2783473` in [§24.3](#243-task-002-completion-roadmap). Check Git before work; this snapshot is not proof of later changes.

| Milestone | Current state and boundary |
|---|---|
| Synthetic student-record prototype, Task 002 | Complete within accepted synthetic scope; foundation, school workflows and final verification evidence are in [§24.3](#243-task-002-completion-roadmap). |
| Prototype final verification, 2.10 | Synthetic prototype gate passed at `2783473`, with limitations in §24.3. 2.9C-P and live Gate 3 remain separate. |
| School evaluation | Planned, not implemented end-to-end; Task 003 remains on hold. Public intake, review, fields and other workflows need separate authorisation and Gate 1. |
| BHA and privileged platform | Deferred; no approved live data sharing or privileged platform deletion. Synthetic work requires a separate task; live use requires stakeholder/legal approvals and applicable Gates 2–3. |
| Courses, enrolments and analytics | Approved future scope only, implementation unauthorised. Pending owner interpretations are linked in §0.1 and §28. |
| Production and adoption | Not ready; contracts, privacy, security, operational and recovery evidence remain open. No real student information is authorised. |
| Out of scope | Attendance, qualifications management, placements, finance, student accounts and document uploads; future courses do not authorise these. |

**Active-work tracker:** Task 002 synthetic prototype verification passed at `2783473`. Roadmap Organisation owns planning; Features 3.1–3.4 and the custom-fields delivery of 3.5 are separately owner-authorised. The 3.5 visibility delivery and other Task 003 features remain on hold. Features 3.1–3.4 are published with their separate acceptance and verification statuses below; 3.5 custom-fields work has started. The next product direction is SRA-focused administrative usability, with a planned synthetic demonstration to Hannah on **5 January 2027**; the meeting date is owner-provided, not independently confirmed, and does not set an evaluation-MVP deadline. Actual SRA workflows and MVP needs require stakeholder feedback; there is no adoption or live-data approval.

### Central feature register — Section 3: SRA Administrative MVP

**Planning inventory approved.** Features 3.1–3.4 and the custom-fields delivery of 3.5 have individual owner authorisation; 3.5 visibility controls and other items remain **Proposed / awaiting individual approval**. The delivery lead for each authorised feature is **Feature Implementation**; **Testing** coordinates required independent verification. Roadmap Organisation owns this single register. Record the brief, implementation status, dependencies, owner approval, tested revision, reviews and publication evidence separately. The shared system must remain tenant-isolated across all four prospective schools; do not hardcode SRA into shared logic.

| Feature | Priority and objective | Dependencies and work-package mapping | Status / approvals |
|---|---|---|---|
| **3.1 Student Records Workspace** | High; January demonstration candidate: improve table/card browsing, status filtering, actions, pagination and school switching; no Contact column in the table. | Existing student list and pagination; **RW-VIEWS**. Table/card precedes Gate 1. The compact API omits contact data; authorised profile contact visibility remains subject to school rules. | Implemented and reported pushed at `c8139bd`; local `main` and cached `origin/main` match. Independent candidate tests and security review reported; reviewed student UI and isolation-test blobs match the commit. GitHub CI and owner visual acceptance unverified; publication is not acceptance. See [evidence](docs/backend-api-verification.md#feature-31-student-records-workspace--22-december-2026). |
| **3.2 Student Profile & Record Management** | High; January demonstration candidate: cohesive desktop profile, editing, contacts, history and lifecycle; all existing fields and actions retained in labelled sections. | Existing Task 002 record, contact and history services; STU-01–06/10. | **Awaiting Verification:** implementation published at [`d9fa129`](https://github.com/bamswag/School-Admin/commit/d9fa12945e228c00356281fffb110993b4c1dcdd), including the optional gender dropdown and legacy-value preservation. All eight independently reviewed frontend blobs match the commit. Testing reports frontend 104 passed, typecheck/build/diff passed and separate security review found no in-scope blocker; lead reports synthetic desktop Chrome passed. Owner has approved Feature 3.2; independent desktop browser, live API, PostgreSQL, remote CI and exact Figma visual comparison remain unverified. Final acceptance requires the applicable verification gate; no deployment reported. [Brief](docs/features/3.2-student-profile-record-management.md). |
| **3.3 SRA Administrative Dashboard** | High; desktop selected-school total and active student counts and navigation; no recent records. | Existing school scope; STU-09 and backend finding 21. Use existing list API where safe; separately approve any necessary new endpoint. No course or graduate analytics. | **Awaiting Verification:** implementation reported pushed at [`ca78af6`](https://github.com/bamswag/School-Admin/commit/ca78af68e3f88c4e73105b667db1953cad45f7d7); local main and cached origin/main match. All seven independently reviewed candidate blobs match that commit. Testing reports 110 frontend and 52 SQLite tests, typecheck/build, Ruff, Django, drift and diff checks passed; separate security review found no in-scope blocker. Two scoped list calls return up to 25 authorised compact rows each and reflect separate snapshots; the UI identifies timing and rejects active greater than total but cannot detect all concurrent inconsistencies. The owner approved Feature 3.3; independent live-browser/API, PostgreSQL and GitHub CI remain unverified. Final acceptance requires the applicable verification gate; no deployment reported. [Brief](docs/features/3.3-administrative-dashboard.md). |
| **3.4 Advanced Student Search** | Evaluation priority: unordered partial name-word matching on the existing desktop student page; preserve existing search and filters, no Contact column. | **RW-VIEWS**; visibility-sensitive filters depend on 3.5 and are outside this scope. | **Awaiting Verification:** implementation reported pushed at [`d7a3ca8`](https://github.com/bamswag/School-Admin/commit/d7a3ca89dad5407ffd7bf6f95a7fc3d86d596ad2); local main and cached origin/main match. Reviewed Students `27dc51e`, Students.test `8c3c863`, backend views `158a97f` and test `2254eb7` match that commit. Testing independently reported 114 frontend tests, typecheck/build/diff passed; separate security review found no in-scope isolation or stale-response blocker. Earlier 78 SQLite and oversized-query 400 checks apply to matching backend blobs. Owner approved Feature 3.4; school switch during pending debounce, live-browser expiry/revocation, independent live-API browser, PostgreSQL and GitHub CI remain unverified. Final acceptance requires the applicable verification gate; no deployment reported. [Brief](docs/features/3.4-advanced-student-search.md). |
| **3.5 Custom Student Fields & Visibility** | Evaluation priority: school field configuration, requiredness and server-enforced visibility. Owner directs custom fields first, visibility afterward; settings design desktop only. | **RW-FIELDS**; preserve historical answers and records, version requiredness and enforce school scope. School/privacy and destructive-retention rules remain open. | **In Development — custom-fields delivery only; verification blocked:** partial foundation published at [`a16a996`](https://github.com/bamswag/School-Admin/commit/a16a996ad518acc8fc9ef6b6abec7945d3c266d0); later changes are uncommitted. GitHub reports [Actions run 51776257292](https://github.com/bamswag/School-Admin/actions/runs/51776257292) passed for the published foundation; it does not verify later uncommitted work. Testing's preliminary frozen snapshot over that base (models `522325e`, serializers `08ed615`, services `51ff5b4`, views `03fe4e3`; other files also included) passed 230 SQLite tests with five PostgreSQL-only skips, 121 frontend tests, Ruff, Django, drift, typecheck and build. Independent security review reproduced a cross-school answer integrity violation through SQLite `bulk_create`; no HTTP disclosure was demonstrated. Feature Implementation reports a local proposed fix in migration `0012` (blob `7ac2dd7`): pre-backfill mismatch rejection, school-bound PostgreSQL foreign keys and SQLite trigger equivalents. Independent Testing reports 38 focused SQLite tests passed on models `b2a8663`, migration `7ac2dd7` and API tests `a94be8a`; separate security and database reviewers verified the reported raw SQL and bulk/parent-update paths. The earlier SQLite gap is resolved for those tested paths, but the overall integrity blocker remains open pending PostgreSQL verification. Lead reports a disposable SQLite populated upgrade preserved answers and a dirty-data upgrade failed atomically; those migration scenarios were not independently rerun by Testing. Lead reports the current uncommitted implementation handoff covers scoped settings and six-type answers, student creation/edit/profile, protected audit and version snapshots (migrations `0009`–`0013`); final lead checks passed 254 PostgreSQL tests, 242 SQLite tests with 12 PostgreSQL-only skips, 125 frontend tests, typecheck/build, Ruff, Django, migration drift and diff checks. Earlier six-type/reactivation test blob was `afd5f4c`; one earlier frontend deletion test timed out intermittently and passed on isolated and full reruns, with cause unproven. Lead also reports a limited synthetic live-browser settings/create/edit/deactivation check. Old writers must be fenced. Populated and mismatched-data upgrades, direct/bulk writes, parent changes and races need independent PostgreSQL checks. Lead reports PostgreSQL 17 full suite 254 passed; a populated `0008`→`0013` upgrade, dirty-data fail-closed upgrade, partial `0012`→`0013` refusal, observed lock races and synthetic non-owner audit/snapshot grants and append-only checks passed. A contact/student deadlock found during testing was fixed with consistent lock order (services `c7e942a`); independent Testing subsequently reports 254 PostgreSQL tests passed on its frozen candidate, including services `c7e942a`, migrations `7ac2dd7`/`89807c8` and race test `c3ebae4`. A separate database reviewer reports 49 focused PostgreSQL tests, a synthetic populated `0011`→`0013` upgrade, constructed non-owner grants and observed school-row blocking; an independent custom API race harness and late-failure rollback were not performed. A separate database reviewer subsequently verified a disposable PostgreSQL dirty `0011`→`0012` upgrade failed atomically, retaining the original answer and leaving the migration unapplied (models `e6e0b86`, services `c7e942a`, migrations `eb6653e`/`7ac2dd7`/`89807c8`). Same-school write throughput is unmeasured. Actual deployment ACL and protected settings-history read contract remain unverified. Independent Testing reports 124 frontend tests, typecheck/build, 47 focused SQLite tests with one PostgreSQL-only skip, and 22 tests on follow-up backend test `afd5f4c` passed. A separate security reviewer reports 76 SQLite tests with one PostgreSQL-only skip and 57 frontend tests passed on its matching implementation snapshot (models `b2a8663`, services `51ff5b4`, views `03fe4e3`, audit `a84312f`, settings `112b0ce`, migration `7ac2dd7`). The earlier frontend timeout did not recur in Testing’s full run; its cause remains unknown. Testing reports that historical configuration reconstruction has not been demonstrated: current definitions and single-change audit deltas lack a verified complete baseline and continuity; legacy NULL versions must remain unknown. Lead reports an uncommitted encrypted append-only school/version snapshot candidate (migration `0013` blob `89807c8`) and 34 focused SQLite tests passed with one PostgreSQL-only skip. It captures an actual-rule baseline at the first meaningful settings change or student creation, retains snapshots for later versions and leaves legacy NULL versions unknown. Separate security and database specialists each report 48 focused SQLite tests passed on the reviewed snapshot (audit `07f9ceb`, models `e6e0b86`, snapshots `9a62a2d`, settings `5234877`, services `e721077`, migration `89807c8`, test `617a3e0`); Testing reports 34 passed with one PostgreSQL-only skip on follow-up test `f34363c`. PostgreSQL verification remains open. An operational partial-upgrade case can fail closed with 503 when a current-version settings-audit event exists without a snapshot; identify and test a non-fabricating resolution for any affected synthetic data. Published `a16a996` predates the settings-audit table. Lead checked only two existing local synthetic databases: `backend/db.sqlite3` has no 3.5 configuration/audit tables; its earlier disposable browser fixture has partial audit data without snapshots and is preserved. A separate fresh synthetic fixture through `0013` passed a limited browser flow. Lead reports 26 focused API tests passed, including 503 without configuration mutation for a missing current snapshot. Testing independently reports 35 focused SQLite tests passed with one PostgreSQL-only skip on follow-up API test `323fe04`: a synthetic audit row without its snapshot caused create and settings requests to return 503 without changing configuration version, student count or snapshots. This is not an actual `0009`–`0012` upgrade rehearsal; the fixture inventory and replacement are lead-reported only. An approved recovery procedure for persistent partial data remains open; preserve the original fixture. Other databases, real-world recovery and independent PostgreSQL verification remain open. Lead reports settings save-feedback/focus fix (UI `f88b16d`, test `7a4bd6e`), 125 frontend tests, typecheck/build and live keyboard confirmation passed; Independent Testing reports 125 frontend tests, typecheck/build and a mocked synthetic desktop Chrome keyboard/save/focus check passed on these UI blobs; a separate security reviewer subsequently checked real Django and synthetic Chrome: reader settings access was denied, a held save response was discarded on school switch, and revoked membership returned 403 and cleared the draft. Independent axe was unavailable. Settings-history read authorisation/auditing and actual non-owner runtime privileges require disposition; full-feature verification remains outstanding. This is not feature acceptance. GitHub CI for the later uncommitted candidate is unverified. Visibility controls remain separately unauthorised. Owner requested the Student fields entry move from the sidebar to an upper-right Edit fields button on the Students results area and clarified both institution administrators and administrative staff retain access. Lead reports the uncommitted UI candidate ready for review (App `00e5fbb`, Students `d9d28b0`, test `8bb41f1`, CSS `2e1801d`): 128 frontend tests, typecheck/build/diff and limited synthetic desktop navigation passed. Testing independently reports 37 focused frontend tests, typecheck and diff passed with no in-scope role or tenant blocker; its review did not independently repeat the full suite or browser check. Owner subsequently directed removal of all three settings summary cards, superseding their earlier inclusion; Feature Implementation is making the change. Owner requested a clearer Student Fields settings redesign; [redesign plan](docs/features/3.5-settings-redesign-plan.md) is with Feature Implementation. Testing independently reports 131 frontend tests and typecheck/build passed on preliminary UI `1359203`, test `4b45dc2`, CSS `f3eaacd`, but found dropdown options in an unsaved draft disappear when switching type away and back. Feature Implementation fixed the draft loss; Testing independently reports 132 frontend tests, typecheck/build/diff and a separate dropdown→date→dropdown regression passed on UI `c94d45d`, test `b466406`, CSS `f3eaacd`, with 14 focused settings/session tests. No further in-scope draft, role or scope issue was identified in that focused review. Independent live-browser review of the revised hashes remains unverified; owner visual acceptance remains pending. Lead reports a subsequent uncommitted Add/Edit custom field popup candidate (UI `306ac1b`, test `24b392e`, CSS `1b4bed9`): 137 frontend tests passed on rerun after an unrelated switch-test timeout; typecheck/build/diff and isolated synthetic modal/Escape checks passed. Testing independent review requested. Existing field types and permissions remain unchanged. Owner approved the dropdown-options redesign and subsequently directed that both school writer roles may delete a custom field and its current student answers while retaining protected history and backups. Lead reports an uncommitted deletion candidate (settings `b82f374`, views `1da47c5`, backend test `c514355`, UI `9a69dc2`, frontend test `9a836f6`): 68 focused SQLite tests passed with one PostgreSQL-only skip, 140 frontend tests and Ruff/Django/drift/typecheck/build/diff passed. Lead subsequently reports 40 PostgreSQL tests passed, including deletion rollback and both delete/edit race orders with observed blocking (API test `7b88a62`, PostgreSQL test `62645f6`; implementation hashes unchanged). Lead reran the PostgreSQL suite with decrypted audit-value checks (race test `c947c1f`), 40 passed. Independent security review found no role/tenant blocker in covered cases; independent database static review checked locks and audit but could not rerun PostgreSQL. Lead subsequently reports 48 PostgreSQL API/race tests passed, including both settings/delete and create/delete orders, revocation while blocked, archived/deleted students and rollback (API tests `8082c53`, PostgreSQL tests `e8d0731`); 34 SQLite API tests passed. Testing subsequently independently reports 50 PostgreSQL tests, 36 SQLite tests with 14 PostgreSQL-only skips and 21 settings tests passed on the final candidate (API test `a8d260c`, PostgreSQL test `e8d0731`, UI `8479aa7`, UI test `9f02222`; settings `b82f374`, views `1da47c5`). Separate security review found no scope blocker in 10 deletion tests. A separate reviewer reports a real synthetic Django/Chrome session confirmed cancel sends no DELETE, deletion removes the answer from the refreshed profile and protected history retains the prior-to-null change. Independent axe, live holds/backups and owner acceptance remain unverified. Live retention and holds remain unapproved. This is not full feature acceptance. Owner-review package prepared; Testing reports independent dirty-data upgrade and live-browser access checks passed as described above; independent axe remains unverified. Lead reports the previously intermittent deletion test passed ten focused repetitions; root cause remains unknown. No deployment; owner acceptance pending. [Brief](docs/features/3.5-custom-fields-visibility.md); [owner-review package](docs/features/3.5-custom-fields-acceptance-handoff.md). |
| **3.6 Duplicate Detection & Review** | Evaluation priority: same-school warnings and staff decisions, never automatic merges. | **RW-DUP**; approved matching signals and review policy; the separate same-school identity-association proposal remains unapproved. | Proposed; feature approval and relevant matching decisions required. |
| **3.7 CSV/Excel Student Import** | Evaluation priority: mapping, preview, validation, duplicate warnings and safe replay. | **RW-IMPORT**; 3.5 field rules, 3.6 duplicate review, approved school format and historical cutoff. | Proposed; feature approval and SRA format validation required. |
| **3.8 CSV/Excel Student Export** | Evaluation priority: authorised school-scoped CSV/XLSX with auditing and safe output. | **RW-SCHOOL-EXPORT**; 3.5 visibility, approved export/field policy and applicable filters. Read-only export permission is not newly granted. | Proposed; feature and policy approval required. |
| **3.9 Student Registration & Approval** | Additional workflow: secure school-scoped pending submissions, correction and staff approval without student accounts. | **RW-REG-1/2**; 3.5 validation, 3.6 duplicate handling and approved registration, token/communication and privacy policies. | Proposed; feature and policy approval required. |
| **3.10 Staff Access Management** | Additional workflow: invitations, existing roles, revocation and offboarding. | **RW-IAM-INV**; current authentication/membership and approved invitation policy. Production SSO and privileged administration remain separate. | Proposed; feature and policy approval required; may move earlier for evaluation needs. |

**Figma references:** [3.1 workspace](https://www.figma.com/design/hUzLLnpFq15PzoQ01qWV75?node-id=2-77), [3.2 profile](https://www.figma.com/design/hUzLLnpFq15PzoQ01qWV75?node-id=2-161), [3.2 editing](https://www.figma.com/design/hUzLLnpFq15PzoQ01qWV75?node-id=2-221), [3.3 dashboard](https://www.figma.com/design/hUzLLnpFq15PzoQ01qWV75?node-id=2-2). The owner approved the updated 3.1 design direction and a staff status filter, subsequently permitted institutional logos and finally removed the Contact column from the table. Authorised staff, including read-only staff, may view student contact details in the authorised profile subject to school visibility rules; no list API expansion is implied. The supplied SRA image is in `frontend/images/sra-logo.png`; public use remains subject to applicable institutional permission. The owner approved both 3.2 desktop designs and implementation with all existing fields/actions retained; mobile-specific development is excluded. Other design directions remain proposals. Do not create placeholder briefs for unapproved features.

**Sequencing and gates:** Consider 3.1 then 3.2 and, where feasible, 3.3 for the planned 5 January 2027 synthetic demonstration; none is required to be rushed or assumed ready. Existing Task 002 workflows can be demonstrated with fictional data. 3.1–3.3 are separately scoped rather than strict technical prerequisites of one another. Evaluation sequencing depends on SRA feedback and the dependencies above; staff management may move earlier. A synthetic demonstration, an evaluation MVP and a real-data pilot are different readiness levels. No institutional adoption, live data, BHA disclosure, production deployment, privileged administration, courses or analytics follows from this register. Task 003 remains on hold until the owner approves its breakdown and start; each feature needs explicit implementation approval, independent verification and later owner acceptance.

### Next Development Actions

1. **Roadmap Organisation:** maintain the Section 3 register, reconcile outstanding verification and acceptance for 3.1–3.4, and track Feature Implementation and Testing handoffs for 3.5 custom fields. Only 3.1–3.4 and 3.5 custom fields have individual implementation authorisation.
2. **Feature Implementation and Testing:** for each separately authorised feature, one delivery lead owns the complete frontend/backend/database outcome. Testing coordinates genuinely independent security, database and release reviews where required; owner approval is required for acceptance.
3. **Live-readiness decisions:** keep contracts, school/BHA permissions, privacy, retention, holds, MFA, recovery and production security separate from synthetic verification.

**Owner working direction:** organise future work as **Section → Feature → Implementation → Verification → Acceptance**, with one delivery lead. The [Workflow V2](docs/feature-development-workflow.md) defines the six renamed chats, Git reporting and owner acceptance. Task 001/002 numbering and evidence are historical and unchanged. The Section 3 IDs above are owner-approved for planning only; they are not implementation instructions.

The [dependency-driven work packages](#281-remaining-work-packages--planning-only) explain the later phases; [§27](#27-end-to-end-milestone-gates) defines release gates, [§23](#23-remaining-decisions-and-approval-ownership) owns open decisions, and [§29](#29-decision-traceability-and-risk-controls) retains traceability and risks. Phases are organisational, not a mandatory serial schedule or permission to start.

---

## 1. Executive summary, problem and outcomes

**[CONFIRMED BY OWNER]** Build an independently owned, commercially offered **multi-institution student record management SaaS**. It should (a) replace or reduce fragmented/manual records where applicable, (b) offer consistent core student data across four schools, and (c) allow the BHA to access an *institution-approved, operation-filtered authorised subset* in real time through a web portal and secured REST API. No institution or BHA participation is currently agreed.

**Proposed value hypothesis, not verified customer pain:** authorised staff can create, find, correct, import and archive student records; students submit initial forms without registering accounts; a central service can safely link verified same-person identities; BHA staff and applications can retrieve approved institution-owned information without repeated unsecured file transfers. Whether these benefits justify a subscription must be validated with potential customers.

**Commercial constraints [CONFIRMED BY USER]:** solo builder with AI/Codex assistance; initial cash budget **£0–£100** (excluding own time); initial working version within **~1 month**; launch one institution first, then expand; independently own and maintain code/business; sell institution subscriptions if interest and legal arrangements permit; synthetic data only during development; no prospective school contacted yet.

**Success gates:**
- **Prototype:** seeded four-school demo; isolation demonstrated; staff records and student submission flow; BHA filtered read-only demo; automated smoke/security tests.
- **Evaluation MVP:** realistic staff onboarding, extensible form definitions, import diagnostics, BHA portal search/consolidation/export subject to demonstrable test grants, user acceptance using synthetic data.
- **Production:** verified institutional workflow, legal/contractual basis, DPIA and child-data safeguards, real BHA field and access grants, secure deployment, assurance testing, tested backups/recovery, support and incident process. **No real-data launch before all applicable production gates are satisfied.**

## 2. Institutions, BHA and factual boundaries

**These are prospective clients, not current clients.** Do not put their logos in public marketing or imply endorsements without permission. Internal synthetic-data seed codes are permitted for prototyping; publicly deployed demos should be clearly labelled unofficial.

| Organisation | Verified public context | Design implication (recommendation, not their confirmed requirement) | Still unknown |
|---|---|---|---|
| **BRS** — British Racing School | Official BRS site describes foundation training, apprenticeships, jockey and related courses [S1]. | Flexible records across ages and different course-entry routes; no training engine in scope. | Current student admin software, data standards, IDs, approval workflows, retention and procurement. |
| **SRA** — Scottish Racing Academy | Borders College describes collaboration with Scottish racing partners [S2]. | Allow institution-specific fields and account for cross-organisation data-controller/processor questions without onboarding partner colleges as tenants. | Whether SRA or partners maintain authoritative records, approved data flows, actual legal entity. |
| **NHC** — National Horseracing College | Official college course catalogue includes foundation and racing apprenticeship education [S3]. | Same common identity/record model as BRS, configurable extra fields. | Current records, retention, IDs, system integrations. |
| **The National Stud** | Official education pages describe thoroughbred industry training including longer and short courses [S4]. | Institution-specific record fields; stud/breeding activities do not justify building training modules now. | Admin workflows, IDs, records systems and required extra fields. |
| **BHA** — British Horseracing Authority | Public recruitment/training pages describe an industry-wide recruitment and training role [S5]. | Scoped BHA API and portal *if formal access is agreed*. | Existing BHA APIs, specific data purposes, legal basis, permitted fields, search/export rights, real integration systems. |

**[OUT OF CURRENT SCOPE]** Other racing colleges, partner colleges, employer portals, awarding bodies, the whole horse-racing workforce and industry training statistics. The separate owner-approved future analytics proposal does not make those entities target tenants or authorise current implementation.

### 2.1 Stakeholders and people

- **Product owner / platform operator:** manages operations and configuration. Confirmed target authority is direct cross-school student read/edit/recoverable deletion with mandatory MFA and restricted internal audit; live contractual approval is pending.
- **Institution administrator:** full institution administrative permissions, invitations and within-policy data sharing.
- **Institution administrative staff:** create/edit/archive records, review submissions, import and change BHA sharing options within approved constraints.
- **Read-only staff:** search/read only institution-authorised records, no modification.
- **Public student applicant:** submits institution-specific form; no login account; no ability to modify an approved record directly.
- **BHA administrator:** manages BHA accounts/permissions within granted access; **cannot grant BHA new institution data categories**.
- **BHA user:** searches authorised records, reads approved consolidated profiles, exports approved data; read-only.
- **BHA machine client:** externally authenticated API principal, limited to explicit scopes/field policies.
- **Cross-institution identity reviewer:** **all authorised BHA staff** can verify, link and unlink identities; BHA retains evidence and an audit trail. Formal review criteria still require BHA/school agreement.
- **Institution privacy representative / central incident coordinator:** jointly manage data subject requests and incidents in accordance with agreed legal responsibilities (CONFIRMED operational preference; legal roles TBD).

---

## 3. Decision register — original six sections and Sections A–O

The **full** chronological owner decision record is in `School Admin Project Decisions.md`. The matrix below is a concise authoritative index, not a new set of assumptions.

### 3.1 Original sections 1–6 (confirmed baseline)

| ID | Subject | Outcome |
|---|---|---|
| D1 | Product and tenants | Four schools; one commercial record-management platform; independent records; BHA portal **and** API; no student accounts |
| D2 | Student information | Legal name, DOB, gender, nationality, contact/address, up to two emergency contacts, status, institution-specific fields; current and historical imports |
| D3 | Staff workflows | Institution admin/admin staff edit; read-only view (subject to restrictions); student form reviewed by school staff; direct staff records require no second approval; institution staff manage own-school duplicates |
| D4 | BHA | Approved search/view/export, distinct person verification and consolidated view only when verified; BHA administrators manage BHA users; schools control sharing |
| D5 | Protection | Under-18/adult support, secure remote access, MFA administrators, institution-defined retention, central incident coordination, UK-region production-hosting preference |
| D6 | Delivery | Solo developer + AI, £0–£100 initial budget, fictional-data prototype first, prospective customers only, one-school pilot then expansion |

**Later decisions override these original answers where explicitly different.** Examples: deletion now includes admin staff with a 48-hour restore window; BHA excludes archived records; platform admin now has direct record access; BHA baseline fields have been proposed by the owner but remain legally gated.

### 3.2 Additional discovery Sections A–C: student detail

| Section | Confirmed outcomes |
|---|---|
| A | School-prefixed permanent IDs: `BRS-0001`, `SRA-0001`, `NHC-0001`, `STUD-0001`; schools configure mandatory/custom fields; same-school intentional repeat records require staff review; 2 emergency contacts maximum; audit history; archive/search/restore; Active/Completed/Withdrawn |
| B | Dashboard; both table and card views; quick and full edit; advanced search; explicit Save Changes; institution admins and admin staff manage fields/archived restoration and can read edit history |
| C | Warn/reject stale edits; detect potential duplicates using name/DOB/email/phone, allow flagged save; never reuse IDs; six custom field types; new required fields only for newly created records; administrator-controlled populated-field deletion subject to retention; staff choose status when unarchiving; new platform IDs for historical imports; email/phone requiredness configurable |

**Quick edit:** email, phone, address, status. **Globally mandatory for new records:** legal name and DOB. **Duplicate review actor:** authorised **institution staff**, not the platform owner; no automatic merge.

### 3.3 Sections D–I: platform, authentication, record privacy

| Section | Confirmed outcomes |
|---|---|
| D | Staff may have memberships in several schools; one shared website and PostgreSQL DB; separate institution records; schools have field-level and record-level BHA controls; valid import rows may succeed even if others fail; no populated custom-field type mutation; access history; **one dev environment** |
| E | Institutional Microsoft/Google SSO eventually; in-app institution switcher; changes visible on refresh; manual restoration of old values via audit; temporary caching; clear errors |
| F | Invite-only staff; separate secure MFA login for platform/BHA administrators; Task 002 demo login temporarily; manual access removal now/IdP synchronisation later; 60-minute inactivity logout |
| G | Read-only staff can view full fields by default unless hidden; institution admins/admin staff can export; new record at next school instead of transferring ownership; in-app notifications; cache non-sensitive settings only; audit sensitive views and exports |
| H | Admins/admin staff can hide fields or whole records from read-only users; AD-02 refines pagination to mandatory selectable 25/50; individual saves with atomicity; bulk imports separate; large exports use asynchronous jobs; API rate limits by audience; `/api/v1/` |
| I | Read-only restrictions must apply to searches, counts, and exports but do not automatically change BHA sharing; choose authorised export columns; download expiry 24 hours; registration/duplicate/export/access notifications; own-school access history visible to admins/admin staff |

### 3.4 Sections J–O: resilience, privileges, BHA

| Section | Confirmed outcomes |
|---|---|
| J | Daily backups; production target 4-hour recovery; browser-memory unsaved edit preservation on interruption (no offline saves); stop edits if DB offline; cancel/revalidate revoked exports; alert owner and affected institution admins; safe rollback |
| K | 30-day encrypted backups stored separately; retention-compliant deletion; security logs cross-institution for owner; transient background job retry with idempotency; validate migrations and restore before production deployment |
| L | **Platform administrator directly accesses records across all schools, at any time**; schools manage staff; switching warns on unsaved changes; Django isolation plus RLS assessment; platform technical settings access; security login logs |
| M | Direct platform access confirmed; three-field baseline BHA sharing *only after lawful onboarding approval*; BHA admins manage BHA accounts; unverified records stay separate; schools preview effective BHA disclosures |
| N | BHA baseline **legal name, institution name, school student ID** (disableable per school); **non-archived** Active/Completed/Withdrawn only; authorised BHA API; independently visible suspected duplicates |
| O | Verified consolidated BHA profile retaining each school’s values; **all authorised BHA staff** may verify/link/unlink cross-school identities; BHA admin controls user search/export; **≥150 student rows** needs BHA admin export approval |

### 3.5 Earlier clarifications as updated by AD-01–AD-10

- **Deletion (latest):** Institution **administrators and administrative staff**, without approval, can delete an institution student record. It becomes unavailable to normal staff/BHA immediately. **Restore the entire record, with same student ID, within 48 hours.** Afterward no ordinary interface restore; lawful retention/holds and backup erasure obligations govern physical purging. Read-only staff cannot delete/restore.
- **Within-school duplicates:** School staff who know the students investigate, approve legitimate repeat episodes, dismiss false matches or correct errors. Platform owner is not routine duplicate approver.
- **Cross-school matching (AD-03/04):** Replace unconditional manual confirmation with gated automation on exceptionally strong independent proof. All appropriately authorised BHA staff retain manual confirmation, correction and unlinking. Separate matching, evidence inspection and disclosure permissions. Preserve school-owned records and prevent school-side cross-school disclosure. See §9.5.
- **Public student forms:** Secure links, no applicant accounts, staff approval before official creation.
- **Large BHA export:** **150 or more records** requires an additional BHA administrator approval.
- **Historical imports:** CSV/XLSX preview, validate each row, show duplicate warnings, import good rows even if bad rows exist; new platform IDs for all imported students.
- **Data-loss risk accepted for present backup direction:** Daily backup can leave up to ~24h of committed edits lost if catastrophe destroys live DB after last backup; not the same as four-hour recovery time.
- **Task 003 is on hold.** These decisions are plan content, not an implementation order.

### 3.6 Important distinction: chosen product policy vs live permission

BHA 'default' sharing fields are a **future approved baseline**, not an exception to lawful authorisation. An institution's onboarding and data-sharing permissions must be established before any real student details are exposed. Schools may opt out of individual baseline fields unless a legally verified obligation provides otherwise. BHA's overall effective access is the intersection of legal envelope, school grant, per-record restriction, operation (search/view/export), principal role and non-archived/non-deleted status. Restricting data from read-only school staff is a **separate** decision and does not override BHA's policy.

---

## 4. Functional requirements with acceptance criteria (current design)

These describe intended **outcomes**, not claims of implemented code. Follow milestone labels and Task 003 hold.

| ID | Requirement and authorised actor | Acceptance criteria | Milestone |
|---|---|---|---|
| ORG-01 | Four institutions; BHA oversight separately | Exactly 4 education tenants; no BHA-owned student records | P0 |
| ORG-02 | Staff can hold multiple school memberships | Membership verified on every request; switch without signing out; clear old tenant data | P1 |
| ORG-03 | Privileged platform student operations | Cross-school read/edit and guarded recoverable delete through dedicated MFA-protected policy; restricted internal access logging and accountable compliance disclosure | P1 design / P2 governance |
| IAM-01 | Institution administrators invite/change/revoke staff | Active invitation and valid school membership required; revoke immediately | P1 |
| IAM-02 | School staff SSO via Microsoft/Google | Verify provider/tenant subject ID, then check invite/membership; keep demo auth until ready | P1/P2 |
| IAM-03 | Separate secure platform/BHA admin login | Human admins require MFA; application-managed second step uses a one-time, expiring code sent to verified registered email after primary authentication. School MFA follows institution policy; machine clients use separate credentials. No production demo-login bypass. | P2 design; implementation and assurance unverified |
| IAM-04 | Inactivity timeout | 60 minutes idle => server invalidation; expired session cannot make changes | P1/P2 |
| STU-01 | School admins/admin staff create records | Globally legal name + DOB; school required-field policy; auto-generated local nonreused ID; audit | P0/P1 |
| STU-02 | Explicit save with whole-profile versions | Stale profile edits require review/retry, including disjoint profile fields. Independent contact writes do not invalidate unrelated profile edits. Same-contact conflicts are detected. | P1 |
| STU-03 | Custom fields and contact data | Short/long text, number, date, dropdown, yes/no; max 2 emergency contacts; institution-only validation | P1 |
| STU-04 | Grandfather existing students | New required fields only on records created after change; older edits remain valid | P1 |
| STU-05 | School-status and archive workflows | Active/Completed/Withdrawn; separate `archived_at`; archived hidden normally/searchable/restorable with chosen status | P0/P1 |
| STU-06 | Delete/restore | Institution admin/admin staff delete without approval; record inaccessible immediately; restore **within 48h** with same original ID; lawful erasure later | P1 design / P2 deletion governance |
| STU-07 | School record visibility | Read-only staff view all by default; authorised admin staff hide selected fields/whole records; backend list/search/count/export non-disclosure | P1 |
| STU-08 | Duplicates and identity | Suspected within-school match saved and flagged for school staff; cross-school linking follows §9.5 | P1/P2 |
| STU-09 | Search/presentation | Dashboard counts, table/cards toggle, combined search, mandatory pagination with 25 default and selectable 25 or 50 after compatibility transition, authorised fields only | P1 |
| STU-10 | Protected audit and manual corrections | Audit real student/contact changes with before/after, actor, time and version context; only school admins/admin staff see edit history; no-op student and contact updates leave version and change log unchanged | P1/P2 |
| REG-01 | Public registration and corrections | School-specific form; required email, no account, rate-limited pending submission, age-aware notice and revocable expiring correction link before approval | P1/P2 |
| REG-02 | Staff approve/reject submissions | Creates one official record once; duplicate check; atomic approval; cannot auto-overwrite existing record | P1 |
| IMP-01 | CSV/XLSX import | Preview, mapping, errors, duplicate flags; each row atomic; import valid rows; new school ID | P1 |
| EXP-01 | School CSV/XLSX export | Institution admin/admin staff choose permitted columns; private asynchronous large jobs; 24h expiry; recheck permission | P1/P2 |
| ID-01 | Stable central person UUID and verified linking | New UUID initially unverified; gated auto-link only on approved independent proof; authorised BHA manual review/correction/unlink with audit | P0 ID / P1/P2 verification |
| ID-02 | Separate identity purposes | Matching processing, staff evidence reads and BHA search/view/export each require a separate authorisation; deny in the absence of the relevant grant | P1/P2 |
| SHR-01 | School controls BHA data | Formal baseline legal name+institution+local ID, selectively disableable; per-record & extra per-field grants; legal envelope required | P1/P2 |
| SHR-02 | Exclude archived and deleted from BHA | All non-archived Active/Completed/Withdrawn eligible only when otherwise granted | P1 |
| BHA-01 | Read-only BHA portal + API | Operation-specific search/view/export filters, no unsupported PII, current reads, distinct unverified records | P1/P2 |
| BHA-02 | Consolidated verified profile | Show verified attended schools' separately approved fields, no cross-school overwrite or invented match | P1/P2 |
| BHA-03 | BHA large exports | **≥150** rows requires BHA admin approval; asynchronous; filtered; 24h private link; revoke/revalidate | P1/P2 |
| BHA-04 | Cumulative export monitoring | Rolling 24-hour monitoring per user or API principal; suspicious requests/downloads alert BHA administrators; no new cumulative approval rule | P1/P2 |
| AUD-01 | Sensitive views and exports | Access events visible to institution admins/admin staff for their records; secure cross-school security logs and platform access log | P1/P2 |
| NOT-01 | Notification centre | Routine registration, duplicate, export and access events are in-app. Transactional public correction email is a specific exception. | P1 |
| OPS-01 | Backup and recovery | Daily encrypted isolated backups retained 30 days; goal RTO ≤4h, worst-case daily RPO ~24h; tested restore | P2 |
| OPS-02 | Maintenance safety | Schedule incompatible updates with notification, writer fencing, verified recovery point, retired old versions and post-migration validation | P1/P2 |

**Atomicity distinction:** Individual record saves (including nested contacts/audit) are all-or-nothing. A multi-row import can accept valid rows while rejecting invalid ones; retries must be idempotent.

---

## 5. Non-functional requirements and targets

| ID | Requirement | Current target / commitment | Status |
|---|---|---|---|
| NFR-01 | Tenant and field confidentiality | No unauthorised cross-school reads/writes; school view/export/search/count restrictions; BHA grant filtering | Confirmed outcome; negative tests mandatory |
| NFR-02 | API versioning | `/api/v1/`, bounded pagination and stable error contract | Confirmed |
| NFR-03 | School list pagination | Mandatory pagination with selectable 25/50 and default 25 after the compatibility transition | Confirmed; 2.10-P cutover verified |
| NFR-04 | Student freshness | Fetch student records fresh; visible after refresh/reopen; cache non-sensitive settings only | Confirmed |
| NFR-05 | Availability | High availability wanted; numerical SLA **not agreed** | Stakeholder TBD |
| NFR-06 | Recovery time | **4 hours** after serious failure | Owner target; must be demonstrated before guarantee |
| NFR-07 | Recovery point | **Daily backups; worst-case ~24 hours of changes can be lost** | Owner accepted risk; not a guarantee |
| NFR-08 | Backup retention/storage | **30 days**, encrypted, separate from live DB | Confirmed future production requirement |
| NFR-09 | Export lifecycle | In-app job status, private downloads, **24-hour** expiry, permission revalidation | Confirmed |
| NFR-10 | Security sessions | 1-hour inactivity timeout; MFA for admins; immediate offboarding | Confirmed design, implementation TBD |
| NFR-11 | Performance | Efficient indexed reads, no unbounded list/export; measured latency SLO later | Engineering recommendation |
| NFR-12 | Accessibility | Aim for WCAG 2.2 AA, particularly public forms for minors; screen-reader-specific work and testing are not required under the owner decision. | Engineering recommendation; conformance is unverified |
| NFR-13 | UK GDPR and child-data safeguards | Lawful basis, purpose limit, minimal disclosure, institution-specific retention, DPIA assessment | Real-data gate, legally validated |
| NFR-14 | Deployment | One development environment now; production isolation before real data; UK-region managed hosting preferred | Owner confirmed + future requirement |
| NFR-15 | Secret/cookie protection | HTTPS, CSRF-safe server sessions, nonpublic credentials, encryption, minimal logs | Security recommendation |
| NFR-16 | Safe rollout | Backward-compatible migrations, tests, idempotent jobs and reversible app deployment | Owner approved principles |

**Two windows are different:** 48h recoverable user deletion; 24h possible recovery-point data loss after catastrophic DB destruction. Neither equals 30-day encrypted backup retention.

---

## 6. Technology and high-level architecture

**Current existing technical direction:** One monorepo, one React/TypeScript/Vite frontend, one Django REST Framework backend, one PostgreSQL database, modular monolith, institution-aware permission services. **Do not replace Task 001/002 code without first auditing it.** No microservices, Kubernetes, Kafka, Elasticsearch or analytic warehouse required.

```mermaid
flowchart LR
  Public[Public form - no account] --> API[Django DRF /api/v1]
  School[Institution staff SSO later] --> UI[One React website]
  BHA[BHA staff and administrators] --> UI
  Platform[Platform administrator - MFA] --> UI
  UI --> API
  Client[BHA machine client - OAuth2] --> API
  API --> Auth[Identity, membership and policy checks]
  Auth --> Records[Institution student service]
  Auth --> BHAService[Approved BHA read and identity service]
  Records --> PG[(Shared PostgreSQL)]
  BHAService --> PG
  API --> Audit[Access and change audits]
  Audit --> PG
  API --> Jobs[Import/export jobs and in-app notifications]
  Jobs --> PG
```

- **Institution SSO:** Microsoft/Google organisational OIDC where actually supported; validate provider subject, tenant and audience, then check explicit invitation/membership. **Do not** authorise membership by email suffix alone. Keep working demo password login in the single fictional-data development environment until SSO is developed and tested.
- **Administrator login:** Separate secure human platform/BHA administrator pathway with the owner-selected emailed one-time second step where application-managed. Enforce failed challenge denial, verified email and separation from school and machine credentials. Institution-staff MFA is optional unless required by the institution; SSO respects its policy. Other BHA staff authentication details and provider settings need confirmation. Production acceptability of email OTP requires independent security and stakeholder review.
- **Sessions:** Server-side session cookies with Secure/HttpOnly/SameSite and CSRF enforcement; one-hour inactivity expiry; membership revocation invalidates access promptly; school switching clears old school state and warns before discarding edits.
- **Tenant and privileged access:** Scope school requests before query, search, counts and pagination. The planned separate platform path authorises direct read/edit/recoverable delete under MFA and tamper-evident audit. The current school API grants no platform bypass. Consider RLS without creating an untracked blanket bypass.
- **Caching:** Cache non-sensitive institutional settings only, keyed and invalidated per tenant. No broad browser/server cache of student records; read latest committed record. Brief unsaved edit values may remain in **memory only**, not durable browser storage.
- **Background jobs:** Initially a simple reliable database-backed job queue is acceptable for exports/imports/notifications; use durable job state, retry logic, lease/lock and idempotency. Celery/Redis not a mandatory starting dependency.
- **Machine-to-machine BHA access:** Standards-based OAuth2 client credentials and scoped API, not hard-coded bearer strings; exact integration TBD with BHA.
- **Testing/quality:** pytest/pytest-django, Ruff, migrations, CI, frontend Vitest/TypeScript and Playwright where supported, PostgreSQL-backed integration test where feasible. Verify actual tools from repo instead of assuming they work.
- **Optional UI libraries:** Tailwind/shadcn, TanStack Query/Table, React Hook Form/Zod where present; do not add or remove them without inspection.

### 6.1 Suggested repo module boundaries (subject to existing code)

`accounts/`, `organisations/`, `identity/`, `students/`, `registrations/`, `sharing/`, `bha/`, `imports/`, `exports/`, `audit/`, `notifications/`, `core/`. Central permission checks and transactional service functions enforce invariants; views/serializers are not independent security authorities. Add modules only if needed, not for decorative architecture.

### 6.2 Implemented boundary and planned extension points

At the historical `51d34a3` checkpoint, the React/Vite prototype had sign-in, institution switching, student search/list/detail/create/edit and contact recovery; status/archive/history frontend work, protected audit, archive restoration and student recovery were pending. Django apps `accounts`, `organisations`, `identity`, and `students` delivered the session and selected-school API. Since then, protected history reached `c287c26`, archive restoration `06d1395`, and school deletion recovery `601d14d`; all are in published `332cf60`. School-path acceptance remains open and privileged deletion remains deferred. See [§24.3](#243-task-002-completion-roadmap) for implementation, test and push status and the [API inventory](docs/backend-api-verification.md) for contracts.

Planned public submissions enter a school review queue and create the official record only after approval. A separately authorised matching service consumes minimal approved identity evidence, while the BHA delivery layer independently checks operation-specific disclosure grants. Export, import and notification workers receive scoped job references and recheck permissions before sensitive processing or delivery. These queues, grants, identity workflows, privileged access pathways and production environments are design work, not deployed services.

---

## 7. Relational data model and invariants (proposed, inspect current migrations first)

This is a **target design**, not confirmation that these columns/tables exist. Preserve completed Task 001/002 migrations and records; implement safe deltas only when separately authorised.

### 7.1 Core relationship

```mermaid
erDiagram
    ORGANISATION ||--o{ MEMBERSHIP : authorises
    USER ||--o{ MEMBERSHIP : holds
    ORGANISATION ||--o{ STUDENT_RECORD : owns
    PERSON ||--o{ STUDENT_RECORD : linked_after_verification
    STUDENT_RECORD ||--o{ EMERGENCY_CONTACT : has
    STUDENT_RECORD ||--o{ STUDENT_AUDIT_EVENT : changes
    ORGANISATION ||--o{ REGISTRATION_SUBMISSION : receives
    ORGANISATION ||--o{ CUSTOM_FIELD_DEFINITION : defines
    ORGANISATION ||--o{ SHARING_POLICY : governs
    SHARING_POLICY ||--o{ FIELD_GRANT : permits
    ORGANISATION ||--o{ IMPORT_BATCH : imports
    USER ||--o{ IDENTITY_REVIEW_EVENT : reviews
    USER ||--o{ EXPORT_JOB : requests
```

**Rules:** `Organisation` holds four institutions and one separately typed BHA oversight organisation, never BHA-owned student records. `User` + `Membership` scopes school membership. `Person` is a central identity reference. `StudentRecord` is school-owned and stores school-specific values. Candidate discovery alone never creates a link. Link transitions use the approved path in §9.5 and preserve separate records, evidence and concurrent decision integrity.

### 7.2 Proposed table/field guidance

| Table / concept | Fields, constraints and invariant |
|---|---|
| `organisations` | UUID PK, fixed demo codes `BRS`, `SRA`, `NHC`, `STUD`, `BHA`; name, type (`institution`/`oversight`), timestamps |
| `users` | UUID PK, normalised unique email, MFA/admin flags, active; external identity provider + issuer/tenant/subject bindings eventually, not email-domain-only linking |
| `memberships` | User + organisation + role, active/revoked timestamps; unique active membership policy, school switch context checked on **every** API request |
| `persons` | Stable unique UUID, verification status (unverified/verified), provenance; never infer verification from issuance |
| `student_records` | UUID PK, institution, person reference, unique `(organisation, student_number)`, legal first/last name, DOB, gender, nationality, email, phone, address, status, custom values, `joined_institution_on`, `created_at`, `updated_at`, version |
| IDs/sequences | School-specific atomic counters; initial formats `BRS-0001`, `SRA-0001`, `NHC-0001`, `STUD-0001`. Forever reserve issued numbers, including failures/purges where possible; no `MAX+1` race; imported records also get new IDs |
| Lifecycle | `status = active/completed/withdrawn`; `archived_at` separate; `deleted_at` separate and usually `recover_until = deleted_at + 48h`; `deleted_by`, immutable audit, retention hold/purge eligibility; BHA rejects both archived and deleted |
| `emergency_contacts` | Student FK, name, relationship, phone/email as configured, primary flag; **0–2 contacts** per student, max one primary if applicable, backend enforced under concurrency |
| `custom_field_definitions` | Tenant, stable key, label, type (`short_text`, `long_text`, `number`, `date`, `dropdown`, `boolean`), requiredness, choices, active version; no direct type change when populated |
| Field settings | Institution-level mandatory rules plus version/created-before cutover to preserve previous records; system-minimum legal name and DOB cannot be disabled for new record creation |
| `registration_submissions` | Institution, validated pending form snapshot, status pending/approved/rejected/correction_requested, approver/time; student account not created; approve once in transaction |
| `student_audit_events` | Actor, school, record, action, field old/new values (protected), time, request/version; manual restoration creates another audited edit rather than rewriting history |
| `access_events` | Sensitive view, search where justified, exports, platform cross-school reads, BHA read/identity access; restrict access and retention; no raw credentials |
| `duplicate_reviews` | Own-school record candidate matches, evidence/decision/actor/time; institution admin/admin staff resolution; saved records may be flagged pending review |
| `identity_reviews` | BHA staff identity verification, link/unlink decision, evidence reference, actor/time, stale-version prevention; no destructive merge |
| `sharing_policies` | School-level active/grant versions, baseline legal name+institution+school ID where formally approved, additional approved allowlist, per-record restrictions, search/view/export operation |
| `import_batches` | School, file metadata, preview/row errors/duplicate flags, state, row idempotency key; valid-row partial success; every created record gets new platform ID |
| `export_jobs` | Requester, tenant/BHA scope, selected authorised columns, filters, calculated row count, BHA admin approval if ≥150 rows, state, expiry+24h, access/download audits |
| `notifications` | Recipient, tenant context, type, linked object scoped safely, read timestamp; no email notification required in initial agreed design |
| `retention_policies` / `deletion_jobs` | Institution-specific lawful retention, legal holds, 48-hour grace window, later purge/evidence and backup expiration handling; details await live approval |

**Important distinction:** `joined_institution_on` records the student's entry date (nullable for unknown historical data as appropriate); `created_at` means the date the software record was created. Do not fabricate joining dates for imports.

### 7.3 Record save and history rules

1. A student record always belongs to exactly one institution; no general update may change `organisation_id`.
2. Institution staff can see only their authorised school's records, not the content/existence of another school's records. Switching memberships does not circumvent permission checks.
3. The planned platform-admin service explicitly permits cross-school read/edit/recoverable delete with mandatory MFA and restricted internal audit. Deletion requires explicit confirmation and lawful state/hold checks.
4. Student IDs are auto-generated, unique per institution, stable and **never recycled** after archive, delete or import. Do not rewrite Task 002 IDs by migration.
5. A single write and audit commit atomically. Whole-profile version checks reject stale updates, even to different profile fields. Separate contact preconditions keep profile and contact edits independent.
6. Archived records remain stored, searchable/restorable by school admins/admin staff; staff choose new lifecycle status on restoration.
7. Deleted student records are hidden immediately from normal school/BHA access, including search and exports. School admins/admin staff may restore within **48h** with same ID and contents. Once window expires, deny normal restore; lawful retention/hold and backup rules determine permanent erasure timing.
8. New compulsory fields apply only to **new records** from the setting change, not to pre-existing students when edited.
9. Potential within-school duplicate checks use name/DOB/email/phone, allow flagged saving; institution staff resolve intentional same-person repeat versus false match, never automatic merge.
10. All appropriately authorised BHA staff may verify, correct and unlink. A future automatic link must satisfy AD-03/04 and §9.5. Never merge school-owned records or permit linking without audit.
11. No populated custom field may be directly retyped or silently discarded; administrator-controlled data-bearing deletion must respect retention and audit requirements.
12. No user may bypass read restrictions by API filters, counts, child FKs, notifications, search or an export.

### 7.4 Data correctness / performance

Add indexes after measuring needs: `(organisation_id, status, archived_at, deleted_at)`, `(organisation_id, student_number)` unique, tenant+name search, `person_id`, per-school audit timestamps. Use `select_related`/`prefetch_related` and mandatory 25/50 lists after the compatibility cutover. Never treat names, DOB, phone or email as a globally unique student key. For UK GDPR and minors, avoid centralising extra PII without a purpose; store only what is required for each school.

### 7.5 Ownership and lifecycle checkpoints

| Data boundary | Current state and target integrity |
|---|---|
| Access principals | Users and memberships exist. Planned school invitations bind recipient, school and role until expiry or atomic acceptance. Revocation is checked on every protected request. BHA machine clients remain distinct from schools and human principals. |
| School records | A school owns its student, number counter, emergency contacts and changes. The central person reference is independent of ownership. Preserve issued IDs, select lifecycle status on archive restore and keep student deletion separate from contact removal. Prevent archive/delete races from admitting stale writes. |
| Configuration and intake | Planned school field definitions retain stable key/type and version; pending registrations, duplicate reviews and imports remain school-bound. Atomic approval/valid-row processing issues one ID; corrections do not rewrite historical schema or merge records. |
| Identity and governance | Planned match candidates, verified links and decision events are purpose-scoped, independently audited and revocable. Institution grants govern BHA disclosure; export jobs retain requester, approved scope, count and expiry and recheck grants at download. |
| Operational evidence | Current change events contain metadata. Planned protected old/new values, separate access logs, notification recipients and job lifecycles require scope, retention/hold rules, safe retries and real rollback tests. A security/access event never manufactures a student change. |

---

## 8. Permissions, role matrix and security boundaries

`Y` = allowed within stated scope; `N` = denied; `G` = only if a separately approved grant applies; `TBD` = precise scope needs policy definition. **Backend permissions, not frontend hiding, enforce all rows.**

| Operation | Platform admin | School admin | School admin staff | School read-only | BHA admin | BHA staff/API |
|---|---|---|---|---|---|---|
| Open school student record | **Y all schools, direct; MFA+audit** | Y own school | Y own school | Y unless hidden | G only | G only |
| Create/edit school student | Direct edit approved; dedicated MFA/audit path planned. School-record creation not inferred | Y | Y | N | N | N |
| Review school public submissions | Operating support rights TBD | Y | Y | N | N | N |
| School duplicate decision | Not routine reviewer | Y | Y | N | N | N |
| Archive/unarchive school student | Admin mutation scope TBD | Y | Y | N | N | N |
| Delete/restore school record (48h) | Guarded recoverable delete and original-state recovery (planned); MFA, confirmation, holds and audit | **Y no approval** | **Y no approval** | N | N | N |
| View student edit history (including metadata) | Separate privileged policy required; no grant via school endpoint | Y own school | Y own school | N | N via school endpoint | N via school endpoint |
| View access events | Governed security view, audited | Y own school | Y own school | N | G BHA activity only | G separately approved own activity |
| Hide field/record from school read-only staff | Technical admin rules TBD | Y | Y | N | N | N |
| Change school mandatory/custom fields | Technical admin rules TBD | Y | Y (except populated destructive field deletion) | N | N | N |
| Delete populated custom-field definition/data | Governance/technical support only | Restricted and retention compliant | N | N | N | N |
| Invite/revoke school staff | Platform technical access TBD; daily responsibility school | Y | N | N | N | N |
| Configure school BHA sharing | Superadmin technical setting access; legal envelope controls | Y | Y | N | N | N |
| School CSV/XLSX export | Operational support scope TBD | Y | Y | N | N | N |
| Verify/link/unlink cross-school identities | No routine identity-review role | N | N | N | **Y** | **Y for all authorised BHA staff** |
| Manage BHA staff/search/export permissions | Bootstrap/system administration TBD | N | N | N | Y | N |
| BHA authorised search/view | Within contractual support rights TBD | N | N | N | G | G |
| BHA export of ≥150 records | No bypass assumed | N | N | N | **Approve** | Request; needs BHA admin approval |

**Read-only staff:** By default can view the full authorised school record, including address and emergency contacts. Institution admin/admin staff can hide **individual fields** or **entire records** from read-only users; do not show hidden-record existence in lists, searches, counts, IDs, exports or notifications. This internal visibility policy is independent from BHA grants.

AD-01 denies all student edit-history fields, existence signals and metadata to read-only staff, including in nested resources, serializers, counts, searches, exports and UI. At the historical 2.8 checkpoint the history endpoint accepted read-only memberships and exposed actor email and changed-field names; 9A.1 added the writer gate before 9A.3 protected history. See [§24.3](#243-task-002-completion-roadmap) for evidence. Direct platform record-read rights do not automatically grant audit access or destructive writes.

| Audience / purpose | Target access and boundary |
|---|---|
| School administrators / administrative staff | Own-school student changes, contacts, archive/restore, recoverable deletion, protected history and permitted exports/settings. Staff invitations and role administration belong to institution administrators. Scope notification and access-log reads to the recipient and institution. |
| School read-only staff | Authorised record/contact reads subject to school field/record hiding. No writes, exports, internal audit or recovery controls. |
| Platform administrator | Direct read/edit/recoverable delete under dedicated MFA, authorisation and internal audit; explicit delete confirmation and holds. No inferred archive, create, impersonation, school-grant or audit-value privileges. Contractual acceptance pending. |
| BHA administrator | Manage BHA accounts, approve qualifying single exports, review monitoring alerts and permitted evidence. Cannot expand school disclosure grants. |
| Authorised BHA staff | Approved search/view/export scopes and manual identity decisions under separate evidence permissions. No institution record edits or school audit values. |
| BHA machine client | Explicit operation, field and record grants through client scopes. No human identity decisions, school writes, edit history or approval authority. |
| Anonymous applicant | Submit to a scoped public form without an account. No list, approved record, audit or BHA access. |

**Operator access (R2-03/09 and R3-03/04):** Approved direct operations do not require school approval or break-glass-only access. Use an MFA-protected path and explicit confirmation for deletion. Ordinary school-facing histories exclude platform-owner activity. Retain restricted internal tamper-evident logs and authorised compliance/regulatory access. Legal and contractual obligations remain applicable.

### 8.1 Data-scoping enforcement

- Validate current active membership on every school API call, including nested objects, field definitions, imports, status actions, audit reads, dashboard counts and export downloads.
- Apply record/field visibility before filtering/pagination/aggregation, not after; returning `403` versus `404` must not reveal another school's student existence.
- School staff must never receive cross-school identity candidate values. Only a BHA-authorised identity workflow can compare/link identities across institutions.
- BHA effective access = lawful onboarded envelope ∩ institution active grants ∩ per-student restrictions ∩ operation-specific search/view/export permissions ∩ principal permissions ∩ **not archived and not deleted**.
- BHA sharing changes take effect on the next request; pending exports and download links must be rechecked and blocked/cancelled if no longer authorised. Prior downloaded copies cannot be technically recalled.
- RLS may be evaluated as defence in depth. It must be engineered so the platform-admin exception is explicit and audited, not a blanket database bypass that silently conceals reads from logs.
- Extensive negative tests for unguessable IDs, nested FKs, count leaks, filters, exports and cross-school switching. School tenant isolation cannot be bypassed by the platform operator's unrestricted access existing as a separate role.

---

## 9. Core application workflows

### 9.1 Student public application

1. Applicant opens school-specific secure public link; no student account.
2. Form includes legal name, DOB and a required email, configured school fields, necessary contact/emergency information, privacy explanation for adult/minor applicants and bot/rate-limit protections.
3. Submission creates a pending **registration**, with school-scoped duplicate flags. A verified recipient can use a secure expiring correction link before approval. Staff re-review changes; prevent replay, token leakage and use after finalisation.
4. Authorised institution staff review, approve/reject/request correction as designed. Approval creates exactly one official record + unverified person UUID + permanent local ID + audit event **atomically**.
5. No auto-merge or overwrite of an existing student, and no student access to approved records.

### 9.2 Direct staff create and within-school duplicates

Institution admin/admin staff creates official record without second approval. Validate configurable fields and at most two emergency contacts. Compare name/DOB/email/phone against own-school records; if candidate duplicate, **allow save but flag**. Institution staff can dismiss false positive, correct underlying data, or approve a legitimate additional record/episode. The platform owner is **not** responsible for school duplicate approval. School staff must not see other schools' candidate details.

### 9.3 Edit, concurrent updates and manual recovery of values

Full and quick-edit interfaces require Save Changes. **Keep whole-profile optimistic versioning:** edits from the same profile version conflict even when they change different profile fields. Show the newer profile and retained draft; require explicit reload/retry; never auto-merge. Contacts retain independent edit preconditions. Today contact edits lock the student for lifecycle safety without bumping profile version, but lack an expected contact version. Evaluate a separate contact version with consistent lock order; prove same-contact stale rejection, independent profile/contact success and archive/remove race safety on PostgreSQL.

Under R1-10 and R2-07, validate input and freshness before no-op detection. Valid no-op student and contact updates leave versions and change history unchanged. Meaningful changes record actor, school, record, operation, time, fields, old/new values, outcome and version atomically. Keep historical metadata without invented prior values. See §9.8. Keep drafts in browser memory on brief disconnect; never queue offline writes.

### 9.4 Status, archival and deletion

- Active, Completed and Withdrawn are separate from archive and deletion. Preserve Active → Completed/Withdrawn. Permit Completed/Withdrawn → Active with a required reason, current version and audit for authorised school writers. No other transition is inferred.
- Archive removes from default list; authorised staff can search and restore. Staff choose a lifecycle status during unarchiving.
- **Delete:** school administrators/administrative staff without separate approval and the platform administrator through the separate MFA path. Platform deletion requires explicit confirmation and detailed tamper-evident audit. Hide immediately from ordinary school and BHA queries. Within 48 hours recover the same ID, complete record, appropriate relationships, exact prior status and prior archived state. Audit deletion and recovery. After expiry, deny ordinary restore and apply approved holds, retention and backup handling. Never reuse IDs or automatically purge.
- A deleted/archived ID is never reused.

**Owner-confirmed hold policy, not yet demonstrated as implemented:** School privacy/legal representatives control normal holds. The platform may impose temporary emergency preservation holds but cannot independently release a school-authorised hold. Holds block new deletions and final erasure. Preserve protected deleted records and permit authorised restoration within 48 hours unless the specific hold prohibits it. Deny privileged deletion when current hold status cannot be verified and record denied actions in restricted security logs. Institutional/legal acceptance, emergency-hold operating details and retention remain open; no live activation is implied.

The [7 December owner decisions](School%20Admin%20Project%20Decisions.md#owner-decisions--7-december-2026) clarify that designated school representatives authorise hold creation, modification and release. For the privileged deletion path, revalidate current hold state at final deletion and prevent an uncommitted deletion if a hold is introduced; do not permit deletion based on stale cached hold information. Holds do not automatically restore records, extend ordinary recovery or make protected information public, and releasing one does not automatically trigger erasure. School deletion must respect applicable holds and retention before real-data operation. These are not evidence of implemented controls.

### 9.5 Cross-school identity verification (authorised service and BHA review)

Candidate discovery may be automated. A separately authorised engine may link automatically only when an approved policy finds exceptionally strong, independent authoritative evidence. Names, dates of birth, phones and emails, alone or coincidentally shared, and model scores alone cannot establish identity. Abstain for incomplete, ambiguous or conflicting evidence. All appropriately authorised BHA staff can inspect separately permitted evidence, confirm missed links, correct and unlink with reason and version checks. Unverified records stay separate. Never merge, overwrite or expose school-owned values across schools. A universal trusted ID is optional. Preserve BHA human decisions when automation disagrees; queue the conflict without altering the link or rationale.

Before live activation, approve evidence sources and lawful purpose, retain only necessary evidence, independently test false positives/negatives and abstention on realistic synthetic cohorts, and approve an audit, dispute and revocation workflow with schools, BHA and legal/security. Keep live auto-link disabled until all gates pass. Treat processing, staff evidence read, and BHA search/view/export as distinct authorisations; revoking one blocks that use and pending work, without widening any other grant. Avoid unapproved confidence thresholds. Keep evidence/policy version, actor or engine, rationale, result, correction and access audit. Route unusual links and questionable evidence to the authorised BHA dashboard. Record every automatic verification with policy/evidence version and correction path.

### 9.6 CSV/XLSX historical import

Upload → validate file/size/type → map columns → preview individual errors and likely duplicates → confirm → process valid rows with atomic student creation and new school-specific ID → report invalid rows for correction. Partial valid-row success is permitted; retries are idempotent; no cross-school writes. Preserve original external school identifier as controlled import metadata where needed, not the new platform student ID. Historical cutoff/source formats are institution TBD.

### 9.7 Exports and in-app notifications

School admins/admin staff export own authorised school data, selecting fields within permissions. Large exports run as jobs; notify inside website when ready. BHA jobs compute allowed row counts and require **BHA admin approval for 150 or more records**. Every execution/download rechecks grants, archive/delete/record exclusions and selected columns. File links last 24 hours and are private; expired artifacts are removed. In-app notification centre covers registrations, duplicate reviews, completed/failed jobs and important access changes; no routine workflow notification emails requested.

BHA export monitoring (AD-09/R2-08) records total rows, distinct students, overlaps, repeated downloads and failed attempts per human or machine principal with timestamps. Analyse rolling 24-hour windows and alert BHA administrators under an approved policy. Audit generation and downloads, rate-limit as agreed and recheck grants for pending jobs. Single-export 150-row approval is unchanged.

### 9.8 Audit and security event separation

| Stream | What is recorded and how it is accessed |
|---|---|
| Protected student/contact change history | Own-school writers only. Store meaningful field changes and typed old/new values with audit context in the write transaction. Exclude passwords, tokens and unrelated data. No-op student/contact updates create no change event. Do not backfill guessed values. Historical reapplication is a fresh, validated edit. |
| School and BHA access/security activity | Keep events for permitted staff record views, approved BHA reads/exports, grant changes, audit reads, denied requests or suspicious activity as appropriate. Expose only the independently authorised audience projection. Avoid sensitive payload logging. |
| Privileged platform activity | Restricted internal security stream separate from school-facing history. Capture MFA/actor, target school and action, time, outcome, correlation and deletion confirmation/legal-hold disposition. No ordinary school UI/export for these events. Evidence must remain available to authorised compliance and mandatory disclosures. No self-erasure. |

Before rich audit is enabled, review an append-only write model, encryption/key access and rotation, tamper-evident verification or restricted immutable storage, retention and holds, and access-review duties. A failed required data/audit transaction rolls back both. Define independent monitoring for tamper/failure and controlled audit retention/erasure without exposing old values through logs, counts or errors. No exact storage mechanism or live retention period is approved here.

### 9.9 State transitions and invariants

| State machine | Authorised transitions and negative cases |
|---|---|
| Public registration | Scoped applicant submits → pending → correction submitted/reviewed or staff-approved/rejected. Staff may request correction; applicant presents valid email token before finalisation. Positive approval is once-only and atomic. Expired/revoked/used token, cross-school review and changes after approval fail. |
| Student status | School writer with current version can move Active → Completed/Withdrawn, then Completed/Withdrawn → Active with a reason. Reject omitted reason, stale write, reader and frozen record. Do not infer direct Completed ↔ Withdrawn. |
| Archive | School writer archives the versioned record without changing status. Archived discovery is authorised; writer restores by choosing Active/Completed/Withdrawn, retaining the ID. Missing status and stale/unauthorised restore fail. |
| Student deletion | A permitted school writer or guarded MFA platform operator can delete a non-deleted record whether archived or unarchived. Preserve prior state and relationships. Within 48 hours restore exact archived flag and status; after the window ordinary recovery is unavailable. Test archived → deleted → restored archived → separately unarchived. Deny held/prohibited actions under approved rules. |
| Contact recovery | Active → removed and hidden; restores same contact within its own 48h window if a slot is free. If another active primary exists restore as regular. Keep at most two active and one active primary; reject expired, archived/deleted parent and stale write. |
| Identity | Unmatched → suggested/candidate group → verified auto-link only under approved proof, or human confirmation/rejection/dispute. Only authorised corrections/unlinks supersede a human decision. Conflicting automatic suggestions enter review without changing the link/version. Preserve historical events and independent school-record values. |

### 9.10 Proposed identity evidence evaluation

Use scoped candidate generation and normalise identifiers with recorded provenance; exact/approximate comparison can suggest, never establish independent validation. Compare evidence independence, freshness, contradictions and policy coverage, then route to verified, abstain or human review. Keep policy/model and evidence versions, minimise retained observations, and reconcile races by versioning decisions and checking for prior human decisions under the same transaction. In a synthetic labelled cohort, measure false links, missed links, abstention, reversals and review load, including shared household data, missing identifiers and conflicting sources. Agree criteria before enabling live automation. Monitor shifts in evidence quality and error rates; pause automatic decisions on anomalies, retain provenance and route questionable links to authorised review. Sources, risk tolerance, evaluation thresholds and monitoring ownership require approval.

---

## 10. BHA service, permission and API contract

### 10.1 Formal data access gates

Before live data, the four institutions and BHA must confirm purpose, lawful basis, controllers/processors, agreed baseline fields, retention, identity verification and per-operation (search/view/export) permissions. Until then **no real student information is exposed to BHA**. Synthetic test grants can illustrate the design only.

**Owner-selected baseline, effective only after approval:** `legal_name`, `institution_name`, `institution_student_id`. Institutions may disable default fields unless a separately verified legal obligation compels disclosure. DOB, email, phone, home address, gender, emergency contact and other data require additional explicit grants.

Schools may restrict BHA access per record independently of internal school read-only restrictions. School admins **and admin staff** manage approved school grants; cannot expand beyond formally approved envelope. In BHA portal, institutions can preview/test **effective** data visibility before saving. In BHA API/exports, enforce the same policy server-side.

**BHA status visibility:** Only **non-archived, non-deleted** Active, Completed or Withdrawn records are eligible. Suspected duplicates remain distinct unless linked under §9.5. Linking does not expand the independently approved fields, records or operations.

**Verification:** All authorised BHA staff may link/unlink cross-school identities with evidence and full audit. School values remain separate in consolidated profile. BHA admin manages user search/export roles; all authorised BHA staff still hold the confirmed identity-review capability.

### 10.2 Proposed API endpoints (not existing verified implementation)

All routes under **`/api/v1/`**; owner has confirmed versioning but not these exact resource names.

Use the [verified API inventory](docs/backend-api-verification.md) for current route, filter, version and error contracts. The current list uses mandatory 25/50 pagination; 2.10-P retired the legacy array as recorded in §24.3. New lifecycle mutations must require an active school writer, scoped ID and current version, return a safe conflict on stale or incompatible state, and atomically audit the result. Archive restore requires an explicit lifecycle status; deletion restore requires a valid recovery window. Retry must not create duplicate effects or audit events. Define response and retry/idempotency contract before implementation. History stays separate from ordinary detail; current metadata events cannot be backfilled from guesses. Ordinary school-facing responses omit the central Person identifier after 2.10-I; preserve the internal identity relationship and require an authorised purpose for any future disclosure.

| Method | Illustrative path | Actor and meaning |
|---|---|---|
| GET/POST | `/students/` | School staff: tenant-scoped paginated list (25/50), individual create |
| GET/PATCH | `/students/{id}/` | School staff: field-filtered view and version-checked update |
| POST | `/students/{id}/archive/` | School admin/admin staff: archive |
| POST | `/students/{id}/restore-archive/` | School admin/admin staff: choose lifecycle status |
| POST | `/students/{id}/delete/` | School admin/admin staff: start 48-hour recoverable deletion |
| POST | `/students/{id}/restore-deleted/` | School admin/admin staff: restore within 48 hours |
| GET | `/students/{id}/history/` | School admin/admin staff: change and relevant access history |
| GET/POST | `/student-field-settings/` | School admin/admin staff: configured fields and requiredness |
| GET/POST | `/student-duplicate-reviews/` | School admin/admin staff: flagged matches and decisions |
| POST | `/public/institutions/{code}/registrations/` | Anonymous: secure pending application |
| POST | `/registrations/{id}/approve/` | School admin/admin staff: transactional approval |
| POST | `/imports/` | School admin/admin staff: CSV/XLSX preview and validated import |
| POST/GET | `/exports/` | School admin/admin staff: job request/status; download permission checked |
| GET | `/bha/students/` | BHA user/client: approved, non-archived/non-deleted paginated search |
| GET | `/bha/students/{person_id}/` | BHA user/client: permitted verified consolidated profile |
| POST | `/bha/identity-reviews/` | All authorised BHA staff: verify/link/unlink with evidence and version checks |
| POST/GET | `/bha/exports/` | BHA: export request/status, approval for ≥150 rows |
| POST | `/bha/exports/{id}/approve/` | BHA admin: approve large authorised export |
| GET | `/bha/exports/{id}/download/` | Authorised BHA actor: fresh grant checks, 24h validity |
| GET/PATCH | `/sharing/policies/current/` | Authorised school admin/admin staff: legal envelope-bound grants |
| GET | `/sharing/preview/` | Authorised school staff: effective BHA visibility test |

Query filters can include name, central verified person reference, school number, DOB, institution, status, email, phone **only when that search operation is separately granted**. No arbitrary query language or blanket `fields=all`. BHA user clients must not receive unapproved data merely because a field is permitted as search input. Use short-lived OAuth2 credentials and scope-limited service users for API clients.

### 10.3 Error and response semantics

- `200/201` success and creation; `202` accepted asynchronous export.
- `400/422` validation (whichever is existing stable API contract); `401` unauthenticated; `403` permission denied without disclosing other-school data; `404` missing/hidden resources consistently.
- `409` stale edit, conflicting identity link or double-submission approval.
- `413` file too large; `429` request limit; `5xx` safe message with correlation ID, without stack trace or raw student details.
- Recheck school permission and BHA field grants at **search, job processing, and final download**. Revocation cancels/block jobs already pending. No copying of the entire student serializer into BHA output.
- Read latest committed records (no overnight replication). BHA data can appear after ordinary refresh/reopen; no real-time screen push required.
- For large BHA export, the threshold is **150 inclusive** with BHA administrator approval. This section historically described eligible exported student records; prior decisions also say rows. Consolidated and repeated-row counting remains an [open owner decision](School%20Admin%20Project%20Decisions.md#b-bha-approval-threshold-counting-unit), as does self-approval. Do not treat the proposed combined rule as approved.

### 10.4 Synthetic illustration only

A fictional authorised BHA result may have only the following fields after the fictitious school's approved grants: `legal_name: Alex Example`, `institution_name: British Racing School`, `institution_student_id: BRS-0001`. A verified consolidated result may contain separate child entries for BRS and NHC, with each school's independently authorised data. This is **not** an approval to share real records, nor proof that BHA has a particular production schema.

---

## 11. Frontend routes, usability and state

**One React website**, with public, school, BHA and platform routes. Same shared components and protected backend; UI hiding is not permission enforcement.

| Proposed route | Audience | Behaviour |
|---|---|---|
| `/login`, `/admin/login` | School staff / platform-BHA admins | Demo login temporarily; future institution Microsoft/Google SSO; separate MFA admin flow |
| `/register/:schoolCode` | Public applicant | Secure student registration without account; pending school review |
| `/app/dashboard` | Institution staff | Own-school Active/Completed/Withdrawn counts and links; do not reveal hidden records to restricted readers |
| `/app/students` | Institution staff | Search, table/card toggle, mandatory selectable 25 or 50 after compatibility cutover, restricted/archived filters by permission |
| `/app/students/new` | School admin/admin staff | New record, configurable fields and up to two contacts |
| `/app/students/:id` | School staff | Authorised profile, quick edit and full edit with explicit Save Changes, audit where permitted |
| `/app/students/:id/history` | School admin/admin staff | Changes, sensitive access records and manual historical-value restoration |
| `/app/registrations` | School staff | Pending student submissions; institution review and approval |
| `/app/imports`, `/app/exports` | School admin/admin staff | CSV/XLSX validation, jobs, downloads and error reports |
| `/app/settings/fields` | School admin/admin staff | Requiredness/custom fields; populated destructive deletion admin-restricted |
| `/app/settings/sharing` | School admin/admin staff | Approved BHA fields, per-student visibility grants, effective permission preview |
| `/app/staff` | Institution admin | Invite, role and access management |
| `/app/notifications` | Staff | Registration, duplicate, export and access notifications |
| `/bha/students`, `/bha/students/:id` | BHA users | Scope-filtered search, verified consolidated profiles with distinct school details |
| `/bha/identities`, `/bha/exports` | BHA users | All authorised staff may verify/link/unlink; export approval by BHA admin for ≥150 rows |
| `/bha/users` | BHA administrator | BHA staff, access permissions and revocation |
| `/platform/organisations`, `/platform/students` | Platform administrator | Global technical settings and separately authorised direct read/edit/confirmed recoverable delete under MFA and internal audit |

**Important UI behaviour:** Warn and preserve unsaved input in memory on brief network problems; do not auto-save. On school switch warn of unsaved edits and clear any old-school UI/query context. On logout or session expiry discard unsubmitted sensitive values from browser memory. Only cache non-sensitive school settings; get student records fresh. Respect field/record hiding before rendering list/cards/counts. Read-only staff see full student information by default unless admin/admin staff restricted particular fields/records.

Contract for new UI slices: label inputs and error summaries, preserve tab order and visible focus, announce updates, return focus after confirmation dialogs and provide loading, empty, success, validation, denied, expired, disconnected and retryable error states where applicable. Use the same query and permission contract in table and cards. When validating a public correction, give a generic expired/invalid response and a safe resend path without confirming another applicant's data. Use separate archive, ordinary deletion and recent-recovery states; a platform confirmation shows target school and action before submit. The BHA review portal shows only permitted evidence. Operator event history belongs to a separately restricted operations UI, if one is built.

---

## 12. Backend service contracts and dependencies

These are **pseudocode-level architectural responsibilities**, not ready-to-run source, and not a demand to replace Task 002 code.

```python
# PSEUDOCODE — preserve existing module/API names when appropriate
create_student(actor, institution, validated_fields) -> StudentRecord
update_student(actor, record_id, patch, expected_version) -> StudentRecord
archive_student(actor, record_id) -> StudentRecord
restore_archived(actor, record_id, chosen_status) -> StudentRecord
soft_delete_student(actor, record_id) -> RecoveryReceipt  # 48h
restore_deleted_student(actor, record_id) -> StudentRecord  # within 48h
review_school_duplicate(actor, review_id, decision) -> DuplicateReview
submit_registration(institution, validated_payload) -> PendingRegistration
approve_registration(actor, submission_id) -> StudentRecord
import_valid_rows(actor, batch_id) -> ImportSummary
school_student_query(actor, institution, filters) -> ScopedQuerySet
bha_student_query(bha_principal, filters) -> ApprovedQuerySet
bha_verify_link_unlink(actor, identity_case, action, expected_version) -> AuditEvent
request_export(actor, source, filters, fields) -> ExportJob
approve_large_bha_export(bha_admin, export_id) -> ExportJob
get_export_download(actor, export_id) -> PrivateAuthorisedFile
```

**Dependencies:** `accounts+organisations` → tenant policy → student records+contacts → audit+concurrency → submissions/imports → BHA grant service+identity verification → exports/notifications. Security checks must be reusable across DRF views, background jobs, search, counts and downloads. All sensitive access to school students, including platform-wide admin read, gets audit coverage. All per-student changes write audit in the same DB transaction; a failed request must not leave a successful-change event.

---

## 13. Validation and data dictionary

**Owner-confirmed universally required new-record fields:** legal name (first and last as model represents them) and date of birth. The other categories — gender, nationality, email, phone, home address and up to two emergency contacts — remain available and may be made mandatory **per school** within approved legal constraints. Individual school field choices cannot be invented before school engagement. Institution admins and admin staff configure mandatory/custom fields; newly mandatory fields apply to **new records only**. Store field-configuration version or equivalent rule snapshot to avoid breaking historical edits.

**Custom types:** short text, long text, number, date, dropdown selection and boolean. Validate from school-owned field definitions on backend. Do not allow direct changes to a populated field's type; administrator-controlled deletion of populated fields requires retention and audit safeguards.

**Data quality:** Unicode names, plausible DOB, email/phone format with international users, no global uniqueness assumption for email/DOB, conservative field length limits, allow valid blank values when optional, no untrusted HTML/SQL execution. Do not infer that matching name+DOB proves identity. Record student's institution **joining date separately** from software `created_at`; do not fabricate missing historical dates.

**CSV/XLSX import and export:** protect against spreadsheet formula injection; validate mapped columns, ownership and record identity; use safe output encoding; preview row errors; preserve original imported identifiers in controlled metadata if required while issuing new platform IDs.

---

## 14. Environments, hosting, backup and release operations

**Owner-confirmed current environment:** **one local/development environment using only fictional records**, containing demo membership for all four institutions and BHA. Do not require or set up an additional staging/prod environment merely because this plan discusses eventual operations. Existing local Django/PostgreSQL/React Docker setup and CI should be inspected rather than rebuilt.

**Before any real data:** Separate protected production environment, appropriately restricted secret/DB access, HTTPS, UK-region managed hosting preferably, signed institutional/BHA contracts, correct data controller/processor and sharing arrangements, production MFA, vulnerability assessment, monitored incident handling and tested backup/restore. Final hosting vendor and price **unknown**; £0–£100 is the initial prototype allowance, not a sustainable HA production budget.

### 14.1 Production resilience targets (owner-confirmed, not yet measured)

- **Backups:** Once per day, encrypted, off the primary DB/failure domain, retention **30 days**.
- **Recovery-time objective:** Aim to restore service within **4 hours** of a major failure. This is **not** a promise until demonstrated by exercises and suitable vendor capacity.
- **Recovery-point exposure:** If only last daily backup survives a catastrophic DB loss, up to **~24 hours of changes** may be missing. Owner accepted this as the present policy, subject to customer risk approval later.
- **Deletion grace:** Separate **48-hour student deletion restoration window**; does not lengthen the backup RPO and does not mean immediate erasure from encrypted backups after 48 hours.
- **Faults:** Site should block writes while database down; browser can keep unsaved form input in memory, revalidate before retry; no offline update queue.
- **Outage notifications:** Notify platform operator promptly; inform affected school administrators for significant failures.
- **Deployment:** Test migrations, regression suite and restoration steps before release; roll back application code without deleting accepted database changes; use backward-compatible changes/recovery plan when needed.
- **Jobs:** Asynchronous large exports and imports must be idempotent, cancellable/revalidated on revoked sharing policy, retry transient errors and notify in-app on outcome; private download links expire after 24 hours.

**Availability:** User wants minimal downtime but has not agreed to a numerical SLA or hosting vendor; previous 99.9% figures were illustrative only, **not a confirmed promise**.

### 14.2 Incompatible releases and maintenance windows

For AD-08, the release owner classifies migration compatibility before scheduling. For incompatible changes, notify affected users, preserve unsaved work or warn before access closes, fence new writes and drain active work. Verify an encrypted recovery point and rehearse the upgrade with populated synthetic data. Stop old writers before the number-counter backfill and retire old API instances before enabling logical removal; do not reintroduce instances that reveal removed records during rollback. Apply with supported versions, verify data/constraints and permissions, exercise smoke checks, and reopen writes only after sign-off. If checks fail, hold writes and use a compatible app rollback, tested roll-forward, or documented restore path. Verify recovery integrity and report measured RTO/RPO, impact and incident decisions. Compatible releases use the least disruptive procedure.

---

## 15. Security design and specific abuse cases

Security boundaries: anonymous public form; authenticated school staff (tenant-scoped); **all authorised BHA staff** acting as central identity reviewers; BHA browser/clients with field-scoped access; **direct cross-school platform administrator access** protected by mandatory MFA and access logs; infrastructure secrets. No trust based on frontend route or hidden UI control.

| Threat | Required defence/test |
|---|---|
| User guesses another school's UUID | Tenant-filtered detail returns non-disclosing denial; negative test on every endpoint |
| BHA tries unapproved `fields=all` | Explicit allowlist intersection, no serializer expansion, security test |
| BHA searches restricted email/phone | Search grant required even without displaying field; no existence leakage |
| Attacker submits many public forms | Rate-limit, verification/anti-bot as proportionate, validation, operational alert, no enumeration |
| Admin creates record at wrong school | Server membership/active tenant validation, immutable `organisation_id` |
| Identity match false positive | No automatic merge, human review, reversible linking and audit |
| Forged update changes person ID or status | Server-owned fields excluded from PATCH; specific status and identity actions |
| CSV formula injection on export | Escape leading spreadsheet control characters, validated spreadsheet generation |
| Uploaded CSV resource exhaustion | Size/row limit, content checks, staged processing, rate limits |
| Privileged user overwrites audit trail | Append-only app role, restrict UPDATE/DELETE, log export/monitoring, tamper evidence for live |
| Leaked OAuth secret or session | Short-lived tokens, credential rotation, session revocation, MFA privileged users |
| Emailed OTP phished or mailbox compromised | Owner-selected email OTP is not phishing-resistant. [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) prohibits email out-of-band authentication under that standard; [NCSC guidance](https://www.ncsc.gov.uk/collection/mfa-for-your-corporate-online-services/recommended-types-of-mfa) distinguishes message-based methods from phishing-resistant FIDO2. Review mailbox/recovery controls and applicable assurance requirements; stronger required authentication blocks live use pending owner/stakeholder review. Do not silently substitute a method. |
| Staff obtains another school's cached browser data | Cache by organisation and principal, clear on switch/logout |
| Deleted student remains in exports/backups | Policy-governed erasure + backup retention/restore handling |

Follow OWASP guidance for broken object-level, property-level and function-level authorisation [S9]. Use dependency/security scanning and independent penetration testing before live real-person records.

---

## 16. UK GDPR, under-18 applicants and governance gates

**Not legal advice.** Formal counsel/DPO/institution privacy input is required prior to production. ICO guidance emphasises privacy by design, minimisation, risk assessment and additional safeguards for children [S6–S8]. Where children’s personal information is shared, document compelling purpose and assess impact; the precise applicable duties depend on the online service and processing [S6, S7].

### 16.1 Decisions that must not be assumed

- Controller/processor/joint controller roles for each school, BHA and SaaS owner.
- Lawful basis for student record creation, identity linkage and each BHA disclosure; do **not** presume consent is always required or always sufficient.
- Specific fields the BHA may search, view and export; purposes and recipients.
- Whether consolidated school-attendance history can be disclosed, and for which students.
- Child-specific privacy notices; parent/guardian steps only where legally and operationally justified, not universally assumed.
- Retention duration for active, withdrawn, completed, archived, rejected, imported and emergency-contact records; legal holds and backups.
- Whether any extra fields amount to special-category data; avoid collecting medical/safeguarding information in MVP.
- Cross-border subprocessors, even if hosting region is UK; contractual safeguards and data residency checks.
- DPA, data-sharing agreements, DPIA screening/full DPIA as applicable, records of processing, security evidence and incident reporting arrangements.

### 16.2 Responsibilities (proposed operating model)

Institution manages accuracy, school staff access, sharing parameters and retention policy within law; BHA manages its user accounts and downstream use subject to authorisation; platform operator provides security, backups and support; central team coordinates access/erasure requests and incidents with institutional representatives. Actual legal responsibilities follow documented controller/processor arrangements and cannot be set by a developer chart.

**Incident plan:** detect/contain, log time of awareness, affected fields/students/tenants, notify designated institution/BHA contacts rapidly, assess likely risk, cooperate on any required ICO/data subject notification (where the applicable law requires notification within prescribed windows, often 72 hours of awareness for reportable breaches), preserve evidence, remediate, review. Do not assume central team can unilaterally decide legal notification for every organisation.

### 16.3 Privacy gates before any real data

- [ ] Signed institutional pilot/supplier arrangements and data-processing clauses.
- [ ] Confirmed BHA purposes, legal basis, grants, field dictionary and historical scope, or disable BHA PII completely.
- [ ] Recorded roles, privacy notices and DPIA outcome, with minors addressed.
- [ ] Tested mandatory admin MFA and other auth controls.
- [ ] End-to-end tenant, field and role isolation tests, independent security review.
- [ ] Managed backups, restore test, documented retention, deletion and breach response.
- [ ] Vulnerability management, logging, audit protection, operational contacts and SLA.
- [ ] Confirmed source-of-truth/migration and validation plan.

---

## 17. Delivery milestones and actual task status

**Original aspirational schedule:** Synthetic-data prototype in approximately one month from 18 November 2026, under £0–£100 initial cash budget. Build on the existing implementation and use §24.3 to identify remaining Task 002 work.

| Capability | Owner-reported / intended status | What must be verified before claiming complete |
|---|---|---|
| Task 001: base multi-tenant app | **Foundation present** in `57408d1` | Backend regression evidence is in §24.3. Project-wide CI and release verification remain at 2.10. |
| Task 002: student records and tenant security | **Synthetic prototype complete** | Final accepted evidence and remaining live gates are in §24.3 |
| Sections A–C refinements | Confirmed requirements | Check implementation differences in Task 002; some may already exist |
| Sections D–O architecture | Confirmed product-owner decisions | Distinguish repository changes needed now from future evaluation/production features |
| Task 003 | **ON HOLD — NOT AUTHORISED** | Only start after owner explicitly asks to implement and code is inspected |
| Institution SSO | Future agreed capability | Actual school IdP information, tested provider setup, migration from demo login |
| BHA identity/manual verification | Future agreed capability | Staff privileges chosen, evidence procedure/stakeholder agreement still open |
| BHA data sharing | User selected future baseline | Must have formal institutional approval and legal basis before real data |
| Production hosting, backups, deletion | Agreed operational goals | Vendor, budget, DPIA, contracts, restore tests and legal retention before real users |

### 17.1 Real-data gate

Do **not** load or process a real student's information solely because a feature exists in the demo. Live processing requires contractual authorisation, correct privacy notices/child-data protections, lawfully approved BHA fields, deletion/retention rules, MFA, documented support and security tests, and proven backup/restore. Until then all data remains synthetic.

---

## 18. Acceptance and security test matrix (future validation, not claimed passed)

Run tests using fictional records only. This matrix specifies expected behaviour. See §24.3 for actual Task 002 test evidence.

| ID | Scenario | Expected result |
|---|---|---|
| TEN-01 | BRS read-only user lists students | Sees BRS permitted records only, 25/page default 50 max |
| TEN-02 | BRS user requests SRA UUID, email search, nested contact, dashboard count or export | No existence/data disclosure |
| TEN-03 | User belonging to BRS and NHC switches within site | Authorised switch only, unsaved warning, old cached context cleared, no old-school leak |
| TEN-04 | Platform admin opens any of four schools' student records | Allowed directly with MFA/session enforcement and independently stored access audit |
| IAM-01 | Uninvited Microsoft/Google staff attempts access | Identity authentication alone does not grant membership; denied |
| IAM-02 | Institution admin disables staff membership during session | All protected routes denied on next server request; session no longer grants school access |
| IAM-03 | Platform/BHA admin lacks MFA or login idle >60min | Protected actions denied until secure reauthentication |
| STU-01 | Concurrent school-ID allocation + archival/deletion | No duplicate/reused numbers, correct school prefixes; preserve pre-existing IDs |
| STU-02 | Historical import with old external ID | New unique platform ID; external source retained safely if necessary |
| STU-03 | One student has two emergency contacts; attempt three | Two allowed, third rejected transactionally |
| STU-04 | School makes custom field required after records exist | Required for newly created only; older record can still edit unrelated field |
| STU-05 | Edit with stale version | 409 and clear refresh warning; newer changes not overwritten |
| STU-06 | Invalid nested change in student save | No fields/contact/audit changed; atomic rollback |
| STU-07 | Quick/full edits and manual restoration of historical field | Save Changes required, audit prior and new values correctly |
| STU-08 | Archive, search, restore with selected status | Archived hidden by default, restoration preserves ID and sets chosen Active/Completed/Withdrawn |
| DEL-01 | School admin/admin staff deletes student | No approval; hidden immediately; can restore with same ID/data inside 48h; audited |
| DEL-02 | Read-only user attempts deletion/restoration | Denied |
| DEL-03 | Restore request after 48h | Ordinary user restore denied; documented retention/hold deletion workflow, not invented immediate physical purge |
| PRI-01 | Read-only staff views full unhidden student | Can see fields including contacts; editing denied |
| PRI-02 | School admin/admin staff hides a field or complete record | Restricted reader cannot see it in detail, search, count, IDs, cards, API or export |
| PRI-03 | School read-only hiding policy changed | BHA independently still bound by its own grants; no unintended grant/revoke |
| DUP-01 | Candidate same-school duplicate found by name/DOB/email/phone | Save allowed with flag; institution staff review; no automatic merge |
| DUP-02 | Same person in two schools lacks approved independent proof | Abstain and refer eligible cases for review; no other-school hints to school staff |
| ID-03 | Synthetic link with independently verified evidence under approved policy vs weak, conflicting and revoked evidence | Only the proof-qualified case can link automatically; immutable school ownership, audit and correction verified. Live activation still gated. |
| AUD-03 | Read-only staff request student edit metadata or old/new values | Denied across endpoints and indirect disclosure surfaces; own-school writer roles can read protected history. |
| AUD-04 | Current-version no-op student edit vs stale no-op | Valid unchanged response without version or change event; stale request rejected. |
| STU-11 | Parallel profile/contact edits and same-contact conflicts | Disjoint succeeds; overlap never silently overwrites; consistent audit and lifecycle guards. Verify on PostgreSQL. |
| BHA-07 | Repeated overlapping exports and downloads by human and API principals | Rolling 24-hour monitoring and approved alert rule, with individual 150-row approval retained. |
| OPS-03 | Rehearse incompatible migration with logical removal | Writes drained/fenced; old binaries remain retired, integrity proven, tested compatible recovery path. |
| ID-01 | Authorised non-admin BHA staff manually verifies/links/unlinks | Allowed, audited and reversible; institution data values independent |
| ID-02 | Two BHA staff concurrently change same identity link | Stale/conflicting decision rejected and history preserved |
| BHA-01 | No formal live BHA approval | No real student data disclosed even if baseline three fields exist in design |
| BHA-02 | Formally approved school baseline active | Only legal name, institution name, local ID (unless individually disabled); no DOB/email by default |
| BHA-03 | School unchecks one BHA field or student restriction | Future search/view/export/queued download immediately reflects revocation |
| BHA-04 | School archives/deletes student | Student absent from BHA results regardless of status; non-archived Completed/Withdrawn may remain if granted |
| BHA-05 | BHA sees suspected duplicates | Separate authorised rows, not asserted as same person |
| BHA-06 | Export request for 149 rows vs 150 rows | Under threshold no special BHA admin approval; **150 or more requires BHA admin approval** |
| EXP-01 | Large export job executes after permission revocation | Cancel/revalidate, private file cannot be downloaded without current access |
| EXP-02 | Approved export after 24 hours | Link expired; downloader can request fresh authorised export |
| EXP-03 | School staff export | Only own school and authorised columns, audit generated/downloaded file |
| IMP-01 | 100-row import, 95 valid and 5 invalid | 95 valid records can import; 5 errors identified; repeated job does not duplicate successes |
| REG-01 | Anonymous applicant submits valid form | Pending submission only; no student account/approved record yet |
| REG-02 | Concurrent staff approval of same submission | Exactly one official student record, audit and permanent local ID |
| AUD-01 | Sensitive record viewed, exported or modified | Relevant event stored without credentials; institution admin/admin staff can inspect own student access history |
| AUD-02 | Platform admin views records across schools | Access independently audited; cannot erase own events through normal app functions |
| OPS-01 | Test restore from latest encrypted daily backup | Restore succeeds within measured window, verify selected recovery-point exposure; not claim 4h without test |
| OPS-02 | Loss of network/database during edit | Unsaved browser-memory fields survive brief disconnection; no offline write, retry triggers stale check |

**Test tooling:** First inspect actual project tests. Expected checks may include Django `check`, migrations dry-run, PostgreSQL integration tests, pytest/pytest-django, Ruff, TypeScript typecheck, Vitest and production build, plus Playwright as available. Avoid asserting remote CI, PostgreSQL or restore-test success without actual execution. A single cross-tenant or BHA field-leak failure blocks any demo/live release.

---

## 19. Failure handling, retry and API safety

1. **Invalid input:** Safe field-level errors for authorised users; public forms use generic confirmations to avoid student enumeration; error messages should be understandable and contain no stack trace/PII.
2. **Single student write:** Transactional create/update/contact/status/audit; all-or-nothing, including response failure recovery via safe client-side retry with version/idempotency semantics.
3. **Stale edits or identity conflicts:** HTTP 409 (or repo's established equivalent) with machine-readable error and refresh guidance. Never silently override another user's accepted changes.
4. **Public submissions:** Staff approval idempotent under concurrent requests; registration remains pending until approved; no student account.
5. **Bulk imports:** Partially accept valid rows, reject invalid ones; retry must not make duplicates; preserve row-level errors and synthetic test data only.
6. **Large exports:** Asynchronous jobs, durable status, transient retry, correct BHA approval for ≥150 records, cancellation/revalidation after field/record revocation, 24-hour expiry and in-app notifications.
7. **Database outage:** Disable writes; no offline edits. Preserve unsaved user input in memory for temporary connection loss and clear on timeout/logout/school switch.
8. **Sensitive hidden record:** Consistent non-disclosing `404`/denial semantics, no count or search presence leak.
9. **Staff disabled:** Membership invalidation must be checked on each protected request; remove in-app visibility/session access immediately.
10. **Serious failure:** Alert owner, affected institution admins if significant; attempt safe rollback of app; restore encrypted off-primary daily backup if necessary, with documented possible ~24-hour data loss and 4-hour time-to-restore target.
11. **Log minimisation:** Record request IDs and access/security events without passwords, OAuth secrets, full emergency-contact details or arbitrary student payloads in ordinary application logs.

---

## 20. Development sequence and change-control posture

§24.3 supersedes the original Week 1–4 schedule for Task 002. Use the following principles when taking up work:

1. **Preserve existing implementation.** Follow §0.4 and inspect the actual files, tests, contracts and decisions relevant to the authorised task; expand the inspection as its dependencies and risks require. Record relevant features as implemented/partial/missing/contradictory. The broader future Task 003 audit in §24.2 remains required when applicable.
2. **Keep planning independent from execution.** The owner has explicitly chosen not to submit Task 003 yet. No schema, route, code or repo edits are authorised by these revised documents.
3. **When a future Task 003 is explicitly requested:** Carry out a change-only gap analysis first, then targeted work on missing student rules/UI, in small validated increments; do not rebuild Tasks 001/002.
4. **Later evaluation slices:** Institution SSO and invitation flows; student public forms and import reviews; custom settings; BHA grant policy preview, BHA identity review (all BHA staff), consolidation; protected exports/notifications; pilot UAT.
5. **Before live data:** Confirm institution privacy/contract needs, BHA fields and legal basis, platform-admin direct access governance, real retention/deletion, staff SSO providers, security tests and production operational resilience.

**Time/budget:** One-month prototype and £0–£100 initial cash constraints remain historic product aims. Do not promise completion dates or production costs based only on this plan.

---

## 21. Commercial plan and adoption validation

**[CONFIRMED BY USER]** This is an independently owned prospective SaaS product, not a contracted BHA project. Do not claim clients or quote pricing as agreed. Build synthetic demo first, approach one school for discovery, then iterate and expand. BRS/SRA/NHC/National Stud are exactly the four targets; school selection for pilot **TBD**.

**Potential commercial model [TECHNICAL/BUSINESS RECOMMENDATION]:** fixed school SaaS licence or tier based on staff/users and support, optional onboarding/migration fee, annual service agreement; BHA integration may be included or priced separately only if legally and contractually appropriate. No validated willingness-to-pay figures exist.

**Customer discovery agenda:** what manual processes exist; who owns data and approvals; existing vendor/contracts and export formats; rough student volume and number of staff; duplicate problems; approval times; BHA requests; retention and under-18 needs; security procurement requirements; decision-maker and procurement timeline; budget and willingness to pilot. Ask for **schemas/examples anonymised or synthetic**, not student data.

**Commercial risks:** switching costs, unwillingness to pay, third-party school systems, disputed records/ownership, protected institutional branding, legal sharing constraints, liability and security support costs, low initial budget. Prototype-first reduces technical risk but not market-fit risk.

---

## 22. Risk register (updated)

| ID | Risk | Severity | Control or gate |
|---|---|---|---|
| R-01 | No school or BHA adopts the product | High commercial | Prospect interviews, no claims of existing endorsement/contracts |
| R-02 | Unlawful 'default' BHA data sharing | Critical | Baseline three-field decision has **no live effect** until formal school/BHA authorisation; ability to disable fields/records |
| R-03 | Platform admin reads all schools' PII without contractual authority | Critical for live | User insists direct access; mandate MFA/audit, privacy review and explicit institutional contractual permission |
| R-04 | Cross-tenant school information leak | Critical | Django scope checks, negative tests, RLS assessment; separate audited platform-admin exception |
| R-05 | Wrong cross-institution identity link | High | Keep live auto-link disabled pending independent proof, approved policy and review. Authorised BHA staff can confirm/correct/unlink with verifiable audit. |
| R-06 | Read-only school users uncover hidden records via counts/exports | Critical | Apply policy before query, count, search, card/table, export and notification |
| R-07 | Student deleted, but restoration/retention misunderstood | High | 48h soft-delete restoration; lawful hold, physical purge timing, 30d backup expiration and audit retention separately governed |
| R-08 | Loss of up to 24h of student updates | High | Daily backup choice explicitly accepted by owner; measure/test RPO/RTO, get institution acceptance before live |
| R-09 | 4h recovery target impossible at budget | High | Provider planning, recovery drills and separate production cost estimate |
| R-10 | £0–£100 / one-month goal mistaken for production assurance | High | Synthetic prototype only, no unsupported SLA or client-ready claims |
| R-11 | Unverified SSO provider/tenant details | High for live | Keep demo login now; verify institutional IdPs and invitations before rollout |
| R-12 | 150-row BHA approval bypass through filter/page/job changes | High | Apply threshold to eligible exported rows, recheck grants at generation/download, audit admin approval |
| R-13 | Background retry duplicates imported students or exports | High | Idempotency keys, atomic per-row saves, stable jobs, retry tests |
| R-14 | Sensitive logs/audit retain too much or are editable | High | Protect prior values, independent security logging, retention and tamper-resistant events |
| R-15 | Data from under-18s mishandled | Critical | DPIA/child privacy, lawful processing, security assessment, no real data in dev |
| R-16 | SRA/Borders or BHA real systems misunderstood | Medium/High | Stakeholder verification; never imply existing endpoints or school system formats |
| R-17 | Migration/refactoring breaks completed Tasks 001/002 | High | Mandatory repo/code audit first and regression tests; change-only future tasks |

---

## 23. Remaining decisions and approval ownership

The owner answered all independently answerable architecture rounds through Section O, plus follow-ups. **Do not reopen an answered choice simply because it differed from a recommendation.** The following are genuinely unverified external facts or implementation-policy details.

| ID | Question requiring evidence/approval | Owner / needed source | Safe interim rule |
|---|---|---|---|
| Q-01 | Which school will pilot, and under what commercial arrangement? | Product owner + invited school | Synthetic four-school demo only |
| Q-02 | Actual Microsoft/Google provider/tenant configuration, staff account provisioning and offboarding integration | Each school IT | Demo login stays; invitation-scoped design |
| Q-03 | Actual mandatory/custom student fields, formats, historical cutoff and existing school numbers | Each school | Legal name/DOB minimum; synthetic school settings; new platform IDs |
| Q-04 | Data retention, erasure/hold policy, child privacy notices and controller-processor roles | Schools, BHA, legal/privacy leads | No real data; 48h UI recovery design without invented legal purge |
| Q-05 | Formal purposes/lawful basis for BHA baseline sharing and extra field search/view/export grants | Schools + BHA/privacy | **No real BHA PII** until agreed |
| Q-06 | Acceptability/legal basis and contractual boundaries of **unrestricted platform-admin record access** | Schools/BHA + privacy/legal | Design user-selected access with MFA/audit; no live unapproved use |
| Q-07 | Actual BHA systems, API clients/OAuth lifecycle and integration contract | BHA IT | Speculative OpenAPI/synthetic integration only |
| Q-08 | Approved evidence sources, independent-proof and abstention policy, dispute escalation and audit retention | BHA + schools + privacy/security | Authorised manual workflow design; live auto-link stays disabled pending approvals |
| Q-09 | Hosting supplier, SLA, measured 4h recovery, accepted ~24h data-loss exposure, 30d backup and subprocessors | Product owner + schools | Single fictional-data development environment; production proposal only |
| Q-10 | Production security review, DPIA, incident response/accountability, legal use of minors' data | Privacy/security stakeholders | No live data |
| Q-11 | Pricing, subscriptions, support, domain and branding/logo permissions | Prospective customers/owner | No assumed purchase or endorsement |
| Q-12 | Legal/contractual acceptance of direct platform read/edit/recoverable delete and internal-only operator access logs, independent oversight and legal-hold enforcement | Schools + legal/privacy/security | Confirmed product privileges; live use requires acceptance, MFA and audit. |
| Q-13 | Destructive populated custom-field erasure and conflict with full-value audit/retention | Institution privacy and owner | Require administrator authority and legal compliance; no unsafe silent deletion |
| Q-14 | BHA identity evidence UI and whether BHA export approval can be self-approved | BHA policy plus owner | Manual evidence/audit and BHA admin approval; never silently assume self-approval policy |
| Q-15 | Remaining gaps in Task 001/002 behaviour and test evidence | Roadmap Organisation and Testing | Use §24.3 for verified evidence and identify gaps explicitly |
| Q-16 | BHA rolling export alert thresholds, overlap handling policy and response ownership | BHA + schools + privacy/security | Prototype with synthetic scenarios. Keep single-export approval at 150; no cumulative approval gate. |
| Q-17 | Correction token lifetime, safe resend, verification and delivery failure recovery | Engineering/security proposes; institutions/privacy validate workflow | Email is required on the public form. Use scoped, revocable correction tokens and safe test delivery; no owner-approved expiry yet. |
| Q-18 | Identity evaluation criteria, independently acceptable false-link risk, reversals and ongoing monitoring ownership | Schools, BHA and privacy/security | Synthetic evaluation and abstention only until proofs/policy are authorised. |

**Already decided, do not mark TBD again:** BHA identity reviewer actors = **all authorised BHA staff**; school duplicate reviewers = **institution staff**; BHA ≥150 export approval threshold; no BHA archived access; daily backups with 30d retention, 4h target and up to ~24h recovery-point exposure; single dev environment; student delete/restore by admin and administrative staff for 48h; school local IDs/prefixes; API versioning; 60-minute inactivity; same-school staff hidden information policy.

---

## 24. Codex and future implementation handover — **NO TASK 003 AUTHORISATION**

### 24.1 Strict instructions

1. **Do not begin Task 003** from these updated docs. Wait for a fresh explicit instruction from the owner.
2. Before any later coding task, inspect repository state, migrations, existing tests and actual Task 001/002 functionality. Never assume the planning file is proof that a feature already exists.
3. Apply the **latest confirmed user answers**, including Sections A–O and final deletion/export clarifications. Do not override them with older assistant recommendations.
4. Preserve four-school tenant independence, BHA oversight role, school field restrictions and operation-specific BHA grants; never merge people automatically or reveal other-school record data to school staff.
5. No real student data in development and no BHA real-data default disclosure before formal lawful school/BHA approval.
6. Preserve direct platform read/edit/recoverable-delete intent under a separately authorised MFA path, deletion confirmation, legal holds and restricted internal tamper-evident logs. Do not infer unrestricted destructive rights or add a school-approval gate.
7. All authorised BHA staff can perform cross-institution identity review/link/unlink; institution staff resolve only their own school duplicates.
8. Institution admins and administrative staff can delete their records **without separate approval**, with 48-hour restoration. Avoid conflating grace period with legal data erasure or backups.
9. Backups daily, 30-day retention, 4-hour recovery-time goal, potential ~24-hour data-loss exposure — no unsupported PITR requirement.
10. No student accounts, document uploads, course/attendance/training/finance modules. Never invent institutional agreements, workflows or an approved field list beyond the conditional three-field baseline.
11. Report actual test/CI/PostgreSQL outcomes, not intended outcomes or previous task claims.
12. Do not purchase, provision, deploy or connect real accounts from this planning update alone.

### 24.2 Required read-first audit when the owner later authorises work

Inspect `AGENTS.md`, `README.md`, current master/discovery docs, Django apps/models/migrations/service/API permissions, React routes/components, environment config, tests and CI. Produce a per-requirement gap table: implemented / partial / missing / contradicts owner decision / stakeholder-blocked, with exact affected files and regression risk. Separate improvements already delivered by Task 002 from new deltas. Do not rewrite working app scaffolding or wholesale refactor to match illustrative diagrams.

### 24.3 Task 002 completion roadmap

**Roadmap Organisation** maintains current status and resolves sequencing and scope with the owner. The completed Task 002 table below retains its original chat assignments as historical evidence; they are superseded for future work by [Workflow V2](docs/feature-development-workflow.md). Future acceptance requires independent verification and owner approval. This roadmap alone authorises no code changes, commits, pushes or deployments.

This section is the single home for current status, ownership, dependencies and next handoff. Track implementation, test verification and GitHub push separately. Link detailed contracts and check results from the appropriate verification record, tied to a tested commit or exact diff; retain the historical snapshots below and identify their revision rather than presenting them as current evidence. Each task has one accountable lead; involve supporting chats for named deliverables or independent reviews, without removing required database, security, CI or release checks.

| Step and objective | Lead chat | Supporting chat and handoff | Depends on | Completion criteria |
|---|---|---|---|---|
| **2.0 Git & project safety.** Protect existing work and establish version history. | Roadmap & Decisions | — | Existing checkout and owner-approved Git scope | Recoverable baseline commit, identifiable branch and remote, existing work accounted for, and evidence of what reached GitHub. |
| **2.1 Database migrations.** Resolve Django model/schema drift. | Database & Migrations | CI & Release Verification returns PostgreSQL migration/test evidence at 2.10. | 2.0 | Model/migration parity and a clean migrated test database with student, contact and audit tables. Verify PostgreSQL application and constraints at 2.10. |
| **2.2 Backend stabilisation.** Fix tests, API defects and lint within existing backend scope. | Backend & API | Security & Tenant Isolation reviews access boundaries. Database & Migrations reviews constraints and transactions. CI & Release Verification records reproducible test evidence. | 2.1 | Complete 002.2A test/lint stabilisation, 002.2B institution isolation, 002.2C validation/error handling/database integrity and 002.2D final backend regression verification. Record the tested checkpoint and any out-of-scope failures. |
| **2.3 Authentication.** Implement demo login and logout with a 60-minute inactivity timeout. | Backend & API | Security & Tenant Isolation reviews session, CSRF and membership enforcement. Frontend & UX receives the endpoint, cookie and membership contract. | 2.2 | Session/login/logout, active membership filtering, CSRF, generic errors, prototype throttling, and server-side idle expiry pass focused and regression tests. Identify the reviewed commit for 2.4. |
| **2.4 Frontend foundation.** Build navigation, login UI and institution switcher. | Frontend & UX | Backend & API supplies the verified 2.3 contract. Security & Tenant Isolation checks tenant state clearance and access revocation behaviour. | 2.3 | Keyboard-accessible authenticated navigation, login/logout and authorised school switching. Handle no-institution, expired session and failed sign-in states. Clear prior-school data and warn before discarding edits where applicable. |
| **2.5 Student listing.** Build table/detail views, search and pagination. | Frontend & UX | Backend & API delivers the tenant-scoped search, detail and pagination contract and regression tests. Security & Tenant Isolation reviews rows, fields and count disclosure. | 2.4 | Accessible table and detail, usable empty/loading/error states, tenant-scoped search, 25 per page by default and 50 maximum. Document compatibility with the existing unpaginated client contract. |
| **2.6 Student creation.** Deliver forms, validation and institution-specific IDs. | Frontend & UX | Backend & API delivers atomic create and server-side ID allocation. Database & Migrations delivers schema/constraint and concurrent allocation evidence. | 2.5 | Authorised staff can save valid records, see field errors and receive a unique, immutable, non-reused institution-prefixed ID. Preserve existing IDs and verify atomic student/person creation. |
| **2.7 Student editing.** Deliver explicit save and protection against concurrent updates. | Frontend & UX | Backend & API verifies versioned updates and returns the conflict contract. | 2.6 | Explicit Save Changes, validation and role-aware controls. A stale edit produces a refresh/retry state and preserves the newer server version. Confirm system-owned fields stay immutable. |
| **2.8 Emergency contacts.** Add, edit and remove contacts, maximum two per student. | Backend & API | Database & Migrations verifies concurrent enforcement and the existing one-primary constraint. Frontend & UX delivers the contact controls. Security & Tenant Isolation reviews nested permissions and archive restrictions. | 2.7; owner decision on removal before removal work | Authorised contact changes are tenant-scoped and audited. Enforce the two-contact cap on nested creation and later additions, including concurrent writes. Keep archived contacts read-only. Verify the owner-approved removal behaviour before closing the step. |
| **002.9A — Student Status, Archive and Protected Audit History.** | Backend & API | Frontend & UX delivers controls. Security & Tenant Isolation verifies denial and audit protection. Database & Migrations reviews audit storage changes. | 2.8; split into 9A.1–9A.3 below | Role-gated history, valid lifecycle transitions, status-preserving versioned archive, no-op handling and protected before/after audit. |
| **002.9B — Archive Restoration.** | Backend & API | Frontend & UX delivers restoration controls. Security & Tenant Isolation reviews writer/school scope. | 9A | Authorised discovery and restore with explicit lifecycle status, original ID, version guard and audit. No deleted-record recovery via archive restore. |
| **002.9C-S — School-Staff Recoverable Student Deletion.** | Backend & API | Frontend & UX delivers controls; Database & Migrations verifies schema, lifecycle and races; Security & Tenant Isolation independently reviews boundaries. | 9B | Own-school writers delete and restore within 48 hours, preserving ID, status, archived state and relationships, with version protection and protected audit. Hide deleted records from ordinary school/BHA access; do not bypass applicable holds or retention. No unauthorised physical erasure. Verify before acceptance. |
| **002.9C-P — Privileged Platform-Administrator Deletion.** | Backend & API | Security & Tenant Isolation independently reviews privileged access; Database & Migrations and CI & Release Verification verify integrity and release evidence. | Separate privileged authentication with confirmed email OTP where application-managed, confirmation, hold and restricted-audit design and independent review | Separate future privileged workstream, outside prototype-only 2.10 acceptance. Preserve direct cross-school authority and the same 48-hour lifecycle. Keep unavailable until safeguards and independent verification are complete; live use requires institutional/legal/privacy approval and Gate 3. |
| **2.10 Prototype final verification.** Run PostgreSQL and security checks and update documentation. | CI & Release Verification | Database & Migrations returns schema/apply and constraints evidence. Security & Tenant Isolation returns tenant and role sign-off. Backend & API and Frontend & UX return regression evidence and correct documentation. Roadmap & Decisions records the final disposition. | 2.0–2.9B, 2.9C-S and required dependencies ready; 2.10-P/C/I/M completed or explicitly descoped by the owner. 2.9C-P excluded from this prototype gate. | Verify PostgreSQL migrations/regressions, deletion/recovery expiry and concurrency, tenant/role isolation, mixed-version fencing, independent security review, frontend/browser/accessibility and GitHub publication/CI evidence. Passing does not establish privileged administration, production security, legal holds or Gate 3. Isolation failures block release. |

#### Evidence snapshot — 1 December 2026

Tasks **2.0–2.8 are complete for their original scopes**. Tasks **002.9A.1–002.9A.3** are published through `c287c26`. See the [verified API inventory](docs/backend-api-verification.md) for revision-specific contracts. Final synthetic verification passed at 2.10; live release verification remains separate.

| Step | Implementation | Test verification | GitHub push status |
|---|---|---|---|
| 2.0 | Complete. Baseline `57408d1` and configured `origin`. | Git history and remote baseline verified. Application tests are outside this step. | Baseline on GitHub `main`. |
| 2.1 | Complete. Migration repair in `2e1ff73` (students `0002`). | Clean PostgreSQL migrations and constraint tests verified during 002.2D. SQLite schema and drift checks passed. | Repair on GitHub `main`. |
| 2.2 | Complete. 002.2A committed as `2c9b56e`. Reviewed 002.2B and 002.2C integrated and verified at the 002.2D checkpoint `a822b7c`. | PostgreSQL 72 passed, 2 failed. SQLite 71 passed, 2 failed, 1 skipped. Both failures were the pending 2.3 session tests, since passed at 2.3. Isolation, constraints, rollback, row-lock contention, Ruff, Django, drift and dependency checks verified. | Checkpoint on GitHub `main`. GitHub CI unverified. |
| 2.3 | Complete at `c78c81a`. Demo session login/logout, login CSRF rotation, 60-minute server-side idle expiry, active membership filtering and process-local throttling. API access uses session authentication. | PostgreSQL 14 focused and 82 full-suite tests passed, including the two deferred tests. SQLite 14 focused tests passed. Independent security review cleared the alternative Basic authentication path and passed 39 focused authentication/isolation tests on SQLite. Ruff, Django and drift checks passed. | Authentication checkpoint on GitHub `main`. GitHub CI unverified. |
| 2.4 | Complete at `a69fe7a`. Login and protected dashboard, session restore/logout, active institution selection, no-access state, tenant-state cleanup and stale-response guard. | CI & Release Verification reran all 13 frontend tests, typecheck and build on Node 24. Frontend & UX reported passing Chrome flows against Django with synthetic SQLite data, zero axe violations on three screens, and passing keyboard and 360px checks. Independent Security & Tenant Isolation reported no blocker before the final development proxy change, which the Chrome run covered. Manual screen-reader and real elapsed 60-minute browser checks unverified. | Checkpoint on GitHub `main`. Both backend and frontend jobs passed in the [2.4 GitHub Actions run](https://github.com/bamswag/School-Admin/actions/runs/46152136415). |
| 2.5 | Complete at `6e112e8`. Scoped searchable table at `/app/students` and read-only detail at `/app/students/:id`. The API retains its legacy array and offers opt-in pagination with a default of 25, a cap of 50 and six fields per row. | CI & Release Verification reran 23 frontend tests, typecheck, build, the full SQLite suite (95 passed, one PostgreSQL-only skip), Ruff, Django, migration drift and diff checks. Backend & API recorded 96 passed on PostgreSQL 17. Frontend & UX reported Chrome coverage of paging, search, keyboard use, school switching, revocation and expiry with synthetic SQLite data, plus zero axe violations on list, detail and unavailable detail at 360px. Independent security review cleared the expiry/detail URL regression. Manual screen-reader and other-browser checks unverified. | Implementation `6e112e8` and roadmap closeout `efb6942` on GitHub `main`. Both [GitHub CI jobs](https://github.com/bamswag/School-Admin/actions/runs/46214502276) passed at `efb6942` (96 pytest on PostgreSQL, Django/drift/Ruff; frontend tests, typecheck and build). |
| 2.6 | Complete at `b15ff00`. Authorised staff create students at `/app/students/new` and open the scoped detail with the assigned ID. Server allocates permanent school-prefixed numbers and rejects client-supplied numbers on POST/PATCH. Student, unverified person, optional contacts and audit save atomically. Forward-only migration preserves existing IDs, including archived records. Quiesce old API writers before backfill and deploy new writers afterward. | CI & Release Verification reran 29 frontend tests, typecheck, build, 103 SQLite backend tests with two PostgreSQL-only skips, Ruff, Django, migration drift and diff checks. Backend & API reported 105 passing PostgreSQL 17 tests. Chrome verified creation, validation, draft warnings and read-only denial. Axe found zero violations on tested creation screens at 360px. Independent database review verified populated upgrades and concurrent allocation. Independent isolation review found no in-scope blocker. Managed security scan, manual screen reader and other browsers unverified. | Published implementation `b15ff00` and closeout `a7572f0`. [GitHub Actions](https://github.com/bamswag/School-Admin/actions/runs/46325185249): backend passed; frontend timed out in the delayed student-detail school-switch test (28 passed, one failed). Frontend typecheck and build were skipped in CI. |
| 2.7 | Complete at `8f3825a`. Eligible staff edit at `/app/students/:id/edit` with explicit save, existing versioned PATCH, and side-by-side stale-draft review before a confirmed reload and new save. Read-only and archived records remain view-only. Navigation warnings and scope cleanup protect drafts. Backend and schema unchanged. | CI & Release Verification reran 39 frontend tests, typecheck, build, and Git diff checks successfully. Chrome with Django and synthetic SQLite verified two staff sessions, a successful save followed by stale `409`, the winning value retained, keyboard and draft flows, and role restrictions. Axe reported zero violations on the tested views at 360px. Backend & API reported 85 SQLite passes with two PostgreSQL-only skips and passing Ruff, Django and migration drift. The unchanged write path reuses prior PostgreSQL contention evidence. Independent isolation review found no blocker. Manual screen-reader and other-browser checks unverified. | Published implementation `8f3825a` and closeout `b0e7c4d`. Both jobs passed in [GitHub Actions](https://github.com/bamswag/School-Admin/actions/runs/46327044577). |
| 2.8 | Implemented at `51d34a3`. Authorised staff can add, edit, remove and restore emergency contacts on active students. Removal frees the slot immediately. Undo restores the same ID within 48 hours if a slot is free. Enforces two active contacts and at most one active primary. Contact writes and audit events are atomic. Apply the forward-only migration with old application instances stopped and keep them retired once removal is enabled. | CI & Release Verification reran 47 frontend tests, typecheck, build, 110 SQLite backend tests with four PostgreSQL-only skips, Ruff, Django, migration drift and Git diff checks. Backend & API recorded 114 PostgreSQL tests passing, including contested adds and add versus restore. Independent database verification covered a populated upgrade, legacy rows, one-primary enforcement, rollback and lock contention. Frontend & UX reported passing synthetic Chrome, keyboard and axe checks. Manual screen reader and other-browser checks remain unverified. | Published `51d34a3` and `f0a0efd`. Both [GitHub CI jobs](https://github.com/bamswag/School-Admin/actions/runs/46328914169) passed at `f0a0efd`; backend log records 114 PostgreSQL passes. |
| 2.9A.1 | Complete at `a332cbf`. School writer role is checked before history lookup. Read-only users retain authorised student detail access without history. | Independent isolation review found no blocker. 115 PostgreSQL and 111 SQLite tests passed, with four PostgreSQL-only skips on SQLite. | Published on GitHub `main`; included in the passing 9A.2 workflow. |
| 2.9A.2 | Complete at `be2d65e`. Versioned reasoned reactivation, status-preserving archive, unchanged no-op saves, and scoped status/archive controls. Migration adds a nullable reactivation reason to audit events; existing history/detail responses stay unchanged. Reversing the migration would discard recorded reasons. | Handoffs report 127 PostgreSQL, 123 SQLite (four PostgreSQL-only skips), and 57 frontend tests passed; Ruff, Django, migration drift, typecheck and build passed. Independent PostgreSQL upgrade, rollback and contention review and isolation review cleared. Chrome/axe covered tested lifecycle views. Manual screen reader, additional browsers and PostgreSQL diagnostic-log checks unverified. | Published on GitHub `main`. Both jobs passed in [GitHub Actions](https://github.com/bamswag/School-Admin/actions/runs/46655672383) at `be2d65e`; backend log records 127 PostgreSQL tests passed. |
| 2.9A.3 | Implemented at `c287c26`. Encrypted student/contact before-and-after events, separately recorded history reads, own-school writer history UI and PostgreSQL append-only guards. Migration 0005 is forward-only and requires old writer fencing and a dedicated keyring. | CI & Release Verification independently recorded 137 PostgreSQL and 132 SQLite passes, with five PostgreSQL-only skips, plus clean migration, Django, drift, Ruff and dependency checks. Frontend 67 tests, typecheck and build passed. Independent security and database reviews cleared the candidate; Chrome verified paging, access revocation and simultaneous reads, with zero axe violations on tested screens. PostgreSQL failure injection on the revised view, manual screen reader and other browsers remain unverified. Live retention, key custody and recovery remain gated. | Published on GitHub `main` at `c287c26`. Both jobs passed in [GitHub Actions](https://github.com/bamswag/School-Admin/actions/runs/46794434525) at `c287c26`. Later synthetic 2.10 receipt-failure injection passed at `2783473`; see final evidence. |
| 2.9B | Implementation and local task acceptance at `06d1395`: own-school writers can discover and restore archived records with selected status, preserved ID/contacts, version protection and protected audit. | Independent regression, database and security checks passed with limitations; see [revision-specific evidence](docs/backend-api-verification.md#archive-restoration-verification-0029b). At this historical checkpoint, frontend revocation during restore and other browsers were unverified; later final 2.10 evidence covers Chrome revocation and Safari lifecycle with limits. Manual screen-reader testing was not performed and is no longer required. | Published in GitHub `main` at `332cf60`; backend and frontend [CI passed](https://github.com/bamswag/School-Admin/actions/runs/47813562402) on that descendant commit. |
| 2.9C-S | School-path synthetic task acceptance complete at `988cdf5`, which contains deletion/recovery `601d14d` and expiry display fix `d01f3b6`. An ahead-of-server device clock can hide an eligible row until corrected. Forward-only migration 0006 requires old reader/writer fencing. Live hold enforcement and approval remain gated. | CI & Release Verification independently tested identical code: PostgreSQL 150, SQLite 145 with five PostgreSQL-only skips, and frontend 86 passed, with clean migration, Ruff, Django, drift, typecheck and build. Database & Migrations confirmed reverse-order races and lock-time expiry on the unchanged backend. Security found no scope blocker. Chrome and Brave verified keyboard, recovery, role and actual deadline passage; axe found zero violations on tested recovery views at 360px. At this historical checkpoint, non-Chromium and mixed-version checks were unverified; later 2.10 evidence covers Safari and the synthetic rehearsal with limits. Manual screen-reader testing was not performed and is no longer required. See [backend verification](docs/backend-api-verification.md#recoverable-student-deletion-0029c-s-school-path). | Published on GitHub `main` at `988cdf5`; backend and frontend [CI passed](https://github.com/bamswag/School-Admin/actions/runs/47856441923) at that commit. |
| 2.9C-P | Deferred privileged-administration workstream; no platform deletion implementation or activation. | Design, implementation and independent security/database/CI verification pending. Live use separately requires institutional/legal/privacy approval and Gate 3. | No platform implementation commit or GitHub CI evidence. |
| 2.10-P | Mandatory compact pagination and a 25/50 UI selector are implemented at `bdec6cd`. The owner confirmed there are no external student-list API users; internal consumers were migrated. | PostgreSQL 156, SQLite 151 with five PostgreSQL-only skips, and frontend 88 passed. Independent database traversal, security review and synthetic browser integration passed on matching file hashes. See [backend verification](docs/backend-api-verification.md#student-listing-pagination-0025). | Published on GitHub `main` at `bdec6cd`. [GitHub CI](https://github.com/bamswag/School-Admin/actions/runs/48385160748) is in progress; its outcome is unverified. |
| 2.10-C | Contact version preconditions, lifecycle version increments, silent no-op handling and conflict review are implemented at `9dcbc3e`. Old writers must be fenced before enabling migration 0007. | PostgreSQL 162, SQLite 157 with five PostgreSQL-only skips, and frontend 91 passed. Independent database race and populated-upgrade checks, security review and synthetic browser conflict flow passed. See [backend verification](docs/backend-api-verification.md#emergency-contacts-0028). Mixed-version recovery remains 2.10-M. | Published on GitHub `main` at `9dcbc3e`. [GitHub CI](https://github.com/bamswag/School-Admin/actions/runs/48618725366) is in progress; its outcome is unverified. |
| 2.10-I | School-facing student responses omit the central person ID at `06cebd5`; the internal Person relationship remains. | Independent PostgreSQL 166 and SQLite 161 passes (five PostgreSQL-only skips) used the initial regression; the expanded privacy regression passed separately on both. Security review found no in-scope blocker; frontend tests and synthetic browser integration passed. See [backend verification](docs/backend-api-verification.md#00210-i-central-identifier-compatibility-inventory). | Published on GitHub `main` at `06cebd5`; GitHub CI for that revision is unverified. |
| 2.10-M | Synthetic prototype verification passed using a maintenance window and separately controlled PostgreSQL credentials. | Populated upgrade and recovery, active old-session termination and old-credential denial before/after migration and recovery passed on backend `06cebd5`, unchanged at `2783473`. Security independently verified removed-data hiding and cross-school boundaries and signed off the synthetic scope. Production deployment controls and live recovery remain unverified. See [rehearsal evidence and procedure](docs/backend-api-verification.md#00210-m-mixed-version-rehearsal--12-december-2026). | Rehearsal scripts and evidence published at `2783473`; both jobs passed in [GitHub CI](https://github.com/bamswag/School-Admin/actions/runs/49164140454). The workflow does not itself run the rehearsal scripts. |
| 2.10 | Synthetic prototype gate passed at `2783473`, subject to the recorded limits; live approval and Gate 3 remain separate. | GitHub CI passed PostgreSQL 166 and frontend 91 tests; SQLite 161 passed with five PostgreSQL-only skips. Database closed the revised-view history-receipt failure-injection gap and Security signed off tested synthetic boundaries. Chrome lifecycle, archive revocation/expiry, tested keyboard and 360px axe checks passed; Safari's synthetic main lifecycle passed with documented limits. Combined first-plus-last search remains a limitation; Roadmap & Decisions confirmed the current contract does not specify full-name token matching. See [final verification record](docs/backend-api-verification.md#00210-final-verification--14-december-2026). | `2783473` published and [GitHub CI passed](https://github.com/bamswag/School-Admin/actions/runs/49164140454). The verification evidence describes that tested revision. |

#### Next handoff and owner decisions

- **Next handoff: Roadmap Organisation.** Maintain the synthetic prototype gate disposition and prepare the next feature for explicit owner authorisation. Combined first-plus-last name search remains a documented limitation; later advanced search is not authorised by this gate. Live deployment fencing and Gate 3 remain separate.
- **2.9C-P:** Outside prototype-only 2.10 acceptance. Email OTP is the confirmed application-managed human-admin MFA method; enrolment/recovery, verification expiry, additional audit readers, audit retention and emergency-hold operational details remain unresolved. No platform deletion implementation or test has been performed; institutional/legal/privacy approval and Gate 3 remain separate live gates.
- **2.8 removal decision.** The owner approved a 48-hour undo for emergency contacts if an active slot is free. If another contact is already primary, the restored contact returns as regular. Physical deletion requires a separately approved retention policy. See the [decision log](docs/decision-log.md#emergency-contact-removal-0028).
- **2.9 history decisions resolved:** AD-01 denies all edit history to read-only staff. AD-10 requires full protected values and unchanged semantics for no-op student writes. Unresolved deployment and stakeholder choices remain in §23 and §27.

Task 003 and other later features remain on hold. Use this section for handoffs and current evidence.

#### Narrow Task 002 handoffs and acceptance

Each row is an independently tested change. Lead signs off the exact commit, shares API/schema/UI and reruns relevant integration checks. Escalate any failed access or integrity check before release. Stop after the assigned slice.

| Slice and dependency | Lead and support | Acceptance and evidence |
|---|---|---|
| **002.9A.1 History permission**; 2.8 | Backend & API; Security & Tenant Isolation checks server and indirect disclosure | Gate existing history on own-school writer role before lookup. Both writer roles succeed; deny read-only including metadata, foreign scope, revoked memberships and alternate serializers. Keep audit schema stable. |
| **002.9A.2 Status/archive and student no-op**; A.1 | Backend & API; Frontend & UX status/archive controls | Preserve Active → Completed/Withdrawn and add reactivation from either with audited reason. Use explicit archive confirmation and scoped versioned writes. Prove valid no-op leaves version/audit alone, with stale rejection and atomic rollback. |
| **002.9A.3 Protected audit**; A.1–A.2 and audit protection design reviewed | Backend & API; Database & Migrations verifies upgrade, rollback handling and atomicity; Security & Tenant Isolation verifies value access and tamper controls; Frontend & UX history screen | Protect scoped before/after values for meaningful student/contact changes, report missing historical values, and audit reads. Verify actor/operation/version, no sensitive data in ordinary responses/logs, write rollback, tamper detection/resistance and append-only behaviour. Store synthetic data only. |
| **002.9B / 002.9C-S**; sequential after 9A | As assigned in main table | Verify PostgreSQL races, stale retries, preserved ID and contact relationships, timing boundaries and negative school/role access. Distinguish archived, deleted and separately removed contacts. 2.9C-P is a separate privileged workstream. |
| **002.10-P Pagination compatibility**; 2.5, before final 2.10 | Backend & API; Frontend & UX migrates consumers and exposes selectable 25/50; Security & Tenant Isolation reviews scoped counts | Inventory internal and known external consumers and confirm migration plan before switching. Make pagination mandatory and default to 25, accept only 25/50, retire legacy response after migrated consumer and large dataset checks. Verify correct links, filters, ordering and totals. |
| **002.10-C Contact conflict and no-op safeguards**; 2.7/2.8 and contract review, before final 2.10 | Backend & API; Database & Migrations proves PostgreSQL concurrency; Frontend & UX implements conflict guidance | Preserve whole-profile locking, reject stale edits even to different profile fields. Add independent contact stale-write protection, verify independent profile/contact writes, and suppress no-op contact events and version bumps. Assert lifecycle races and no automatic retry. |
| **002.10-I Person identifier minimisation**; 2.5, early evidence review in 9A.1 | Backend & API; Security & Tenant Isolation reviews correlation | Inventory current list/detail exposure and callers. Remove central IDs from ordinary school-facing projections without an authorised purpose, through a compatibility-aware cutover. Confirm compact rows remain free of central IDs and no other response reintroduces them. Verified leakage blocks release. |
| **002.10-M Mixed-version release verification**; 2.6/2.8 and lifecycle schemas before final 2.10 | CI & Release Verification; Database & Migrations rehearses upgrade and recovery; Security & Tenant Isolation verifies removed rows | Verify populated upgrades, old-version retirement and supported rollback. Confirm that old readers cannot serve logically removed contacts and old writers cannot bypass counters/states. Use scheduled maintenance if needed; block release if safe rollback/roll-forward is unproven. |
| **Post-002.10 — Table/card switcher**; after 2.10 and before Gate 1 | Frontend & UX; Security & Tenant Isolation reviews projection | Small UI-only slice. Share the same authorised rows, pagination, search and filters in both views. Verify keyboard/mobile access and no persistence or disclosure of previous-school data. |

### 24.4 Change-control template

```text
Decision ID:
Date / owner:
Original requirement and latest owner answer:
Current code evidence:
Proposed exact change and affected migrations:
Tenant, platform-admin, BHA and child-data security impact:
Operational/retention impact:
Tests required and actual run results:
Status: Proposed / Owner approved / Stakeholder required / Implemented and verified
```

### 24.5 Examples of forbidden inference

- 'The BHA automatically gets legal names' does not authorise real disclosure before school/BHA lawful onboarding.
- 'Full platform administrator access' does not mean the school's ordinary staff can read everyone else or that a platform admin may erase logs.
- 'Delete after 48 hours' does not override lawful holds or mean all encrypted backups disappear at hour 48.
- 'All BHA staff may verify identity' does not mean matches can be automatically created on name+DOB or that BHA can edit school-owned fields.
- 'Task 002 complete' does not prove every additional A–O requirement exists; inspect code.
- 'Four-hour recovery' does not prevent losing changes since the last daily backup.

### 24.6 Task brief and handoff templates

Roadmap Organisation gives the feature lead a short starting pack based on the current roadmap and a verified Git baseline. Use the current [Workflow V2](docs/feature-development-workflow.md) feature brief and completion report; the historical task template below remains useful for Task 002 evidence. Include links rather than repeating project history:

```text
Task ID and objective:
Lead chat; supporting chats and their specific deliverables or reviews:
Starting branch and commit (and relevant existing diff):
Prerequisites and evidence they are met:
Applicable requirement IDs/sections, approved decisions, contracts and gates (links):
Acceptance criteria:
Exclusions:
Unresolved decisions or blockers:
```

Tailor each handoff to its recipient and share with the lead and Roadmap Organisation. Link the verification record instead of copying full logs or the conversation; retain logs and exact file hashes where needed to diagnose or identify the reviewed snapshot.

```text
Task ID; recipient and next lead:
Change and relevant API, schema, UI or security contract:
Tested commit or exact diff; implementation and GitHub push status:
Checks, outcomes and evidence links (including independent reviews):
Unverified items and blockers:
Next assignment and prerequisites:
```

Keep related fixes in the task chat. For a substantially different task, use a fresh brief and current Git baseline; do not carry forward old evidence as proof for a different revision without establishing that it applies.

---

## 25. Verified research sources and verification caveats

Originally checked **18 November 2026** (sources are carried forward, **not reverified** in this 23 November document update). Sources establish public educational roles and general security/privacy guidance only. They **do not** establish procurement, software vendors, existing data formats, authorisation to process student records, or data-sharing consent.

- **[S1] British Racing School — Courses:** https://brs.org.uk/courses/ . Official descriptions of its racing education and courses.
- **[S2] Borders College — Scottish Racing Academy:** https://www.borderscollege.ac.uk/sra . Official account of SRA collaboration and education offer.
- **[S3] National Horseracing College — Courses:** https://www.thenhc.co.uk/courses/ . Official course catalogue and foundation/apprenticeship pathways.
- **[S4] The National Stud — Education:** https://nationalstud.co.uk/education . Official stud training and education programme.
- **[S5] British Horseracing Authority — Recruitment and Training:** https://www.britishhorseracing.com/about/recruitment-training/ . Official sector recruitment/training role.
- **[S6] ICO — Data sharing and children:** https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/data-sharing-a-code-of-practice/data-sharing-and-children/ . Children’s data requires particular care and risk assessment.
- **[S7] ICO — Data protection by design and default:** https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/guide-to-accountability-and-governance/data-protection-by-design-and-by-default/ . System design and default-protection expectations.
- **[S8] ICO — Data protection principles:** https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/ . Data minimisation, storage limitation and other principles.
- **[S9] OWASP API Security Top 10 (2023):** https://api-security.owasp.org/editions/2023/en/0x11-t10/ . Includes broken object-level, property-level and function-level authorisation risks.
- **[S10] Django 5.2 LTS release notes:** https://docs.djangoproject.com/en/5.2/releases/5.2/ . Verify current security maintenance and compatibility before choosing exact pin.

### Source limitations and warnings

- The SRA/Borders relationship is evidence of collaboration; **which party legally controls any specific student record is unknown**.
- Course types at the four providers illustrate why configurable fields may be useful; they do **not** justify building course management now.
- ICO and OWASP references are guidance, not project-specific legal certification.
- Django release version is a current **proposal**. Pin and verify actual supported package versions when starting implementation; avoid outdated or unmaintained dependencies.
- This revision incorporates the original six discovery sections, Sections A–O and subsequent explicit clarifications. No live institutional requirements interview has yet occurred.

---

## 26. Latest consistency audit and completion state

This is a historical document-consistency checklist, not independent proof of implementation or test results. Later decisions and checkpoint evidence are in the decision register and [§24.3](#243-task-002-completion-roadmap).

| Required fact | Status in this revised plan |
|---|---|
| Exactly four schools plus separate BHA oversight organisation | CONSISTENT |
| Student-record MVP excludes courses, enrolments and analytics; these are separately approved future scope | See [future scope decision](School%20Admin%20Project%20Decisions.md#owner-future-scope-decision--2-december-2026); no development authorisation |
| Task 002 synthetic prototype complete; Task 003 deliberately on hold | Current implementation, verification and GitHub evidence in §24.3 |
| One website/DB and one current fictional-data development environment | CONSISTENT |
| Institutional SSO eventual, demo login now, admin MFA and 1-hour inactivity | CONSISTENT |
| Platform-admin direct all-school record access | CONSISTENT; legal/live governance **open** |
| Institution staff own-school duplicate review; all BHA staff central identity review | CONSISTENT |
| BHA baseline three fields only after formal approval, school controls grants | CONSISTENT; live approval **open** |
| BHA sees non-archived Active/Completed/Withdrawn only | CONSISTENT |
| BHA authorised user/API exports; ≥150 rows needs admin approval | CONSISTENT |
| Records school-owned; gated identity linking never merges or transfers source records | CONFIRMED DESIGN; live matching approvals outstanding |
| Read-only school views full by default, optionally restricted fields/entire records | CONSISTENT |
| Mandatory selectable 25/50 pagination, API `/api/v1/`, atomic saves, async exports | Pagination implemented and verified at 2.10-P; async exports planned |
| Admin/admin staff may delete without approval and restore within 48h | CONSISTENT; physical purge governed by law |
| Permanent nonreused school-prefixed IDs and imported new IDs | CONSISTENT |
| Daily encrypted backups retained 30 days, 4h RTO target, ~24h potential RPO | CONSISTENT; target **not independently tested** |
| School-specific real fields, legal retention, contracts, hosting, IdP data and BHA system | EXTERNAL STAKEHOLDER DECISIONS STILL OPEN |
| Implementation and test claims | Check the cited revision and evidence in [§24.3](#243-task-002-completion-roadmap); this checklist does not independently verify every claim. |

**Final instruction:** This is an updated **planning and requirements reference**, not an instruction to implement Task 003. The repository must be inspected and any future changes separately authorised. All current development data must remain fictional.

---

## 27. End-to-end milestone gates

These gates supplement the Task 002 checkpoint at §24.3. None is passed end to end at `f0a0efd`. Under Workflow V2, **Testing** coordinates exact-revision evidence and required genuinely independent boundary/recovery reviews; **Roadmap Organisation** records disposition and open approvals. The prior chat names in the historical gate descriptions identify previous roles, not automatic future assignments. Use synthetic data and record automated tests, manual workflows and independent reviews separately. Missing required evidence keeps the relevant gate open. A positive journey cannot offset a negative access or integrity failure.

### Gate 1 — School Workflow Verification

**Owner:** Frontend & UX leads the end-to-end journey; Backend & API supplies lifecycle services; Database & Migrations supplies integrity evidence; Security & Tenant Isolation independently checks permissions. **Prerequisites:** 002.10, post-002.10 table/card switcher, authorised intake and review work. **Requirements:** REG-01/02, STU-01–10, NFR-03.

**Journey:** Applicant opens a school-specific public link, gives a required email and submits without an account. Applicant uses an expiring email link to correct the pending submission. The queue validates data and flags duplicates. Staff reject, request correction or approve exactly once. Approval atomically issues the school number and creates record, person and audit. Staff search/view/edit, switch table/card, manage and recover contacts, change status and reactivate with reason, archive/unarchive, recover a deleted record within 48 hours preserving prior state, and inspect protected audit. Read-only users can neither write nor read any edit history.

**Pass:** Prove account-free submission, school isolation, writer/read-only distinctions, duplicate flags without merge, idempotent approval, permanent ID, field validation, independent contact edits and stale rejection. Rehearse archives, student and contact recovery at their separate boundaries, retained relationships, audit and accessible browser interaction. **Fail:** cross-school access, unauthorised action, double approval, overwritten edits, lost data or an unverified required journey. **Baseline:** protected history, archive restoration and school deletion recovery are implemented; public workflow and full lifecycle acceptance remain incomplete. Gate 1 remains open; see [§24.3](#243-task-002-completion-roadmap) for checkpoint evidence.

### Gate 2 — Data Governance & BHA Verification

**Owner:** Security & Tenant Isolation leads verification; Backend & API provides grant/matching/export evidence; Frontend & UX verifies oversight flows; Roadmap & Decisions records external approvals. **Prerequisites:** verified school scoping, synthetic grants, identity evidence policy and isolated export workflow. **Requirements:** SHR-01/02, ID-01/02, BHA-01–04.

**Journey:** School grants permitted fields/records/operations. BHA user and scoped client authenticate and search. The matching process produces suggestions, verifies only policy-qualified independent evidence, and refers the rest. Authorised staff use the dashboard, inspect permitted evidence, retain prior human decisions on conflict, and confirm/correct/unlink as appropriate. They consult separate school values, obtain approved exports and handle monitoring alerts. Revocation blocks subsequent reads and pending deliveries. Versioned decision history includes every automatic link.

**Technical pass:** Fictional policy and data only. Prove field/record/operation filtering, independent processing and evidence grants (negative tests in both directions), abstention on weak/conflicting evidence, approved evidence provenance, reversible concurrent review, no record merge or school-side inference, archive/deletion exclusion, single export approval at 150, rolling monitoring for human and machine principals, and grant revocation at search/generation/download. Exercise overlap and repeated retrieval with synthetic policies without setting live thresholds. **Fail:** any cross-purpose disclosure, weak-evidence link, unauthorised export or revocation bypass. **Baseline:** separate oversight organisation and unverified Person records exist; matching, grants and export paths are planned.

**Live-data governance pass:** Schools, BHA and legal/security approve documented legal basis, controller roles, evidence and disclosure policies, minimisation, retention, correction/dispute, monitoring response and security evidence. Until then no live matching activation or real-data disclosure. Synthetic technical approval alone cannot satisfy this gate.

### Gate 3 — Operational Reliability & Security

**Owner:** CI & Release Verification; Database & Migrations rehearses recovery; Security & Tenant Isolation checks MFA, privileged authorisation and event separation; Roadmap & Decisions tracks institutional/legal acceptance. **Prerequisites:** supported deployment configuration, backup/restore runbook, monitored incident process, and authorised synthetic privileged workflow. **Requirements:** ORG-03, IAM-01–04, AUD-01, OPS-01/02, NFR-01/14–16.

**Journey:** School administrator invites and revokes staff; school switch clears prior state and existing sessions lose revoked access. With MFA, the privileged operator directly reads/edits and confirms recoverable deletion without school approval; restore previous state and verify holds. Ensure operator logs are internally accessible to approved reviewers and absent from school-facing history. Simulate outage detection, incident response, backup restore and integrity checks. Rehearse compatible update/rollback and incompatible maintenance with writer fencing, old-version retirement and verified service reopening.

**Pass:** Record working revocation, session scope and safe log/audit configuration; independently verify the confirmed email-code admin MFA flow, expiry/replay/abuse and recovery controls, plus institution/BHA assurance acceptance. Test recovery from independently stored encrypted backups, including recovered-record integrity and measured RTO/RPO against the four-hour target and accepted daily exposure. Require safe rollback/roll-forward evidence, monitored alerts, operational owners, exact CI/run identity and production configuration review. **Fail:** expired/revoked access succeeds, restored data is incorrect, old version exposes hidden rows, security/backup verification is missing, required stronger authentication is unmet, or recovery misses an accepted release criterion. **Baseline:** local session and CI/PostgreSQL checks exist; invitation/SSO, production MFA, monitoring, recovery and operations rehearsals are unresolved.

### Evidence ledger at the 2.8 checkpoint

| Gate | Existing evidence | Required evidence still open | Status |
|---|---|---|---|
| 1 | 2.4–2.8 Git, PostgreSQL, frontend and synthetic browser handoffs in §24.3 | Email correction/replay, approval once, reactivation, full lifecycle/recovery, protected history and table/card end-to-end. Accessibility and state transitions at the tested SHA. | Open |
| 2 | Synthetic oversight organisation and school isolation tests | Separately authorised matching and disclosure, human override, synthetic proof/abstention and export monitoring/revocation. Independently approved live evidence and agreements for the separate governance gate. | Technical and live both open |
| 3 | 2.3 session/revocation checks and 2.6/2.8 migration and lock evidence | Privileged MFA/direct operations and internal log review, incident drill, measured restore, compatible rollback and incompatible maintenance, plus performance/security/accessibility on release candidate. | Open |

### Critical path and evidence checkpoints

1. **Synthetic prototype:** §24.3 closes permission, audit, lifecycle and integrity gaps before 2.10. Then a separately authorised public registration/review workstream completes Gate 1. CI/browser checks cover Chromium plus an additional practical browser, keyboard/mobile and actual idle expiry. Axe evidence is limited to the tested screens.
2. **Evaluation MVP:** Authorise small §28 slices, validate workflows with prospective institutions and synthetic data, collect usability and adoption evidence. Gate 2 technical is required for a BHA evaluation. Pilot/disclosure arrangements require separately approved scope.
3. **Production:** Pass applicable Gate 1, Gate 2 governance and Gate 3 for the approved rollout. Require signed agreements, privacy/child-data safeguards, institution-approved sharing and retention, MFA, independent security evidence and measured recovery. No live data while an applicable approval is missing. Verify budget, support and pilot readiness without assumed commercial demand.

## 28. Dependency-driven future workstreams

Planning only. Task 003 remains on hold. These historical workstream cuts preserve requirements and dependencies; their former chat assignments are superseded for future work by Workflow V2. Future delivery uses one feature lead across implementation with specific independent reviews, as described in the current status above. No row authorises implementation.

| Order and requirement | Lead / key reviewer | Dependency, slice and acceptance |
|---|---|---|
| 1. Public registration (REG-01) | Backend & API / Frontend & UX and Security & Tenant Isolation | After Task 002 and authorisation. First deliver scoped form, required email, validation, age-aware notices and pending submission. Separate correction slice delivers secure expiring token email, verification, resend/failure feedback, rotation/revocation and one-time correction flow before approval. Verify replay, delivery failure and cross-school denial. |
| 2. School review (REG-02, STU-08) | Backend & API / Frontend & UX and Database & Migrations | After pending submissions. Review, correction/reject, duplicate flags and atomic approval once under concurrency. Only school staff resolve own-school repeats. Never merge. |
| 3. Required/custom fields (STU-03/04) | Backend & API / Frontend & UX and Database & Migrations | After lifecycle foundation. Per-school typed settings, versioned requiredness for new records and historical edit compatibility. Test hidden/configured fields, unsafe type change denial and preservation of populated fields. |
| 4. Historical import (IMP-01) | Backend & API / Database & Migrations and Frontend & UX | After field/duplicate validation. CSV/XLSX preview first, then atomic valid-row processing with idempotency and new IDs. Release only with format, size and spreadsheet safety checks. |
| 5. Advanced views (STU-07/09) | Frontend & UX / Backend & API and Security & Tenant Isolation | After pagination and school visibility contracts. Dedicated table/card switcher after 2.10 and before Gate 1; advanced filters and counts are a separate slice. Verify no hidden-record, count or field leakage. |
| 6. Staff provisioning (IAM-01–03) | Backend & API / Security & Tenant Isolation and Frontend & UX | After agreed provider/tenant contracts. Invitations/revocation first, then SSO and distinct privileged MFA. Prove unauthorised or wrong-tenant login cannot confer membership. |
| Privileged operator services (ORG-03, AUD-01) | Backend & API / Security & Tenant Isolation and Database & Migrations | 002.9C-P is separate from prototype 2.10. Design privileged MFA, hold and restricted audit boundaries before the platform-delete path; ship direct read/edit as separate scoped tasks. Verify target, version, action allowlist, no audit erasure or ordinary school disclosure. Live activation requires Gate 3 and governance. |
| 7. BHA grants (SHR-01/02) | Backend & API / Security & Tenant Isolation and Frontend & UX | Start with synthetic operation-specific permissions and grant preview/revocation. Test field/record denial and archived/deleted exclusion. Actual governance precedes live use. |
| 8. Candidate review and matching (ID-01/02) | Backend & API / Security & Tenant Isolation and Database & Migrations | After matching/evidence policies. Candidate discovery, BHA oversight dashboard and human review, then separate synthetic verified auto-link exercise. Test prior human decisions overriding automation, audited correction, abstention, concurrency and no merger. |
| 9. BHA portal/API and consolidation (BHA-01/02) | Backend & API / Frontend & UX and Security & Tenant Isolation | After grants and reviewed identities. Scope human and machine clients separately; return permitted fields per school, keep unverified records distinct. Test revocation/visibility. |
| 10. Export and monitoring (EXP-01, BHA-03/04) | Backend & API / Security & Tenant Isolation | After scoped queries and durable jobs. School exports first, BHA approval/expiry next, rolling monitoring/alert delivery last. Verify bounds, overlapping retrieval, cancellation, retries and safe output/downloads. |
| 11. Notifications and access logs (NOT-01, AUD-01) | Backend & API / Frontend & UX and Security & Tenant Isolation | After source workflows. In-app events scoped to authorised recipients and current access; no sensitive content or hidden counts after revocation. |
| 12. Operational/pilot readiness (OPS-01/02) | CI & Release Verification / Database & Migrations, Security & Tenant Isolation and Roadmap & Decisions | Rehearse release/restore/incident handling and assess capacity, migration safety, independent security, legal/retention and contract/pilot evidence. Gates 1–3 apply before intended rollout. |

### 28.1 Remaining work packages — planning only

This section organises existing requirements; it is **not** a second live status tracker. Current Task 002 status, exact checkpoints and next handoff remain in [§24.3](#243-task-002-completion-roadmap). IDs prefixed `RW-` below are **proposed planning labels**, not authorised tasks. Existing `AN-01`, `AN-02` and `AN-05` appear in the future planning documents; `AN-03` and `AN-04` below are proposed labels for existing employment and survey scope, not previously established task IDs. No phase authorises development. Priorities indicate dependency and risk, not a deadline.

For each package the **lead** is accountable end to end; named support supplies the stated review. “Acceptance / proof” describes deliverables and required evidence, not a claim of completion. Unless explicitly stated otherwise, implementation is **planned only and requires a fresh owner task**; hand off the tested commit/diff, contract, results and blockers to **Roadmap Organisation**. Testing coordinates genuinely independent security and database assessment of affected boundaries and records exact-revision PostgreSQL/CI and release evidence where applicable. External approval never follows merely from synthetic testing.

#### Phase 1 — Finish the student-record prototype

| ID / objective / priority | Status and dependencies | Lead / specific support | Deliverable, acceptance / proof, blocker and next handoff |
|---|---|---|---|
| **002.9C-S** — school deletion acceptance; Critical: access and recovery | Implemented, acceptance open; 9B; §24.3 has exact evidence | Backend & API; Database & Migrations verifies races; Security & Tenant Isolation reviews boundaries; Frontend & UX verifies UI | Verify preserved ID/status/archive/contacts, 48h boundary and rollback, school/role denial and accessibility; disposition remaining reverse-order races and expiry UI. Evidence at reviewed SHA to CI & Release Verification; owner-approved 9C scope only. |
| **002.9A.3 / 9B residual checks** — history and archive confidence; High: protected data | Synthetic 2.10 receipt failure and Chrome archive revocation/expiry checks passed at `2783473`; Safari-specific revocation remains unverified | Backend & API; Database & Migrations tests failure; Frontend & UX tests browser | Pin affected revision, rerun or justify applicable independent checks, document receipt failure suppresses history and archive revocation/expiry behaviour; send results to CI & Release Verification. |
| **002.10-P** — bounded list cutover; High: compatibility and resource use | Implemented and synthetic verification complete at `bdec6cd`; see §24.3 | Backend & API; Frontend & UX migrates callers; Security & Tenant Isolation checks counts | Inventory clients, approve cutover, deliver mandatory 25/50/default-25 contract and migrated UI; test scoped filters, totals, ordering, links and large data. Unknown external consumers block removal until resolved. |
| **002.10-C** — independent contact conflicts; High: lost updates | Implemented and synthetic verification complete at `9dcbc3e`; see §24.3 | Backend & API; Database & Migrations proves PostgreSQL races; Frontend & UX gives conflict guidance | Define separate contact precondition, preserve whole-profile locking and validate before no-op; test same-contact stale rejection, disjoint success, archive/remove race and no spurious audit/version. |
| **002.10-I** — minimise central IDs; High: correlation risk | School-facing responses omit the central ID at `06cebd5`; see §24.3 | Backend & API; Security & Tenant Isolation checks correlation | Inventory callers, agree compatibility cutover and remove unnecessary central IDs from ordinary school projections; regression-test every affected response and consumer. |
| **002.10-M** — mixed-version safety; Critical: removed data exposure | Synthetic maintenance and recovery rehearsal passed at `2783473`; live deployment controls remain unverified | CI & Release Verification; Database & Migrations rehearses; Security & Tenant Isolation checks removed data | Test populated migration, old reader/writer fencing, rollback/roll-forward and recovery without exposing removed records. Failed fencing blocks release; no claim based on clean schema alone. |
| **002.10** — prototype verification; Critical: release gate | Synthetic gate passed at `2783473`; excludes 9C-P and live approval | CI & Release Verification; Database & Migrations and Security & Tenant Isolation provide independent sign-off | Run full PostgreSQL and frontend suites, CI, browser/keyboard/mobile and secondary browser, migration and isolation checks; publish exact revision and record unresolved gaps. Any tenant/field/privilege leak blocks release. |

#### Phase 2 — Core school administration

All packages are **not yet verified as implemented** and follow Task 002 plus explicit authorisation. Requirements and exact dependencies take precedence over the illustrative order.

| ID / objective / priority | Dependencies | Lead / specific support | Deliverable, acceptance / proof and blockers |
|---|---|---|---|
| **RW-REG-1** — secure pending public submission; High: intake foundation | 002.10; planned requirement, implementation not authorised | Backend & API; Frontend & UX forms; Security & Tenant Isolation checks public scope | School-scoped form with required email, age-aware notice and pending submission; synthetic tests prove no student account, cross-school leak or unauthorised official record. |
| **RW-REG-2** — correction and staff review; High: reliable approval | RW-REG-1 | Backend & API; Frontend & UX review; Security & Tenant Isolation token review; Database & Migrations tests races | Scoped revocable expiring email correction, safe resend and delivery failures; reject replay/finalised tokens, staff review and approve once atomically. Token expiry and external delivery/privacy policy need decisions before the affected feature. |
| **RW-DUP** — school duplicate review; High: record integrity | Registration/create; owner decision on proposed same-school association | Backend & API; Frontend & UX review flow; Security & Tenant Isolation validates no cross-school hints | Flag possible same-school matches without merge; staff resolve and audit intentional repeats or false matches. Synthetic ambiguous cases and tenant tests; association remains a proposal pending owner approval. |
| **RW-FIELDS** — configurable fields and visibility; High: confidentiality and school fit | Task 002; school rules confirmed before live | Backend & API; Frontend & UX settings; Database & Migrations checks versions; Security & Tenant Isolation checks leakage | Version typed required/custom settings for new records, preserve older edits and prevent unsafe populated type changes; enforce hidden fields/records before list, search, count and exports. School-specific fields and destructive retention rules need external approval. |
| **RW-IMPORT** — validated historical import; High: data integrity | RW-FIELDS and duplicate review | Backend & API; Database & Migrations tests atomicity; Frontend & UX preview | CSV/XLSX mapping, validation, per-row errors and duplicate flags, partial valid-row success, idempotency and new permanent IDs; test replay, formula safety and tenant denial. Actual formats and cutoff require schools. |
| **RW-VIEWS** — post-2.10 table/card, then advanced search; Medium: usability | 002.10; table/card before Gate 1; advanced filters after visibility contract | Frontend & UX; Backend & API query contract; Security & Tenant Isolation projection review | First share scoped rows, paging and filters in keyboard/mobile table/card views; separately add authorised combined filters/counts without hidden-record leakage. Verify both views under role and school changes. |
| **RW-SCHOOL-EXPORT** — school reports; High: disclosure | Scoped queries and visibility; approved field/permission policy | Backend & API; Frontend & UX UI; Security & Tenant Isolation export review | Own-school authorised columns, safe CSV/XLSX, private expiry, fresh permission check and audit; test injection, revocation and hidden fields. Read-only individual downloads remain a proposal. |
| **RW-NOTIFY-AUDIT** — in-app notifications and authorised access history; Medium | Source workflows and scoped access events | Backend & API; Frontend & UX recipient UI; Security & Tenant Isolation checks leakage | Deliver scoped registration/duplicate/job/access notifications and authorised histories without hidden counts or sensitive logs after revocation; test current membership and recipient scope. |

#### Phase 3 — Authentication and institution administration

| ID / objective / priority | Status and dependencies | Lead / specific support | Deliverable, acceptance / proof and blockers |
|---|---|---|---|
| **RW-IAM-INV** — invitations, roles and offboarding; High: access control | Demo login exists; invitation/management planned | Backend & API; Frontend & UX staff UI; Security & Tenant Isolation reviews | Institution admin invites and revokes scoped roles; test replay, wrong school, immediate revocation and existing session/switch cleanup. No new institution role. |
| **RW-IAM-SSO** — institution SSO; High: live authentication | RW-IAM-INV; actual provider/tenant details and school approval for live | Backend & API; Security & Tenant Isolation validates token/membership | Synthetic OIDC integration tests issuer/audience/subject, invitation and revoked membership; provider configuration and offboarding integration require each school. Demo password login is not production SSO. |
| **RW-IAM-ADMIN** — privileged authentication and monitoring; Critical: high privilege | Separate platform/BHA policy, confirmed application-managed email OTP, recovery/freshness design and assurance review | Backend & API; Security & Tenant Isolation independently reviews | Design secure one-time expiring codes, replay/abuse controls, delivery failure, mailbox compromise, email change, recovery, session/reauthentication and code-free monitoring; synthetic tests cover failed/expired/replayed challenges and revocation. No numeric policy is approved. NIST/NCSC limitations and stakeholder acceptance gate live use. |

#### Phase 4 — BHA oversight and integrations

| ID / objective / priority | Dependencies | Lead / specific support | Deliverable, acceptance / proof and blockers |
|---|---|---|---|
| **RW-BHA-GRANTS** — school-controlled disclosure; Critical: privacy | Scoped school queries; independently approved purposes/fields for live | Backend & API; Security & Tenant Isolation tests field/operation boundaries; Frontend & UX preview | Synthetic school/record grants, separate search/view/export permissions and preview; test immediate revocation and archived/deleted exclusions. Live disclosure requires formal lawful school/BHA agreement. |
| **RW-BHA-IDENTITY** — evidence and review; Critical: wrong-person linkage | RW-BHA-GRANTS; approved proof/evidence policy before live automation | Backend & API; Security & Tenant Isolation reviews purpose isolation; Database & Migrations tests concurrency | Candidate suggestions and authorised BHA confirm/correct/unlink first; separate synthetic auto-link evaluation must prove independent evidence, abstention, preserved human priority and no merge. Exact proof/risk criteria remain external decisions. |
| **RW-BHA-ACCESS** — portal, API and BHA users; High: authorised delivery | RW-BHA-GRANTS and appropriate identity reviews | Backend & API; Frontend & UX portal; Security & Tenant Isolation checks machine/human scopes | BHA-admin user controls and grant-filtered human/machine search and consolidated profiles; test each school projection and revocation. BHA systems and client contracts are unknown. |
| **RW-BHA-EXPORT** — approval and monitoring; High: bulk disclosure | RW-BHA-ACCESS, scoped durable jobs; threshold counting decision | Backend & API; Security & Tenant Isolation reviews | Eligible export, BHA-admin approval at 150, 24h downloads, fresh grant checks and rolling overlap/failed-attempt monitoring; test boundary and revocation. Rows versus records in consolidated/repeated output is unresolved; proposed combined rule is not approved. |

#### Phase 5 — Privileged platform administration

| ID / objective / priority | Dependencies | Lead / specific support | Deliverable, acceptance / proof and blockers |
|---|---|---|---|
| **002.9C-P** — guarded platform recovery lifecycle; Critical: cross-school privilege | RW-IAM-ADMIN, authorised hold and internal-audit design; independent security review before activation | Backend & API; Security & Tenant Isolation reviews MFA/authorisation; Database & Migrations verifies holds/races | Separate direct platform path with application-managed email OTP, explicit confirmation, 48h recovery, hold checks and restricted tamper-evident audit; no per-action school approval, impersonation, audit erasure or BHA grant bypass. Test unknown hold fail-closed, concurrent holds and denied-action log. MFA recovery/freshness, emergency hold operations, audit readers/retention remain owner/security decisions. |
| **RW-PLATFORM-RW** — direct read/edit; Critical: cross-school access | Privileged auth and internal audit policy; separate approved slices | Backend & API; Security & Tenant Isolation reviews; Database & Migrations verifies | Scoped MFA-protected read/edit with explicit target, audited outcomes and no ordinary-school projection. Live use requires contractual/legal/privacy acceptance and Gate 3. |

#### Phase 6 — Operational reliability and production readiness

| ID / objective / priority | Dependencies | Lead / specific support | Deliverable, acceptance / proof and blockers |
|---|---|---|---|
| **RW-OPS-RECOVERY** — backups, upgrades and incident response; Critical: data loss | Supported hosting and tested migration/recovery design | CI & Release Verification; Database & Migrations rehearses restore | Encrypted daily off-system backups retained 30 days, incident contacts, monitored failures, deployment/rollback and incompatible-version fencing; demonstrate restore integrity and measure four-hour target and approximately 24-hour potential daily-backup exposure. Neither target is a tested guarantee. |
| **RW-OPS-LIVE** — production security and governance; Critical: real-data gate | Gates 1–3 as applicable; contracts, privacy and operational ownership | CI & Release Verification; Security & Tenant Isolation independent assessment; Roadmap & Decisions tracks approvals | Isolated production, secrets/DB/HTTPS controls, monitoring, performance/load and accessibility evidence, independent security review, incident/retention/erasure processes, under-18 safeguards, hosting/subprocessor and DPA reviews. Missing evidence or institutional/legal approval blocks real data. |

#### Phase 7 — Institution evaluation and adoption

| ID / objective / priority | Dependencies | Lead / specific support | Deliverable, acceptance / proof and blockers |
|---|---|---|---|
| **RW-DISCOVERY** — validate prospective school needs; High: adoption | Owner authorises outreach; use synthetic examples | Roadmap & Decisions; Frontend & UX usability input | Document consented feedback on workflows, mandatory fields, import/export formats, procurement, pilot choice, support and migration; no inferred institutional commitment. Never collect real student data for discovery. |
| **RW-PILOT** — evaluation and commercial readiness; High | RW-DISCOVERY; applicable technical gates and separate school approval | Roadmap & Decisions; CI & Release Verification provides release evidence | Record usability evaluation, pricing/support hypothesis, migration plan, institutional deployment approval and contracts. School, BHA, privacy/legal and vendor decisions block relevant live uses. |

#### Phase 8 — Future courses, enrolments and analytics

Approved as **future product scope only**; not authorised for implementation or scheduled. No attendance or qualification-management module is implied. Consult the [decision register](School%20Admin%20Project%20Decisions.md#pending-owner-decisions--three-planning-ambiguities) before deciding whether work can proceed; the same-school identity, 150-counting-unit and identical-date exception proposals are unapproved.

| ID / objective / priority | Dependencies | Lead / specific support | Deliverable, acceptance / proof and blockers |
|---|---|---|---|
| **AN-01** — courses/intakes; Medium, deferred | Future implementation authorisation; owner-resolved same-date exception where needed | Backend & API; Frontend & UX staff UI; Database & Migrations schema; Security & Tenant Isolation isolation | Institution-owned definitions and intakes, academic-year/date history, audited corrections/cancellation/merge and school-unique reserved codes; synthetic tests in [AN-01](docs/future-an-01-course-intakes.md). |
| **AN-02** — enrolments/course progress; Medium, deferred | AN-01; distinct school student records | Backend & API; Frontend & UX table/bulk controls; Database & Migrations concurrency | Separate attempts and actual starts, statuses, transfers/cancellation/resumption and audited corrections without changing student identity status; verify [AN-02](docs/future-an-02-enrolment-progress.md) and later rounds. |
| **AN-03 (proposed label)** — graduate employment; Medium, deferred | AN-02; identity/counting and employment policy decisions | Backend & API; Security & Tenant Isolation privacy review | Staff-reviewed conflicting reports with actual/status/receipt dates and preserved history. Validate unknown industries, stale data, multiple jobs and same-school person counting before metrics. |
| **AN-04 (proposed label)** — graduate surveys; Medium, deferred | AN-03 and contact/privacy policies | Backend & API; Frontend & UX staff workflow; Security & Tenant Isolation reviews | Staff-managed graduation/6/12-month information collection, versioned questions, reminders and late answers; test opt-out, missing contact and no automatic unsanctioned messaging. Retention and notices require approval. |
| **AN-05** — calculations/reporting; Medium, deferred | AN-02/03 and authorised source/identity/privacy rules; AN-04 as information source when available | Backend & API; Frontend & UX dashboard; Security & Tenant Isolation small-group/export review | Compute latest-known Industry Retention, Course Completion and Withdrawal with counts, unknown/pending and preserved report versions; no separate Graduate Retention or initial trend charts. Test attempts, transfers, resumptions, stale employment and authorised small-group controls. Reporting periods, identity, multiple jobs and downloads remain open. |

**Decision and dependency ownership:** Technical implementation proceeds only after its explicit task authorisation. Owner decisions include the three pending interpretations, privileged MFA recovery/freshness, survey/metric rules and read-only downloads; the admin MFA method itself is confirmed as email OTP. External school/BHA/legal/privacy/security decisions include actual fields/IdPs, email OTP assurance acceptance, lawful purpose and disclosure, under-18 notices, retention/holds, proof sources, contractual platform access and pilot arrangements; synthetic testing may continue where separately authorised but cannot satisfy live gates. Deferred scope and out-of-scope items are not scheduled by this index.

## 29. Decision traceability and risk controls

For new or changed requirements, the decision register supplies source and precedence, §4 supplies priority by milestone, §24.3 and §28 identify lead and dependency, and §27 supplies pass/fail evidence. The following records the practical priority and next verification. **Release blocker** refers to the listed applicable milestone, not automatic authorisation to code.

| Source / requirement | Priority and present state | Next proof and unresolved boundary |
|---|---|---|
| AD-01 / STU-10 | Writer-only history gate implemented in 9A.1; see [§24.3](#243-task-002-completion-roadmap). | Maintain both writer roles, reader denial and scoped disclosure at later gates. |
| AD-02 / NFR-03 | 2.10-P mandatory 25/50 pagination verified | Owner confirmed no external student-list consumers at cutover; see §24.3. |
| AD-03/04 / ID-01/02 | Evaluation/production critical; no active matching engine | Gate 2 independent evidence, abstention, purpose isolation, revocation, approved sources, legal and operations. |
| AD-05 / STU-02/03 | 2.10-C contact precondition and profile/contact independence implemented | PostgreSQL and scoped UX evidence in §24.3. |
| AD-06/07 / STU-05/06 | Archive restoration and school deletion recovery implemented and accepted for the synthetic prototype; platform deletion remains open. | See [§24.3](#243-task-002-completion-roadmap) for evidence; live erasure and hold policy remain gated. |
| AD-08 / OPS-02 | Release and production critical; synthetic 2.10-M rehearsal passed | Gate 3 deployment drain, backup, integrity and recovery measurements remain unverified. |
| AD-09 / BHA-03/04 | Evaluation/production; no export monitor | Gate 2 threshold boundaries, 24h per principal, overlap and alerts. Detection policy pending. |
| AD-10 / STU-10 | Protected history and student no-op handling implemented in 9A.2/3; see [§24.3](#243-task-002-completion-roadmap). | Preserve value access, rollback and tamper controls; contact no-op is implemented at 2.10-C. Live retention/holds unapproved. |

| Risk / likelihood or uncertainty | Severity and impact | Existing control → missing control and owner/task | Evidence and release blocker |
|---|---|---|---|
| Cross-school leaks; credible across new paths | Critical, private data exposed | Selected-school checks → scoped lifecycle, hidden-record and BHA negative tests; Security & Tenant Isolation, 2.10/Gate 2 | Existing isolation tests; any leak blocks release. |
| Wrong auto-link; likelihood unmeasured | Critical, wrong-person disclosure | No matcher → approved proof, abstention, correction; Backend & API, Gate 2 | Synthetic false-match corpus and independent review; weak-proof link blocks activation. |
| Inadequate evidence sources; unknown | High, unsafe automation | Live matching gated → approved authoritative/legal sources; Roadmap & Decisions, Gate 2 | Governance approval and provenance tests; missing approval blocks live. |
| Broad platform privileges; planned | Critical, cross-school PII | No general pathway delivered → separate MFA/audit/contracts; Security & Tenant Isolation, Gate 3 | Privileged access tests and approval; unaudited access blocks live. |
| History leakage; earlier metadata gap addressed | High, actor and edit details disclosed | Writer-only history gate in 9A.1 → retain indirect controls; Backend & API and Security & Tenant Isolation, 2.10 | See [§24.3](#243-task-002-completion-roadmap); access failure blocks release. |
| Audit tampering/retention; controls partial | High, unreliable or over-retained evidence | Protected history and database guards in 9A.3 → live custody, retention and hold controls; Security & Tenant Isolation, Gate 3 | See [§24.3](#243-task-002-completion-roadmap) for tests and limitations; missing required integrity blocks release. |
| Unbounded list; scale remains unmeasured | High at scale, resource exhaustion | Mandatory compact pagination implemented at 2.10-P; representative load verification remains future work | Scoped paging, consumer cutover and large synthetic dataset correctness verified; production capacity unverified. |
| Concurrent overwrite; contact precondition implemented | High, lost edits | Profile and independent contact version checks implemented in 2.10-C | PostgreSQL races verified at 2.10-C; same-information overwrite blocks release. |
| Number collision/reuse; low evidence of failure at baseline | High, identity ambiguity | Per-school constraint/counter → populated rehearsal on each affected migration; Database & Migrations, 2.10 | Concurrent creation verified at 2.6; duplicate or reissue blocks release. |
| Invalid archive/delete transitions; synthetic school recovery accepted | High, hidden or lost record | School recovery at `601d14d` → live holds and release checks; Backend & API | See [§24.3](#243-task-002-completion-roadmap) for tested and unverified cases. Bad transitions block release. |
| Old binaries expose removed data; known incompatibility | Critical, suppressed records visible | Documented retirement → enforce writer fence/version matrix; CI & Release Verification, 2.10/Gate 3 | 2.8 upgrade reviewed; old reader/writer still serving blocks enablement. |
| Unauthorised BHA disclosure; live agreements absent | Critical, confidential student data | No live sharing → purpose grants and revocation; Security & Tenant Isolation, Gate 2 | Negative field/operation tests and approval required; any leak blocks live. |
| Export abuse; unmeasured | High, excess collection | Per-export rule planned → cumulative detection, rate limits, grant checks; Backend & API, Gate 2 | 149/150 and repeated retrieval tests required; bypass blocks BHA release. |
| Update/failure data loss; recovery unmeasured | High, lost committed work | Backups/maintenance design → tested restore and rollback; CI & Release Verification, Gate 3 | Restore integrity and measured RTO/RPO required before live. |
| Retention/minor safeguards; externally unknown | Critical, unlawful processing | Synthetic only → signed retention/hold, DPIA, notices; Roadmap & Decisions, Gates 2/3 | Missing privacy evidence blocks real data. |
| Stakeholder requirements uncertain | High, unusable workflow | Design baseline → validate school/BHA formats, policies and proofs; Roadmap & Decisions, Gates 1/2 | Document agreed assumptions or keep scope synthetic. |
| Adoption delay; no prospective commitment verified | High commercial | Synthetic demo → interviews and a paid-pilot/support hypothesis; Roadmap & Decisions, evaluation | No institution endorsement or pilot claim without evidence. |
| Solo operational capacity; unmeasured | High, missed recovery or incidents | Small releases → staffing/support plan and drills; CI & Release Verification, Gate 3 | Support ownership and measured drills required before commitments. |
| Internal operator logs conflict with disclosure duties; acceptance unknown | Critical for live, contractual or oversight failure | Restricted design → independent auditor, controlled compulsory disclosure and transparency review; Roadmap & Decisions, Gate 3 | School/legal acceptance and separate projection tests required before live. |
| Reactivation or exact-state recovery fails | High, wrong lifecycle and visibility | Reasoned reactivation implemented in 9A.2 → preserved deletion snapshot in 9C; Backend & API and Gate 1 | See [§24.3](#243-task-002-completion-roadmap) for reactivation evidence; archived → deleted → restored archived, expiry/hold and race tests remain required. |
| Correction link impersonation/replay or undeliverable email; design unbuilt | High, illicit access or missing application | Synthetic prototype boundary → scoped revocable token, safe reissue, delivery failure handling and age-aware policy; Backend & API, intake/Gate 1 | E2E replay/expiry/approval cutoff and failed delivery checks required. |
| Import corruption or incomplete historical records; formats unknown | High, misleading records | Planned preview/atomic row processing → institution validation and idempotency; Backend & API, IMP-01/evaluation | Test known/unknown formats, duplicates and partial failure against authorised samples before import rollout. |

### Round-by-round traceability

All rows are confirmed product direction. The delivery and test columns identify planned verification, not completion evidence. Consult §24.3 for built and independently checked checkpoints and §23 for blockers.

| Decision | Requirements / delivery | Verification target |
|---|---|---|
| R1-01 | STU-10 / 9A.1 | Gate 1 writer access, reader and indirect denial. |
| R1-02 | NFR-03 / 2.10-P | 2.10 consumer migration, non-leaking 25/50 totals. |
| R1-03 | ID-01 / matching | Gate 2 approved proof, abstention, reversible links. |
| R1-04 | ID-02 / matching + sharing | Gate 2 independent-purpose authorisation and revocation. |
| R1-05 | STU-02/03 / 2.10-C | 2.10 PostgreSQL profile/contact independence. |
| R1-06 | STU-05 / 9B | Gate 1 restore chosen status, same ID. |
| R1-07 | STU-06 / 9C | Gate 1 reversible deletion, scope and expiry. |
| R1-08 | OPS-02 / 2.10-M | Gate 3 fenced writes, retired versions and recovery. |
| R1-09 | BHA-03/04 / export monitoring | Gate 2 alerts without cumulative approval. |
| R1-10 | STU-10 / 9A.2/3 | Gate 1 protected values and silent no-op. |
| R2-01 | ID-01 / evidence policy | Gate 2 verified proof without a universal ID; no inference on weak details. |
| R2-02 | ID-01 / BHA review | Gate 2 automatic disagreement preserves human decision and flags conflict. |
| R2-03 | ORG-03 / privileged operations | Gate 3 MFA-separated direct read/edit/delete, no scope bypass. |
| R2-04 | STU-05 / 9A.2 | Gate 1 both reactivation routes require reason, version and audit. |
| R2-05 | STU-06 / 9C | Gate 1 archived-then-deleted restore preserves exact state and relationships. |
| R2-06 | REG-01 / correction slice | Gate 1 token replay/expired/finalised submissions denied. |
| R2-07 | STU-10 / 2.10-C | 2.10 contact no-op has no version/event side effect. |
| R2-08 | BHA-04 / export monitoring | Gate 2 distinct/total/repeated/failed events per rolling principal window. |
| R2-09 | ORG-03, AUD-01 / operator logs | Gate 3 internal-only operator events and lawful disclosure review. |
| R2-10 | STU-09 / post-2.10 switcher | Gate 1 equivalent authorised rows and navigation in both views. |
| R3-01 | ID-01/02 / evidence policy | Gate 2 weak matches remain suggestions; approvals gate live verified links. |
| R3-02 | ID-01 / oversight dashboard | Gate 2 anomalous link queue, history, versioned correction/unlink. |
| R3-03 | ORG-03, STU-06 / 9C-P privileged workstream | Gate 3 MFA, confirmation, holds, audit and original-state recovery; outside prototype-only 2.10 acceptance. |
| R3-04 | AUD-01 / privileged audit segregation | Gate 3 no ordinary school projection; authorised compliance path. |
| R3-05 | REG-01, NOT-01 / public intake + correction | Gate 1 required email/verification, no account, staff path unchanged. |
| R3-06 | STU-02/03 / 2.10-C | 2.10 stale profile rejects even disjoint profile fields; unrelated contact edit succeeds. |
