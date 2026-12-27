# Outstanding backend findings

## 1. Purpose and audit baseline

This register records unresolved engineering and governance work; it does not authorise development or replace the [master plan §24.3](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap), the single live roadmap. Verified 15 December 2026 against local and GitHub `main` commit [`ac1619b`](https://github.com/bamswag/School-Admin/commit/ac1619bcea031ce289a7fac4dbb686976aa29dfc); GitHub main was checked through the connected GitHub service. The prior audit itself was not supplied as a complete artefact: IDs 3, 5–25 follow the owner's finding descriptions; 26 is a new label for a documented limitation, not an original audit ID. Evidence is inspection and recorded revision-specific verification, not a fresh execution of all suites.

Task 002 passed its **synthetic prototype** gate at `2783473`; it is not proof of production readiness. SRA is a prospective evaluation context, not an agreed pilot or customer. Evaluation MVP requirements and actual SRA priorities need validation. The owner reports a synthetic SRA demonstration to Hannah planned for 5 January 2027; that date is not independently verified and does not make all evaluation features prerequisites. No real student data, live sharing or deployment is authorised. Task 003 remains on hold.

## 2. Executive summary

Findings 1, 2 and 4 are closed for synthetic Task 002 only: school-facing person-ID minimisation, mixed-version rehearsal and final verification. The remaining register includes partially verified migration, audit, backup and security controls; planned school workflows; governance prerequisites; and deferred wider-platform features. Synthetic security and recovery evidence does not establish operational fencing, live key custody, legal holds or Gate 3. The master plan and [decision register](../School%20Admin%20Project%20Decisions.md) control scope, approvals and sequencing.

## 3. Master findings register

Statuses are relative to the complete finding, not proof of deployment readiness. Severity is a planning assessment for the affected stage, not an incident rating. Demo = documentation or synthetic demonstration only; SRA MVP = prospective evaluation, not an agreed deadline; pre-pilot/production require applicable approvals.

| ID | Title | Classification | Status | Severity | Affected area | Required action | Milestone | Dependencies | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| 3 | Migration and deployment compatibility | Risk | Partially resolved | High | Migrations / release | Enforce actual old-version retirement and rehearse recovery | Pre-pilot | Deployment design; 2.10-M | [2.10-M](backend-api-verification.md#00210-m-mixed-version-rehearsal--12-december-2026) |
| 5 | Documentation consistency | Limitation | Partially resolved | Low | Roadmap / reference docs | Reconcile stale status with §24.3 | Demo | Roadmap owner; evidence revisions | [§24.3](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap) |
| 6 | Production authentication | Missing feature | Outstanding | High | accounts / sessions | Deliver invite-bound school identity and protected privileged login | Pre-pilot | IAM-INV, IAM-SSO; school IdP; MFA policy | [session API](backend-api-verification.md#demo-session-api) |
| 7 | Shared login rate limiting | Risk | Outstanding | High | accounts/views.py / cache | Replace process-local limiter for multi-worker use | Pre-pilot | Shared atomic store; abuse and outage policy | [login code](../backend/apps/accounts/views.py) |
| 8 | Audit encryption key management | Risk | Partially resolved | High | students/audit.py / settings | Establish key custody, rotation and recovery | Pre-pilot | Secret management, retention, incident policy | [audit code](../backend/apps/students/audit.py) |
| 9 | Backup and recovery | Risk | Partially resolved | High | PostgreSQL / operations | Prove off-site recovery and key custody | Production | Hosting, backup ownership, retention and incident process | [rehearsal](backend-api-verification.md#00210-m-mixed-version-rehearsal--12-december-2026) |
| 10 | Legal holds, retention and erasure | Missing feature | Outstanding | Critical | students lifecycle / governance | Implement approved holds, retention and lawful final erasure | Production | Hold authority, legal basis, retention and backups | [deletion split](../School%20Admin%20Project%20Decisions.md#owner-decision--split-school-and-privileged-deletion) |
| 11 | Privileged platform administration | Deferred requirement | Deferred | High | 002.9C-P / privileged access | Build separately protected platform lifecycle | Later | MFA, hold authority, internal audit, Gate 3 | [§24.3](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap) |
| 12 | Production security assurance | Risk | Partially resolved | Critical | Infrastructure / application | Complete deployment-specific independent assurance | Production | Hosting, operational configuration, contracts and Gate 3 | [final verification](backend-api-verification.md#00210-final-verification--14-december-2026) |
| 13 | End-to-end and deployment verification | Risk | Partially resolved | Medium | CI / browsers / operations | Close deployment-specific and recorded coverage gaps | Pre-pilot | Release environment, owner acceptance | [final verification](backend-api-verification.md#00210-final-verification--14-december-2026) |
| 14 | Configurable student fields | Missing feature | Partially resolved | High | Student schema / validation | Complete approved school field rules, integration and verification | SRA MVP | Configuration versions, audit, concurrency, PostgreSQL and school/privacy decisions | [foundation evidence](backend-api-verification.md#feature-35-custom-fields-foundation) |
| 15 | Field and record visibility | Missing feature | Outstanding | High | Student projections / queries | Enforce approved per-record and per-field restrictions | SRA MVP | School policy; search/count/export contracts | [scoped views](../backend/apps/students/views.py) |
| 16 | CSV and Excel imports | Missing feature | Outstanding | High | Import service / jobs | Build reviewed, validated and repeat-safe imports | SRA MVP | Fields, duplicate review, school formats and cutoff | [future work](../School%20Admin%20Project%20Master%20Plan.md#28-dependency-driven-future-workstreams) |
| 17 | CSV and Excel exports | Missing feature | Outstanding | High | School export / jobs | Deliver permission-scoped and audited exports | SRA MVP | Visibility rules, approved fields, job/download policy | [future work](../School%20Admin%20Project%20Master%20Plan.md#28-dependency-driven-future-workstreams) |
| 18 | Duplicate detection and review | Missing feature | Outstanding | High | Identity / school review | Flag possible duplicates for staff review without automatic merging | SRA MVP | Registration/create; same-school association decision | [identity model](../backend/apps/identity/models.py) |
| 19 | Public registration and approval | Missing feature | Outstanding | High | Public intake / registration | Build secure pending submissions and staff approval | SRA MVP | School-specific forms, token/email, duplicate review | [routes](../backend/apps/students/urls.py) |
| 20 | Institution staff administration | Missing feature | Outstanding | High | Membership / invitations | Deliver staff invitations, roles and offboarding | SRA MVP | Authentication and institution policy | [memberships](../backend/apps/accounts/models.py) |
| 21 | Dashboard reporting APIs | Limitation | Partially resolved | Medium | School aggregates | Verify approved counts and address separately scoped reporting needs | SRA MVP | Independent verification, visibility and permissions | [dashboard evidence](backend-api-verification.md#feature-33-administrative-dashboard) |
| 22 | Courses and enrolment dependencies | Deferred requirement | Deferred | Medium | AN-01 / AN-02 | Design future course/intake and enrolment data for reporting | Later | Owner authorisation, AN-01 then AN-02, unresolved cohort decision | [AN-01](future-an-01-course-intakes.md), [AN-02](future-an-02-enrolment-progress.md) |
| 23 | Graduate employment and analytics dependencies | Deferred requirement | Deferred | Medium | AN-03/04 proposed / AN-05 | Establish reviewed employment information and reporting rules | Later | AN-02, counting, employment accuracy and privacy | [analytics proposal](proposed-student-retention-analytics.md) |
| 24 | Three unresolved data-model decisions | Deferred requirement | Deferred | Medium | Identity / exports / intakes | Resolve existing owner questions before dependent implementation | Later | Owner decisions and relevant stakeholders | [pending decisions](../School%20Admin%20Project%20Decisions.md#pending-owner-decisions--three-planning-ambiguities) |
| 25 | Performance and scalability | Risk | Outstanding | Medium | Database / API / infrastructure | Profile representative workloads and demonstrate capacity | Pre-pilot | Realistic approved synthetic volumes and performance targets | [pagination evidence](backend-api-verification.md#student-listing-pagination-0025) |
| 26 | Combined full-name search | Limitation | Partially resolved | Low | students/views.py search | Complete Feature 3.4 verification and acceptance | SRA MVP | Scoped search checks, browser and PostgreSQL evidence | [search evidence](backend-api-verification.md#feature-34-advanced-student-search) |

## 4. Detailed findings

Each entry records the current state, impact and action; its milestone is a recommendation within the existing roadmap, not permission to implement. General cross-cutting verification: use synthetic data, preserve tenant isolation and record the tested revision; run independent security checks where boundaries change.

### Finding 3 — Migration and deployment compatibility

- **Current state / evidence:** Synthetic 0003–0007 upgrade, separate credentials and recovery passed; no evidence for actual ingress, credentials or live recovery. [2.10-M](backend-api-verification.md#00210-m-mixed-version-rehearsal--12-december-2026).
- **Missing and consequence:** An old instance can read removed data or bypass counters and lifecycle checks.
- **Recommended action:** Define deployment inventory, drain, credential/session fencing and compatible roll-forward; verify against deployed topology.
- **Dependencies / milestone:** Deployment design; 2.10-M; Pre-pilot.
- **Verification and acceptance:** Testing coordinates independent database and security reviewers to challenge old reads/writes, reconnect and recovered tenant boundaries; exercise failure cleanup. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Testing coordinates independent release verification; deployment owner and institution/security approval before live.

### Finding 5 — Documentation consistency

- **Current state / evidence:** The 15 December reconciliation updated the then-current references. Feature 3.1 was published at `c8139bd`; its [workspace contract](backend-api-verification.md#feature-31-student-records-workspace--22-december-2026) records independent candidate evidence. Feature 3.2 was reported published at `d9fa129`; its [technical record](backend-api-verification.md#feature-32-student-profile-and-record-management) distinguishes matching reviewed blobs from outstanding checks. Roadmap Organisation has an uncommitted central-register update for 3.2; other stale master-plan wording still needs its reconciliation. Historical evidence remains revision-labelled. [§24.3](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap).
- **Missing and consequence:** Agents may repeat completed work or rely on obsolete contracts.
- **Recommended action:** Maintain live status through Roadmap Organisation while preserving dated history; review future drift against current evidence.
- **Dependencies / milestone:** Roadmap owner; evidence revisions; Demo.
- **Verification and acceptance:** Cross-check exact revisions, all current sections and local links against §24.3 and final verification. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Roadmap owner; no product decision implied.

### Finding 6 — Production authentication

- **Current state / evidence:** Demo password sessions and active memberships exist; staff invitation and institution SSO are future. [session API](backend-api-verification.md#demo-session-api).
- **Missing and consequence:** Prototype credentials are unsuitable as a live identity lifecycle.
- **Recommended action:** Implement approved invitation/offboarding and institution SSO; separate privileged MFA path under confirmed email-code decision.
- **Dependencies / milestone:** IAM-INV, IAM-SSO; school IdP; MFA policy; Pre-pilot.
- **Verification and acceptance:** Test issuer/audience, invitations, revoked membership, session invalidation, expiry, MFA replay and recovery. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner, school IT and security; institution acceptance for live.

### Finding 7 — Shared login rate limiting

- **Current state / evidence:** LOGIN_FAILURE_LIMIT=5 and WINDOW=300 use Django cache; source explicitly identifies process-local shortcut. [login code](../backend/apps/accounts/views.py).
- **Missing and consequence:** Parallel workers can apply inconsistent limits.
- **Recommended action:** Design shared atomic throttling with approved email/IP and outage behaviour.
- **Dependencies / milestone:** Shared atomic store; abuse and outage policy; Pre-pilot.
- **Verification and acceptance:** Test parallel workers, expiry, proxy/IP trust, outages and generic errors. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Security review and operational ownership.

### Finding 8 — Audit encryption key management

- **Current state / evidence:** Protected history uses environment-provided STUDENT_AUDIT_KEYRING; synthetic key setup is documented. [audit code](../backend/apps/students/audit.py).
- **Missing and consequence:** Lost or exposed keys can make history unavailable or disclose protected values.
- **Recommended action:** Define controlled storage, least privilege, rotation retaining historical keys and recovery.
- **Dependencies / milestone:** Secret management, retention, incident policy; Pre-pilot.
- **Verification and acceptance:** Test old/new key reads, missing keys, access revocation and restore without logging secrets. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Security/privacy and operational key owner.

### Finding 9 — Backup and recovery

- **Current state / evidence:** 2.10-M exercised a local synthetic encrypted dump and restore; it does not prove production backup design or off-host storage. [rehearsal](backend-api-verification.md#00210-m-mixed-version-rehearsal--12-december-2026).
- **Missing and consequence:** Data loss or unrecoverable protected history.
- **Recommended action:** Deliver approved encrypted off-system backup and restore process; retain audit keys and measure recovery.
- **Dependencies / milestone:** Hosting, backup ownership, retention and incident process; Production.
- **Verification and acceptance:** Perform isolated restore including deleted records, triggers and history; measure RTO/RPO and integrity. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Institution/privacy, operations and security; four-hour goal is not a guarantee.

### Finding 10 — Legal holds, retention and erasure

- **Current state / evidence:** Recoverable deletion exists; physical erasure and legal-hold enforcement are not established. [deletion split](../School%20Admin%20Project%20Decisions.md#owner-decision--split-school-and-privileged-deletion).
- **Missing and consequence:** Premature deletion or over-retention can violate obligations.
- **Recommended action:** Define and enforce approved school holds and retention, including unknown hold fail-closed for privileged deletion.
- **Dependencies / milestone:** Hold authority, legal basis, retention and backups; Production.
- **Verification and acceptance:** Test concurrent holds, outage, restoration rules, erasure/backup and audit preservation. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner, schools, legal/privacy and independent security.

### Finding 11 — Privileged platform administration

- **Current state / evidence:** 002.9C-P is excluded from synthetic 2.10; direct cross-school authority is confirmed but unavailable. [§24.3](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap).
- **Missing and consequence:** Unsafe activation could expose or delete cross-school data.
- **Recommended action:** Design separate authorised route, application-managed email OTP, confirmation, 48-hour recovery and restricted audit.
- **Dependencies / milestone:** MFA, hold authority, internal audit, Gate 3; Later.
- **Verification and acceptance:** Independently verify MFA/recovery, holds, revocation, denied events and school-history separation. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner, security, institutions, legal/privacy; live Gate 3.

### Finding 12 — Production security assurance

- **Current state / evidence:** Independent synthetic isolation/security reviews passed; production configuration and infrastructure not verified. [final verification](backend-api-verification.md#00210-final-verification--14-december-2026).
- **Missing and consequence:** A synthetic pass does not establish real-data protection.
- **Recommended action:** Assess deployed secrets, network, cookies/TLS, database roles, logs and incident response.
- **Dependencies / milestone:** Hosting, operational configuration, contracts and Gate 3; Production.
- **Verification and acceptance:** Independent security review and deployment-specific tests; resolve tenant/field/privilege leaks. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Security, institutions and legal/privacy before real data.

### Finding 13 — End-to-end and deployment verification

- **Current state / evidence:** 2.10 passed at 2783473 with Chrome and Safari; Safari revocation observation, full keyboard-only Safari, actual 60-minute idle and broader responsive forms remain unverified. [final verification](backend-api-verification.md#00210-final-verification--14-december-2026).
- **Missing and consequence:** Untested environments and operations may behave differently.
- **Recommended action:** Run only applicable missing scenarios on intended release configuration; record exact revision and browser.
- **Dependencies / milestone:** Release environment, owner acceptance; Pre-pilot.
- **Verification and acceptance:** Verify actual idle expiry, session/revocation and recovery, supported browser coverage and deployment checks. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Testing coordinates independent security and release checks; do not repeat matching accepted checks without reason.

### Finding 14 — Configurable student fields

- **Current state / evidence:** The partial foundation reported published at `a16a996` adds configuration and answer models, a typed validation helper and a school-scoped read-only configuration endpoint. [Foundation evidence](backend-api-verification.md#feature-35-custom-fields-foundation).
- **Missing and consequence:** Settings writes, student create/edit/profile integration, enforced requiredness for new versus older records, protected audit, configuration concurrency and independent PostgreSQL verification remain incomplete. The foundation alone cannot deliver the approved workflow.
- **Recommended action:** Complete and independently verify the authorised custom-fields delivery; newly required fields must not block unrelated edits of older records. Keep visibility controls separately authorised.
- **Dependencies / milestone:** Configuration versions, audit, concurrency, PostgreSQL, school validation and privacy decisions; SRA MVP.
- **Verification and acceptance:** Test config versions, older records, constraints, safe changes and tenant isolation. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner and school define fields; legal/privacy review for live.

### Finding 15 — Field and record visibility

- **Current state / evidence:** Membership and school scoping exist; configurable per-field/per-record hiding is planned. [scoped views](../backend/apps/students/views.py).
- **Missing and consequence:** Counts or search can reveal information hidden in detail.
- **Recommended action:** Enforce approved policy before filtering, pagination, counts, detail and exports.
- **Dependencies / milestone:** School policy; search/count/export contracts; SRA MVP.
- **Verification and acceptance:** Test inference, nested projections, roles, revoked access and school boundaries. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** School and security; privacy approval before live.

### Finding 16 — CSV and Excel imports

- **Current state / evidence:** No import module is present in backend/apps; master plan specifies CSV/XLSX preview and per-row processing. [future work](../School%20Admin%20Project%20Master%20Plan.md#28-dependency-driven-future-workstreams).
- **Missing and consequence:** Unsafe bulk input can duplicate or corrupt records.
- **Recommended action:** Provide mapping, preview, row errors and partial valid-row success with idempotency.
- **Dependencies / milestone:** Fields, duplicate review, school formats and cutoff; SRA MVP.
- **Verification and acceptance:** Test replay, malformed files, tenant denial, row atomicity and spreadsheet safety. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner and school validate formats and cutoff.

### Finding 17 — CSV and Excel exports

- **Current state / evidence:** No school-export module is present; read-only individual download is proposed, not approved. [future work](../School%20Admin%20Project%20Master%20Plan.md#28-dependency-driven-future-workstreams).
- **Missing and consequence:** Bulk output may disclose hidden data or execute spreadsheet formulas.
- **Recommended action:** Implement authorised columns and safe CSV/XLSX with audit and permission rechecks.
- **Dependencies / milestone:** Visibility rules, approved fields, job/download policy; SRA MVP.
- **Verification and acceptance:** Test formula injection, school/field restrictions, expiry and revocation. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner/security/privacy; do not silently approve read-only download.

### Finding 18 — Duplicate detection and review

- **Current state / evidence:** Person UUID is unverified; no duplicate review service appears in current backend modules. [identity model](../backend/apps/identity/models.py).
- **Missing and consequence:** Accidental duplicates or automatic merges can corrupt identity.
- **Recommended action:** Provide school-scoped warnings, audited human decisions and intentional-repeat handling.
- **Dependencies / milestone:** Registration/create; same-school association decision; SRA MVP.
- **Verification and acceptance:** Test ambiguous candidates, false positives, no automatic merge and cross-school non-disclosure. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner decides proposed same-school association; school validates workflow.

### Finding 19 — Public registration and approval

- **Current state / evidence:** Current routes cover session and student records; public registration workflow is planned. [routes](../backend/apps/students/urls.py).
- **Missing and consequence:** Unreviewed intake can create unsafe records or expose personal information.
- **Recommended action:** Deliver scoped pending submission, expiring correction link and idempotent staff approval; no student accounts.
- **Dependencies / milestone:** School-specific forms, token/email, duplicate review; SRA MVP.
- **Verification and acceptance:** Test token replay, expiry, concurrent approval, cross-school access and delivery failure. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner authorisation, school workflow and privacy/under-18 review.

### Finding 20 — Institution staff administration

- **Current state / evidence:** Membership model and active checks exist; invitation and administrative workflows are absent. [memberships](../backend/apps/accounts/models.py).
- **Missing and consequence:** Staff provisioning and timely revocation cannot be managed through the product.
- **Recommended action:** Implement authorised institution-admin invitation, role updates and revocation.
- **Dependencies / milestone:** Authentication and institution policy; SRA MVP.
- **Verification and acceptance:** Test token replay, wrong-school access, immediate revocation and session cleanup. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner, school IT and independent security.

### Finding 21 — Dashboard reporting APIs

- **Current state / evidence:** The owner approved selected-school total and active counts; Feature 3.3 was reported published at `ca78af6` using two existing scoped list requests. Independent candidate checks and a security review were reported; browser/API, PostgreSQL and acceptance gaps remain. [Dashboard evidence](backend-api-verification.md#feature-33-administrative-dashboard).
- **Missing and consequence:** The two count requests are separate snapshots and may disagree during concurrent updates; an unscoped or future visibility-insensitive aggregate could leak hidden records or mislead staff. Broader reporting needs have not been approved by a school.
- **Recommended action:** Complete the feature's outstanding checks; assess any future metrics and visibility requirements separately before implementation.
- **Dependencies / milestone:** Independent verification, school feedback and relevant visibility permissions; SRA MVP.
- **Verification and acceptance:** Test counts against tenant, role, archived/deleted and hidden-record policy. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner and SRA validate metrics; privacy/security review.

### Finding 22 — Courses and enrolment dependencies

- **Current state / evidence:** Future planning documents confirm separate course/intake structures, attempts and statuses; no implementation authorised. [AN-01](future-an-01-course-intakes.md), [AN-02](future-an-02-enrolment-progress.md).
- **Missing and consequence:** Missing source history can make later reporting inaccurate.
- **Recommended action:** Design separately when authorised, preserve confirmed cancellation/status rules and link to AN-05.
- **Dependencies / milestone:** Owner authorisation, AN-01 then AN-02, unresolved cohort decision; Later.
- **Verification and acceptance:** Test attempts, actual starts, transfer, cancellation, school isolation and history. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner resolves same-date cohort question; school validation.

### Finding 23 — Graduate employment and analytics dependencies

- **Current state / evidence:** Future scope uses latest known employment for Industry Retention, plus completion and withdrawal; no separate Graduate Retention or initial trend charts. Surveys are staff-managed. [analytics proposal](proposed-student-retention-analytics.md).
- **Missing and consequence:** Stale, conflicting or duplicate employment information can distort metrics.
- **Recommended action:** Design reviewed reports, corrections, survey collection and AN-05 calculations when authorised.
- **Dependencies / milestone:** AN-02, counting, employment accuracy and privacy; Later.
- **Verification and acceptance:** Test unknown/stale employment, multiple jobs, corrections, denominator, small groups and exports. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner, school and privacy resolve metrics, survey and data-retention questions.

### Finding 24 — Three unresolved data-model decisions

- **Current state / evidence:** Decision register identifies same-school identity/graduate counting, BHA 150 export counting units and genuinely distinct same-date cohorts as unapproved. [pending decisions](../School%20Admin%20Project%20Decisions.md#pending-owner-decisions--three-planning-ambiguities).
- **Missing and consequence:** An invented interpretation could alter counts, approvals or identifiers.
- **Recommended action:** Return each proposal and trade-off to the owner; record approved decisions before dependent design.
- **Dependencies / milestone:** Owner decisions and relevant stakeholders; Later.
- **Verification and acceptance:** After decision, test identity counts, threshold boundary and same-date exception. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner decision; BHA/school/privacy as applicable.

### Finding 25 — Performance and scalability

- **Current state / evidence:** Task 002 has bounded pagination and synthetic large-data correctness checks; production load capacity is unverified. [pagination evidence](backend-api-verification.md#student-listing-pagination-0025).
- **Missing and consequence:** Slow queries and insufficient capacity can affect reliability.
- **Recommended action:** Measure queries and profile before selecting indexes or infrastructure; avoid inventing targets.
- **Dependencies / milestone:** Realistic approved synthetic volumes and performance targets; Pre-pilot.
- **Verification and acceptance:** Benchmark representative synthetic sizes, concurrency, pagination and recovery; explain environment. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner and prospective institution agree workload; operations/security review.

### Finding 26 — Combined full-name search

- **Current state / evidence:** At the historical 002.10 checkpoint, Safari found that a first-plus-last query did not match. Feature 3.4, reported published at `d7a3ca8`, adds matching of all partial name words across the same student's name fields. Candidate checks and security review were reported; required browser and PostgreSQL checks remain open. [Search evidence](backend-api-verification.md#feature-34-advanced-student-search).
- **Missing and consequence:** The change has not completed its applicable verification gate; behaviour under the remaining browser, access and database scenarios remains unverified.
- **Recommended action:** Complete the approved Feature 3.4 verification and acceptance; preserve the historical 002.10 evidence.
- **Dependencies / milestone:** Scoped search checks, browser and PostgreSQL evidence; SRA MVP.
- **Verification and acceptance:** Test spacing, multiple names and tenant/visibility filtering without leaking hidden records. Acceptance requires the scoped behaviour and applicable independent reviews to pass; unavailable evidence remains unverified.
- **Approval / owner:** Owner decides scope; school validates desired search behaviour.

## 5. Prioritised remediation roadmap

1. **Immediate planning cleanup:** Finding 5 reconciles stale references; 24 collects owner decisions without approving proposals. Agree demonstration scope separately.
2. **Prospective SRA evaluation features:** 14/15 establish field and visibility contracts; 18 supports 19 and 16; 20 builds on 6; 17 follows visibility; 21 follows approved metrics. The prospective school must validate needs before these become commitments.
3. **Before real student data:** 3, 6–10, 12, 13 and 25 require applicable operational/security/privacy evidence and institutional approvals; 11 is required before privileged activation, not before every prototype demonstration.
4. **Wider institutions and BHA:** approved grants, identity review, export thresholds and separate privileged administration require stakeholder agreements and applicable gates.
5. **Future analytics and scale:** 22 → 23 and AN-05 depend on separately authorised development and unresolved 24; 25 is evidence-driven capacity work.

## 6. Feature-based development mapping

Proposed format: **Section → Feature → one delivery lead → independent verification → acceptance**. These are suggestions, not official Feature 3.x IDs or task authorisation.

| Product outcome | Finding(s) | Proposed lead | Specific verification and acceptance |
|---|---|---|---|
| Find students reliably | 26 | Feature Implementation | Testing coordinates UI and security checks; Security checks scoped results. Accept approved name cases without hidden-record leaks. |
| Configure school fields and visibility | 14–15 | Feature Implementation | Independent database review verifies versions; Security verifies all projections. Accept approved settings without breaking older records. |
| Review possible duplicates | 18, 24 | Feature Implementation | Testing checks staff decisions; Security checks school boundaries. Accept reviewed outcomes without automatic merges. |
| Import student data | 16 | Feature Implementation | Independent database review verifies atomic rows/idempotency; Frontend verifies preview. Accept valid rows and clear row errors safely. |
| Export school records | 17 | Feature Implementation | Independent security review verifies scope and injection safety; Frontend tests download. Accept only authorised fields and users. |
| Manage school staff | 6, 20 | Feature Implementation | Independent security review verifies invitations, revocation and sessions; Frontend tests management. Accept current membership enforcement. |

## 7. Completed findings and historical evidence

- **Finding 1 — central person-ID minimisation:** school-facing projection addressed in [`06cebd5`](https://github.com/bamswag/School-Admin/commit/06cebd5ff1ec35ec37cf922c326a1dd97d411570); internal Person FK preserved. Wider identity management remains separately gated.
- **Finding 2 — mixed-version prototype verification:** synthetic rehearsal scripts/evidence published at [`2783473`](https://github.com/bamswag/School-Admin/commit/27834731151400f64bd642e788275b9876533c13); operational deployment fencing remains finding 3.
- **Finding 4 — final Task 002 verification:** synthetic gate passed against `2783473`, documented at [`ac1619b`](https://github.com/bamswag/School-Admin/commit/ac1619bcea031ce289a7fac4dbb686976aa29dfc); see [final verification](backend-api-verification.md#00210-final-verification--14-december-2026). Production assurance is findings 9, 10, 12 and 13.

## 8. Outstanding decisions and blockers

- **Owner:** the three finding-24 questions; whether and when to authorise future features; metrics and survey rules; read-only individual downloads (still proposed); privileged MFA recovery/freshness, additional audit readers/retention and emergency-hold operations.
- **SRA and other schools:** actual entity/controller, workflow, field and visibility choices, IdP, import format/cutoff, exports, metrics and pilot arrangements; no adoption or pilot agreement is assumed.
- **BHA / institutions:** lawful purpose, approved field/search/export grants, counting and identity arrangements; BHA is an oversight consumer, not a fifth school.
- **Legal/privacy:** under-18 notices, lawful basis, contracts, retention, holds, erasure and disclosure. School-authorised holds cannot be independently released by the platform; live processing needs applicable approvals.
- **Independent technical/security evidence:** deployed fencing, shared limiter, key custody, backup/restore, live configuration and relevant browser/session checks; synthetic results do not satisfy live gates.
