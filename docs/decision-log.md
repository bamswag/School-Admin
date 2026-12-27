# Decision log

The [master plan](../School%20Admin%20Project%20Master%20Plan.md) is the authoritative design baseline. The [decision register](../School%20Admin%20Project%20Decisions.md) preserves the owner’s approved decisions and their history.

## Screen-reader-specific work (7 December 2026)

- The owner removed screen-reader-specific work and testing from current and future task and release requirements. Other accessibility checks remain in scope. Earlier unperformed checks remain historical evidence; this decision does not establish conformance. See the [owner decision](../School%20Admin%20Project%20Decisions.md#owner-decision--screen-reader-specific-work-7-december-2026) and [current roadmap](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap).

## Feature 3.5 student fields — owner planning and design decision

- The owner approved the custom-field deletion confirmation. This approves that dialog only; full Feature 3.5 acceptance, publication and deployment remain separate.
- The owner requested a Delete button for unwanted custom fields and clarified that deleting a field should permanently remove its current answers from the active student records. Both institution administrators and administrative staff may delete. Protected audit history and backups are retained. This synthetic-prototype decision does not authorise live-data deletion or resolve retention and legal holds; Testing must independently review the implementation.
- The owner approved the redesigned dropdown-options interaction for Feature 3.5. This is visual/interaction approval of that part only; full feature acceptance, independent verification, publication and deployment remain separate.
- The owner subsequently directed removal of all three custom-field summary cards from the Student Fields settings page. This supersedes their earlier inclusion; historical count definitions remain recorded. Field settings and permissions are unchanged.
- The owner subsequently authorised implementation of the custom-fields delivery only; Feature Implementation started over `d7a3ca8` and Testing was briefed. A later Git handoff reports an incomplete foundation published at `a16a996`; this is not feature acceptance. Visibility controls and deployment require separate authorisation. See the [brief](features/3.5-custom-fields-visibility.md).
- The owner confirmed custom-field summary-count definitions, first-delivery standard-field requiredness controls with the three core fields locked required, school-unique names ignoring case/extra spaces, whole/decimal/negative numbers, and placement of active custom values on forms and profiles. The owner approved 1–100 normalized name characters and signed numeric values up to 14 digits before and four after the decimal point; reject out-of-range or over-precision values without silent rounding. These decisions preceded the later implementation authorisation above. See the [brief](features/3.5-custom-fields-visibility.md).
- The owner confirmed that inactive fields can be reactivated with prior answers, name and type intact, with staff able to review requiredness for new students. Saved inactive answers appear in a labelled **Inactive fields** profile section, remain read-only until reactivation and are not offered for new students. Dropdown options may be added or stopped for new selection; preserve old options on records that already use them. This decision preceded the later custom-fields implementation authorisation; these workflows remain incomplete. See the [decision](../School%20Admin%20Project%20Decisions.md#owner-planning-and-design-decision--feature-35-student-fields) and [brief](features/3.5-custom-fields-visibility.md).
- The owner directed custom fields first, with read-only visibility controls afterward; settings are desktop only. Staff may deactivate a field without losing existing student answers. Later, authorised staff may hide fields or whole records from read-only staff without giving a reason. The settings-design decision did not itself authorise implementation or publication; custom-fields implementation was later authorised as recorded above, while visibility remains separate. See the [decision](../School%20Admin%20Project%20Decisions.md#owner-planning-and-design-decision--feature-35-student-fields) and [brief](features/3.5-custom-fields-visibility.md).

## Feature 3.4 advanced search — owner decision

- The owner subsequently approved Feature 3.4. This approval does not waive outstanding verification or authorise commit, push or deployment.
- Feature Implementation relayed the owner's request for search results to update as staff type. The 300 ms delay, immediate stale-row clearance and page reset are implementation details; Search/Enter and existing school-scope protections remain. Candidate verification was reported, with remaining gaps in the [technical record](backend-api-verification.md#feature-34-advanced-student-search).
- Feature Implementation relayed the owner's approval to reject searches over 512 characters or 32 words with a clear error. This changes the request-validation contract; the [technical record](backend-api-verification.md#feature-34-advanced-student-search) records the implemented response and verification limits.
- The owner approved implementation on the existing student-records page, desktop only, with case-insensitive partial name words in any order across first, middle and last names. All entered name words must match. Preserve student-number, email and phone search, status filtering, table/card and pagination; keep the Contact column out. Approval does not authorise commit, push or deployment. See the [brief](features/3.4-advanced-student-search.md) and [decision](../School%20Admin%20Project%20Decisions.md#owner-decision--feature-34-advanced-student-search).

## Feature 3.3 dashboard — owner decision

- The owner subsequently approved Feature 3.3. This approval is separate from outstanding independent verification; it does not waive required checks or authorise deployment.

- The owner approved desktop implementation showing selected-school total and active student counts and navigation. Both counts exclude archived and deleted records; all authorised school staff including read-only may view them. No recent-students list or courses/analytics. After Figma was inspected, the owner approved the adapted desktop layout on 23 December 2026: navy sidebar and institution selector, Overview heading, two equal Total and Active cards and a student-records link; omit Completed/Withdrawn cards, recent table and extra quick actions. New endpoints need separate approval. This decision did not itself authorise commit, push or deployment; a later Git handoff reports publication at `ca78af6`, with acceptance separate. See the [decision](../School%20Admin%20Project%20Decisions.md#owner-decision--feature-33-administrative-dashboard) and [brief](features/3.3-administrative-dashboard.md).

## Feature 3.2 desktop profile — owner decision

- The owner approved the Feature 3.2 designs, scope and implementation: show all existing profile fields and record actions in clearly labelled sections; mobile-specific development is out of scope. Preserve current permissions, tenant isolation, save conflicts, contacts and lifecycle workflows. That decision did not itself authorise commit, push or deployment; a later Git handoff reports publication at `d9fa129`, with acceptance separate. See the [decision](../School%20Admin%20Project%20Decisions.md#owner-decision--feature-32-desktop-profile-and-record-management) and [brief](features/3.2-student-profile-record-management.md).
- The owner subsequently requested an optional gender dropdown with Male, Female, Other and blank choices. Preserve previously stored values without silently changing them; this UI decision does not by itself change API validation or the database schema.
- The owner subsequently approved Feature 3.2. Record this owner approval separately from the outstanding verification gate; it does not waive required independent checks or authorise deployment.

## Feature 3.1 contact access — latest owner decision

- The owner removed the Contact column from the student-record table and confirmed that all authorised school staff, including read-only staff, may view student contact details in the authorised profile, subject to existing and future field/record visibility rules. No list API expansion is implied. Feature 3.1 and, subsequently, Feature 3.2 were separately authorised; other Task 003 features require separate approval. See the [decision](../School%20Admin%20Project%20Decisions.md#owner-decision--feature-31-profile-contact-access).

## Feature 3.1 design choices (22 December 2026)

- The owner approved the updated 3.1 design direction and a staff status filter; the earlier Contact exclusion and blanket logo prohibition were subsequently superseded. The owner later reversed the Contact-column inclusion as recorded above; institutional logos remain permitted subject to applicable public-use permission. Feature 3.1 was subsequently authorised. See the [decision](../School%20Admin%20Project%20Decisions.md#owner-design-decision--feature-31-22-december-2026).

## Section 3 planning inventory (22 December 2026)

- The owner approved the proposed 3.1–3.10 inventory and SRA planning direction for documentation only. The [central register](../School%20Admin%20Project%20Master%20Plan.md#central-feature-register--section-3-sra-administrative-mvp) records priorities and dependencies. That planning decision did not authorise implementation; Features 3.1 and 3.2 were subsequently authorised as recorded above, while other features remain subject to separate approval. See the [decision](../School%20Admin%20Project%20Decisions.md#owner-planning-decision--section-3-sra-mvp-inventory-22-december-2026).

## Workflow V2 (18 December 2026)

- The owner directed Context Management to prepare and send concise context and continuity handoffs when needed, using the existing delivery and fallback rules. This supports the six-chat workflow without changing feature scope, independent verification or approval requirements. See [context packs and continuity](feature-development-workflow.md#context-packs-and-continuity).
- The owner replaced the former six-specialist-chat coordination model for future work with Roadmap Organisation, GitHub, Feature Implementation, Context Management, Documentation and Testing. See the [workflow](feature-development-workflow.md) and [decision record](../School%20Admin%20Project%20Decisions.md#owner-working-decision--workflow-v2-18-december-2026). Required independent assessments remain independent; feature acceptance requires owner approval. No feature implementation or Git publication is authorised by this decision.

## Feature-based planning direction (15 December 2026)

- The owner directed future planning around **Section → Feature → Delivery Lead → Independent Verification → Acceptance**. One lead owns the complete authorised feature across application layers; specialist database, security and release reviews remain independent where required. This changes planning organisation only, preserves Task 001/002 history and does not authorise Task 003 or any feature. See [current status](../School%20Admin%20Project%20Master%20Plan.md#current-project-status--remaining-development-roadmap).

## Emergency contact removal (002.8)

- Owner approved on 30 November 2026. Removing a contact frees the active slot immediately. Authorised staff can restore the same contact within 48 hours if a slot is free. If another contact is already primary, the restored contact comes back as a regular contact.
- This is a separate contact recovery decision. Recovery expires after 48 hours, and physical deletion remains subject to a separately approved retention policy.

## Approved Task 002 planning decisions

- [Confirmed MFA method — email-delivered one-time codes](../School%20Admin%20Project%20Decisions.md#confirmed-mfa-method--email-delivered-one-time-codes), owner decision 7 December 2026: required for human platform/BHA administrators where the application implements the second step; safeguards and production assurance remain open. No implementation is authorised by this entry.

- The owner established the project chat responsibilities and Task 002 order. See the [owner planning decisions](../School%20Admin%20Project%20Decisions.md#owner-planning-decisions--26-november-2026).
- The owner defined 002.2C validation and database integrity work and 002.2D final backend verification. See the [Task 002.2 closeout scope](../School%20Admin%20Project%20Decisions.md#task-0022-closeout-scope).

## Targeted task reading (2 December 2026)

- The owner replaced the blanket full-master-plan reading instruction with the mandatory [task-specific reading process](../School%20Admin%20Project%20Master%20Plan.md#04-project-wide-safety-and-task-reading). The full plan and decision history remain authoritative; applicable independent reviews, audits and release gates are unchanged. See the [owner working-process decision](../School%20Admin%20Project%20Decisions.md#owner-working-process-decision--2-december-2026).

## Future courses and analytics scope (2 December 2026)

- [Three pending owner decisions](../School%20Admin%20Project%20Decisions.md#pending-owner-decisions--three-planning-ambiguities) cover same-school identity/counting, the BHA threshold counting unit and a same-date intake exception. Recommendations are unapproved; existing confirmed rules remain in force.

- [Owner decisions of 7 December 2026](../School%20Admin%20Project%20Decisions.md#owner-decisions--7-december-2026) clarify privileged hold revalidation and restricted audits, AN-01 Rounds C–D, and graduate employment conflict review, corrections and dates. These are future product decisions; implementation and external approvals are not implied.

- The owner approved courses, enrolments and retention/performance analytics as separate future scope, not development or a current roadmap change. The intended read-only individual-record download is a proposed permission change requiring security/privacy review and further approval; current permissions remain in force. See the [owner decision](../School%20Admin%20Project%20Decisions.md#owner-future-scope-decision--2-december-2026) and [future specification](proposed-student-retention-analytics.md).
- The owner directed that [AN-01](future-an-01-course-intakes.md), [AN-02](future-an-02-enrolment-progress.md) and [Rounds A/B and 7–9](future-an-planning-rounds-a-b-7-9.md) be recorded. Later Round A approves a dedicated Courses & Intakes administration page, superseding the earlier prohibition; ordinary student-record enrolment and backend matching continue. Round B confirms latest-outcome withdrawal reporting; Round 9 Question 3 resolves as Option A. AN-02 owns enrolment detail and AN-05 analytics calculation detail. No development or current roadmap change is authorised.
- **Confirmed / resolved:** An institution-cancelled intake uses **Intake Cancelled (Not Started)** for eligible students who never actually started; exclude them from started-enrolment denominators. See [AN-02 cancellation rules](future-an-02-enrolment-progress.md#7-course-cancellations-before-starting) and the [owner decision](../School%20Admin%20Project%20Decisions.md#future-course-and-enrolment-planning--an-01--an-02).

## Implementation notes

- **Owner-approved deletion split:** [002.9C-S and 002.9C-P](../School%20Admin%20Project%20Decisions.md#owner-decision--split-school-and-privileged-deletion) separate school-staff deletion in Task 002 from privileged platform deletion outside prototype-only 2.10. The owner also confirmed hold ownership, fail-closed deletion and restricted denied-action logging as future product policy; implementation and external approvals are not implied. See [§24.3](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap) for evidence and status.

- Task 002.5 historically introduced opt-in pagination. The later 2.10-P cutover made pagination mandatory with 25/50 options and retired the legacy array. See the [verified contract](backend-api-verification.md#student-listing-pagination-0025).

## Architecture update (30 November 2026)

The [three-round register and supersession matrix](../School%20Admin%20Project%20Decisions.md#architecture-decisions--30-november-2026) record all 26 confirmed decisions. Round 1 reaffirms AD-01–AD-10. Rounds 2–3 confirm guarded privileged read/edit/recoverable delete and restricted internal access logs, human priority over matching automation, reasoned reactivation, exact deletion-state recovery, public correction email, contact no-op protection, export monitoring measures, post-2.10 table/card and whole-profile locking.

Live evidence sources, legal basis, retention/holds, BHA alert policy and institution acceptance of privileged powers/log visibility remain open. The [active roadmap](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap) schedules implementation. This entry records product intent and authorises documentation only.

Use the [change-control template in §24.4](../School%20Admin%20Project%20Master%20Plan.md#244-change-control-template) for future requirement changes. Only explicit owner approval confirms a proposal. Keep implementation status and verification evidence in the [master plan roadmap](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap).
