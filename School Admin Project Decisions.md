# Horseracing School Admin Project
## Authoritative Discovery Answers and Architecture Decisions — Sections 1–6, A–O, and final clarifications

**Document ID:** HSRMS-DISCOVERY-002  
**Version:** 2.3\
**Updated:** 7 December 2026\
**Status:** Product-owner decisions recorded; stakeholder/legal confirmation still pending  
**Companion document:** `School Admin Project Master Plan.md`  
**Implementation instruction:** **Task 003 is ON HOLD. Do not implement it merely because these documents have been updated.**

### How to read this document

- **CONFIRMED BY OWNER** means the product owner explicitly chose this behaviour. It is not proof that a school, the BHA or any data controller has accepted it.
- **PROPOSED / ENGINEERING METHOD** means the outcome is confirmed but the exact implementation remains subject to repository inspection and technical testing.
- **STAKEHOLDER / LEGAL APPROVAL REQUIRED** means a product decision cannot itself authorise processing or disclosure of real student data.
- **DEFERRED** means planned for later and not part of the current task by default.
- More recent explicit decisions supersede older entries **only where they conflict**. An old historical answer below is retained for traceability and called out where superseded.
- Codex must inspect the actual repository and existing migrations/tests before determining what is missing. Earlier completion reports are retained as history. Current Task 002 progress is tracked in the companion master plan, §24.3.

## Owner decision — Screen-reader-specific work (7 December 2026)

The owner directed that screen-reader-specific work and testing are no longer required going forward, including for Task 002 acceptance and later verification gates. Prior records of tests not performed remain historical evidence; no screen-reader or WCAG conformance is claimed. Other existing accessibility and usability checks, including keyboard operation, focus, semantic markup, mobile and applicable automated checks, remain in scope. This decision does not authorise removing existing functionality or changing other release gates.

## Owner planning and design decision — Feature 3.5 student fields

The owner directed that custom fields be designed and delivered first, with read-only visibility controls designed and delivered afterward. The Student Fields settings experience is desktop only. Staff can deactivate a field while preserving existing student answers. In later visibility work, authorised school staff can hide individual fields or entire student records from read-only staff; no reason is required. The owner approved the settings-screen design described in the [Feature 3.5 brief](docs/features/3.5-custom-fields-visibility.md), and subsequently directed removal of all three summary cards from that page. This supersedes their earlier inclusion, while preserving the historical count definitions. This is approval of planning decisions and settings design only; implementation, commit, push and deployment each require separate authorisation. Existing school ownership, role, isolation, historical-record, validation, audit and independent-review requirements remain in force.

The owner subsequently confirmed that staff can reactivate a field with its previous answers, field name and type intact and review whether it should be required for new students. Saved answers to deactivated fields appear in a clearly labelled **Inactive fields** section on student profiles; inactive fields are omitted from new-student creation and their saved answers are read-only on existing records until reactivation. Staff can add dropdown options or stop offering an option; preserve the old option on records already using it. These are planning decisions and do not authorise implementation.

The owner further confirmed: Total custom fields includes inactive fields; Active fields counts currently active custom fields; Required custom fields counts active custom fields required for new students. The first delivery includes authorised staff controls for standard-field requiredness, with legal first name, legal last name and date of birth always required and newly required rules applying only to new records. Field names are unique within a school ignoring case and extra spaces, and may repeat across schools. Number fields support whole numbers, decimals and negatives. Active custom values appear in a **Custom fields** section after standard details on create/edit forms and below standard details on profiles; inactive answers retain the previously approved section and restrictions.

The owner approved the proposed limits: field names are 1–100 characters after trimming and collapsing extra spaces; numbers range from −99,999,999,999,999.9999 to 99,999,999,999,999.9999, with at most 14 digits before and four after the decimal point. Reject out-of-range or over-precision values with a clear field error rather than silently rounding. See the [approved limits](docs/features/3.5-custom-fields-visibility.md#owner-approved-field-name-and-number-limits). This approval does not authorise implementation.

The owner subsequently authorised implementation of the custom-fields delivery only. Later visibility controls, commit, push and deployment require separate authorisation. Feature Implementation reports work started over `d7a3ca8` and Testing briefed; this is not verification or feature acceptance.

## Owner decision — Feature 3.4 advanced student search

Feature Implementation subsequently relayed the owner's request that results update as staff type. Preserve explicit Search/Enter and existing school-scope safeguards; implementation and verification remain pending.

Feature Implementation subsequently relayed the owner's approval to reject searches over 512 characters or 32 words with a clear error. This is a request-validation contract change; implementation and independent verification are pending.

The owner approved Feature 3.4 implementation on the existing student-records page, desktop only. Search should match all entered partial name words in any order across first, middle and last names, ignoring case and extra spaces; existing student-number, email and phone searching remains. Preserve status filtering, table/card views, pagination, tenant and role boundaries, and archived/deleted visibility. The Figma Contact column remains excluded; contact information stays on authorised profiles. This approval does not authorise commit, push, deployment or feature acceptance. See the [brief](docs/features/3.4-advanced-student-search.md).

## Owner decision — Feature 3.3 administrative dashboard

The owner approved Feature 3.3 implementation for desktop: display the selected school, navigation, the total visible student records and the active subset. Both counts exclude archived and deleted records and are restricted to the selected school; all authorised school staff, including read-only staff, may view them. Do not include recent students, courses, enrolments or analytics. Figma was inaccessible during planning but was subsequently inspected. On 23 December 2026 the owner approved the adapted layout: existing navy sidebar and institution selector, Overview heading, two equal Total and Active cards and a student-records link; omit Completed/Withdrawn cards, recent table and extra quick actions. Existing scoped APIs are preferred; an additional endpoint needs separate approval. This does not authorise a commit, push or deployment or constitute feature acceptance. See the [brief](docs/features/3.3-administrative-dashboard.md).

## Owner decision — Feature 3.2 desktop profile and record management

The owner approved the Feature 3.2 profile and editing designs, scope and implementation. Display all existing profile fields and record actions in clearly labelled sections; omission from a design does not remove existing functionality. Mobile-specific development is outside Feature 3.2. The owner subsequently requested an optional gender dropdown with Male, Female, Other and blank choices. Preserve previously saved values without silently changing them; no API validation or schema change is implied. Preserve existing tenant and role boundaries, contact rules, explicit saves, conflict handling and record workflows. This decision does not approve a commit, push or deployment, and does not accept Feature 3.1 or Feature 3.2. See the [implementation and verification brief](docs/features/3.2-student-profile-record-management.md) and the [central feature register](School%20Admin%20Project%20Master%20Plan.md#central-feature-register--section-3-sra-administrative-mvp).

## Owner decision — Feature 3.1 profile contact access

The owner subsequently removed the Contact column from the student-record table. All authorised school staff, including read-only staff, may view a student's contact details in that student's authorised profile, subject to existing and future school field/record visibility restrictions. No list API expansion follows from this decision. This supersedes the earlier decision to include Contact in the table. The owner separately approved Feature 3.1 implementation; that approval does not authorise other Task 003 features or live data. Existing institutional-logo permission and public-use safeguards remain unchanged.

## Owner clarification — Feature 3.1 contact column and logos (22 December 2026)

The owner then directed that Feature 3.1 include the Contact column and that project rules permit institutional logos. The later profile-contact decision above supersedes the table-column choice. This supersedes the earlier Contact omission and blanket logo prohibition. The owner supplied the SRA image at `frontend/images/sra-logo.png`. Do not infer institutional endorsement or permission for public use; obtain applicable permissions. Define the specific contact field and role/visibility policy before expanding the school-facing list response, and preserve tenant isolation. This direction does not by itself approve implementation of Feature 3.1 or Task 003.

## Owner design decision — Feature 3.1 (22 December 2026)

The owner approved the updated [student-records workspace design direction](https://www.figma.com/design/hUzLLnpFq15PzoQ01qWV75?node-id=2-77), directed that the Contact column be omitted, and confirmed staff should be able to filter by status. This is design/scope direction, not approval to implement Feature 3.1 or start Task 003. The approved Figma node still depicts a Contact column and an SRA logo. The Contact exclusion and blanket logo prohibition in this historical decision were subsequently superseded by the owner clarification above; applicable institutional permissions remain relevant. Other design details and permissions remain governed by the existing plan.

## Owner planning decision — Section 3 SRA MVP inventory (22 December 2026)

The owner approved the planning direction and proposed Section 3 feature IDs 3.1–3.10, priorities and dependency-aware inventory in the [master plan feature register](School%20Admin%20Project%20Master%20Plan.md#central-feature-register--section-3-sra-administrative-mvp). This approves documentation and planning only: individual features and implementation remain separately subject to owner approval; 3.1 design direction was subsequently approved and its Contact/logo choices clarified above, and Task 003 remains on hold. The 5 January 2027 demonstration is planned, not independently confirmed; it is separate from an evaluation MVP and real-data pilot. Reuse the shared four-school architecture and Task 002 foundation; no SRA-specific hardcoding, new read-only export right, automatic merges or live institutional/BHA use follows. Existing field-visibility, identity, security and governance decisions remain authoritative.

## Owner working decision — Workflow V2 (18 December 2026)

The owner replaces the earlier six-specialist-chat model for future work with **Roadmap Organisation**, **GitHub**, **Feature Implementation**, **Context Management**, **Documentation** and **Testing**. One implementation lead owns each explicitly approved feature end to end; Testing coordinates required independent reviews and Roadmap records acceptance only after verification and owner approval. The [workflow](docs/feature-development-workflow.md) sets out briefs, Git reporting and safeguards. Historical Task 001/002 chat assignments and decisions remain evidence, not current assignments. A feature branch and PR for substantial work are a proposed default, subject to owner-approved Git policy. Task 003 and unapproved features remain on hold.

## Owner working direction — Feature-based delivery (15 December 2026)

Future planning uses **Section → Feature → Delivery Lead → Independent Verification → Acceptance**. One lead owns the complete authorised outcome across frontend, backend and database, with named independent database, security and release reviews when required. Historical Task 001/002 numbering and decisions remain intact. Example feature names are illustrative only; no Feature 3.x IDs or implementation are approved. Task 003 remains on hold until the owner approves the breakdown and start.

The next planning direction is SRA administrative usability and a synthetic demonstration to Hannah planned for 5 January 2027 (owner-provided date; not independently verified). A demonstration is not the full evaluation MVP; Figma designs are proposals rather than implemented screens. SRA requirements require stakeholder validation; no institutional adoption, real data or live use is authorised.

## Section 1 — Core purpose and system structure (original discovery)

1. **Purpose — CONFIRMED:** Reduce fragmented/manual student records; standardise core information across target institutions; make selected authorised data retrievable by the BHA.
2. **Institution independence — CONFIRMED:** Each institution owns independent student records; verified same-person identity may link them centrally, without revealing other schools' private records to school staff.
3. **BHA access — CONFIRMED:** Separate BHA web portal **and** secured external API.
4. **BHA disclosure — CONFIRMED, LATER REFINED:** Selected authorised fields only. Sections M/N later identify a proposed *baseline* of three fields after institutional authorisation; this is not blanket consent to share real records.
5. **Record initiation — CONFIRMED:** School staff directly create official records; students submit public forms for staff review, without student accounts.
6. **Product ambition — CONFIRMED:** Commercial product intended for real use by BRS, SRA, NHC and The National Stud, subject to their participation and agreements.

## Section 2 — Student data and records (original discovery)

1. **Core categories:** Legal name, DOB, gender, nationality, email, phone, home address and emergency/next-of-kin contacts.
2. **Fields:** Common fields plus school-specific configurable required/custom fields. **Later clarified:** Legal name and DOB always required for new records; institutions decide additional mandatory fields. A newly required field applies only to new records.
3. **Editing:** Only authorised institution staff may change official records.
4. **Documents:** No document uploads in first version.
5. **Statuses:** User-facing pending approval, Active, Completed, Withdrawn and Archived/Historical. **Refinement:** Pending belongs to *registration submission*; Active/Completed/Withdrawn are record statuses; archival and deletion are separate flags/workflows.
6. **Import:** Staff manually create and bulk-import records (CSV/XLSX), including current/recent historical data.
7. **Identity:** Centrally assigned stable person ID. Issuing a UUID does **not** establish that identity is verified.
8. **History:** Institution-specific cutoff for importing historical students is still undecided.

## Section 3 — Roles, permissions and workflows (original discovery, as amended)

1. **Roles:** Platform administrator; institution administrator; institution administrative staff; institution read-only staff; BHA administrator; BHA staff/user and separately scoped BHA machine client.
2. **No student accounts:** Student-submitted forms are public but secure and reviewed by staff.
3. **Every student submission:** Requires institution staff approval before becoming an official record.
4. **Staff direct creation:** Official record can be created immediately; possible duplicates may be saved but flagged.
5. **Editing:** Institution admins and authorised administrative staff can edit; read-only staff cannot.
6. **Deletion — SUPERSEDED ORIGINAL ANSWER:** The initial instruction restricted deletion to administrators. **Newest confirmed rule:** Institution administrators **and administrative staff** may delete their institution's student records without approval. Deletion has a **48-hour restoration window** with original data/ID intact; after it closes, permanent erasure follows retention/legal-hold obligations.
7. **History:** Record who changed information, when, and old/new values; restrict audit access.
8. **Cross-school attendance:** New independent institution record. The original manual authority was BHA; AD-03 adds a separately gated automatic linkage path. Never disclose other-school records to an institution.
9. **Staff invitation:** Institution administrator invites and manages school staff; invitation required before sign-in.
10. **BHA:** Approved cross-school search, authorised consolidated views, CSV/XLSX exports and institution-history view where independently verified and approved.

## Section 4 — BHA API and integration (original discovery, as amended)

1. **Allowed fields — PARTLY RESOLVED:** Once a school has legally approved baseline sharing, default BHA-visible fields are **legal name, institution name, institution student ID**. Each school may disable defaults unless a legal obligation applies. Other fields, including DOB, email, phone and emergency contacts, need explicit approved grants. No live disclosure before formal arrangements.
2. **Potential search inputs:** Name, central person ID, DOB, institution student ID, institution, status, email and phone. Each search field still requires an approved search grant; being a search parameter does not imply a right to receive the field.
3. **Consolidation:** Verified same-person records can be shown as one BHA profile with each institution's data kept distinct and appropriately permission-filtered. Unverified identities remain separate.
4. **Freshness:** Authorised reads use current data, visible on refresh/reopen; no overnight BHA replication.
5. **Institution control:** Institutions manage approved sharing fields and individual record restrictions. Institution admins **and administrative staff** can configure within the formally approved envelope.
6. **API:** Individual, paginated and bulk authorised reads/exports.
7. **BHA exports:** CSV/XLSX, requested columns within authorised grants; **150 or more student records requires BHA administrator approval**. Large exports processed asynchronously and downloadable for 24 hours, subject to permission rechecks.
8. **Existing BHA systems:** Unknown until BHA engagement.
9. **Historical visibility — REFINED:** BHA sees Active, Completed and Withdrawn records only **when not archived**, and only while approved for sharing. Deleted records are never available via BHA access. Earlier school-configurable archived-history visibility is superseded by the non-archived-only rule.
10. **BHA account administration:** BHA administrators manage BHA user accounts and role-based search/export permissions; cannot override school sharing limits.
11. **Identity review:** **All authorised BHA staff** may manually verify, link and unlink cross-institution identities, recording evidence and audit history; no separately restricted 'identity reviewer only' role.

## Section 5 — Security, hosting and governance (original discovery, as amended)

1. **Production hosting preference:** UK-region managed hosting; provider unknown. Local/synthetic development may use Docker/PostgreSQL.
2. **Login:** Institution staff eventually use institution Microsoft/Google SSO; invitation required. Platform/BHA administrators use separate secure login with mandatory MFA. Ordinary staff MFA requirement remains optional unless institutional policy demands it. Existing demo login stays until the replacement is built/tested.
3. **Access:** Secure login from authorised devices/locations; 60-minute inactivity logout, enforced server-side; membership revocation must take effect promptly, including existing sessions.
4. **Cross-school verification:** All authorised BHA staff can manually verify/link/unlink; exact proof standards and organisational approvals await stakeholders.
5. **Applicants:** Both under-18s and adults; privacy requirements must be settled for live use.
6. **Retention:** Institution-specific legal retention periods and holds still require approval. Forty-eight-hour user restoration is **not** a promise of lawful permanent erasure at hour 48.
7. **Recovery — CONFIRMED:** Daily backups retained **30 days**, encrypted and stored separately from the main database. Production recovery-time goal **4 hours**; potential loss of up to ~24 hours since last backup in a worst-case unrecoverable incident. Test restores before production. No continuous point-in-time recovery is currently required by the owner.
8. **BHA sharing settings:** Institution admins and administrative staff may change within the approved legal/policy bounds; revocation takes effect on the next BHA read and blocks pending downloads, though prior copies cannot be recalled.
9. **Availability:** Aim for minimal production interruption; contractual uptime/SLA still undecided.
10. **Incident/privacy coordination:** Central platform team and institution privacy representatives cooperate; controller/processor obligations need formal definition.
11. **Operator privileges — NEW:** Platform administrator has **direct, unrestricted record access across all four institutions at any time** as a product decision; no approval prompt or reason-gated admin mode requested. Mandatory MFA, tamper-resistant audits and contractual/legal acceptance are necessary safeguards. This does not grant a school access to another school's records.

## Section 6 — Development, business and rollout (original discovery)

1. Independently developed with AI/Codex support; no institutions have committed to participation.
2. All current student records are **fictional**.
3. Initial budget **£0–£100**; one-month prototype aspiration, not full production certification.
4. Launch one school first, then expand to all four, after commercial/legal validation.
5. Independently owned/maintained commercial SaaS; pricing not yet agreed.
6. **Implementation state at original discovery:** The owner reported Task 001 and Task 002 complete. The later roadmap decision below records the revised sequence and points to verified status. **Task 003 is intentionally on hold**.
7. **Environments:** One development environment for now, containing only fictional data; staging/production separation required before processing real data.

---

## Additional discovery — Section A: student-record rules (CONFIRMED)

1. System-generated institution-prefixed, non-reusable student IDs: **`BRS-0001`, `SRA-0001`, `NHC-0001`, `STUD-0001`** (confirmed initial formats; existing IDs must never be rewritten). Generation must be concurrency-safe.
2. Institutions configure additional mandatory fields; legal name and DOB are common minimums for new records.
3. Multiple records for the **same student at the same institution** are allowed only with appropriate institution staff review/approval of an intentional repeat; suspected duplicates can be saved and flagged pending review. **Institution staff**, not the platform owner, resolve them.
4. Preserve full prior values in access-controlled audit history.
5. Allow institution-specific custom fields.
6. Up to **two** emergency contacts per student.
7. Archived records excluded from default list, searchable and restorable by authorised institution staff.
8. Institution staff may change Active/Completed/Withdrawn status.

## Section B: institutional UI and workflow (CONFIRMED)

1. Dashboard immediately after login, restricted to record counts/links (no training statistics).
2. Toggle between student **table and card** views.
3. **Quick edit** (email, phone, address, status) and full edit page.
4. Institution admins and administrative staff restore archived records.
5. Institution admins and administrative staff manage mandatory/custom fields.
6. Combinable advanced search across authorised student fields.
7. Institution admins and administrative staff view full record edit history; read-only staff cannot.
8. **Explicit Save Changes** control; no auto-save.

## Section C: edge cases (CONFIRMED)

1. Reject stale concurrent edits; warn user and require refresh. Do not silently overwrite a more recent update.
2. Detect possible matches using legal name, DOB, email and phone; **flag** candidates, never automatically merge.
3. Allow authorised staff to save flagged suspected duplicates for institution review. Institution staff confirm legitimate repeats or resolve errors; platform admin approval is **not** required for routine school duplicate decisions.
4. Student IDs never reused after archive, deletion, or import.
5. Custom field types: short text, long notes, number, date, dropdown, Yes/No.
6. Newly mandatory fields apply **only to new records**; grandfather earlier records during future edits.
7. Populated custom-field permanent deletion is administrator-restricted and subject to legal retention; do not silently destroy historical data.
8. Restoration from archive requires staff to choose Active/Completed/Withdrawn status.
9. Historical imports always receive a new platform student ID; preserve source identifiers safely as import reference if needed.
10. Institution decides whether email and phone are mandatory; neither is globally required by owner.

## Section D: multi-tenant architecture (CONFIRMED / DEFERRED)

1. A staff member may belong to multiple schools, with separate invitations/memberships.
2. One shared website; separate authorised school contexts, optional branding.
3. One shared PostgreSQL database with strict institution isolation.
4. **DEFERRED:** Formal governance/verification evidence for cross-school identity linking until school/BHA engagement. Reviewer actor now decided: all authorised BHA staff.
5. Institution-wide sharing settings **and** per-student BHA restrictions.
6. Conflicting details between schools are retained separately, never silently overwritten.
7. BHA permission revocations effective immediately on future reads and pending downloads.
8. Repeat public registration detected/flagged for institution staff review; never automatically overwrite an existing record.
9. Import valid rows even when some rows fail, with preview and error reporting; individual row creation remains atomic.
10. Changing a populated custom field's data type is not directly allowed; controlled migration/new field required.
11. Institution admins can view BHA record-access and export history concerning their institution (administrative staff access also confirmed later for student access history).
12. **ONE development environment for now**; staging and production separate before live personal data.

## Section E: login and application behaviour (CONFIRMED)

1. Institution staff SSO through their organisation's Microsoft or Google identity provider, once available.
2. Staff with multiple memberships switch institution inside the website without signing out; warn about unsaved edits and clear prior-tenant cached context.
3. Changes visible after refresh or reopening a record; no real-time live screen synchronisation required.
4. View audit history and manually restore historical values (subject to current role permissions and validation); no one-click whole-record rollback.
5. Temporary caching for speed, **refined in Section G to non-sensitive institutional settings only**; fetch student records fresh.
6. Friendly non-technical error messages; never expose stack traces or other students' private information.

## Section F: invitation, admin login and session (CONFIRMED)

1. Only staff invited by an institution administrator may access that institution.
2. Platform and BHA administrators use separate secure administrator login with mandatory MFA.
3. Keep existing demo login temporarily; add institutional SSO only after providers and implementation are verified.
4. Manual staff revocation immediately; automated identity-provider offboarding synchronisation later.
5. Automatic logout after **one hour of inactivity**.

## Section G: visibility, export, notifications and audit (CONFIRMED)

1. Read-only staff can see all student fields, including home address and emergency contacts, **unless authorised institution staff hide specified fields or entire records**. Restrictions are optional, not mandatory on every student.
2. Institution admins and administrative staff may export authorised own-school records as CSV/XLSX.
3. Moving between schools creates a *new* institution-owned record; never transfer ownership of the old record.
4. **In-app notifications for routine workflows.** R3-05 establishes the discrete transactional public correction email exception.
5. Cache school settings/non-sensitive metadata only; fetch student records fresh.
6. Log edits, sensitive record views and exports.

## Section H: backend/API decisions (CONFIRMED)

1. Institution admins and administrative staff may hide individual sensitive fields **and** whole records from read-only staff.
2. Hidden entire records must not appear to restricted read-only staff in lists, searches, counts or exports. Hidden fields must not leak in detail/API/export responses.
3. Student list pagination originally specified **25 default, maximum 50**. AD-02 confirms mandatory pagination and a choice of 25 or 50 after migration.
4. Edit one record at a time; separately supported bulk **import** (not bulk updates).
5. Large exports run as asynchronous jobs, with in-app completion notifications.
6. Separate rate limits for school staff, anonymous registration forms and BHA/API principals.
7. All changes for a single student save transactionally together or not at all. Partial batch import may succeed *by valid row*.
8. Version API routes e.g. **`/api/v1/`**.

## Section I: export and visibility controls (CONFIRMED)

1. Restricting information from school read-only users does **not** automatically restrict BHA; BHA has separate grants.
2. Entire records hidden from read-only users should be undiscoverable to them, including counts.
3. Institution export requester selects columns only from authorised fields.
4. Generated export downloads expire after **24 hours**, with permissions rechecked at access.
5. In-app notifications: new registration submissions, suspected duplicates, completed exports and important access changes.
6. Institution administrators **and administrative staff** can see who viewed a given student record, subject to tenant restrictions.

## Section J: resilience and recovery (CONFIRMED)

1. **Daily backups only** (not continuous recovery as an initial requirement).
2. Target resuming service within **4 hours** of a serious failure; aspirational until tested.
3. Preserve unsaved changes during a brief network interruption in browser memory, allow retry with stale-version check; clear on logout/session expiry; no permanent plaintext student storage in browser.
4. When DB unavailable, prevent edits; no offline write queue.
5. Cancel/revalidate BHA exports if sharing permission revoked mid-job.
6. Alert platform owner promptly on outages; alert affected institution admins for significant incidents.
7. Support safe application rollback without overwriting committed DB changes; migrations need compatibility/recovery checks.

## Section K: backups, deletion compliance, jobs (CONFIRMED)

1. Retain encrypted daily backups for **30 days**.
2. Store encrypted backups separately from the live database/system failure domain.
3. Permanent deletion must respect authorised retention/legal hold requirements. **Subsequently refined:** institution admins **and administrative staff** can initiate a 48-hour recoverable deletion without separate approval.
4. Platform admin can access cross-institution **security** logs, with minimum necessary security detail; separately the owner chose direct full student record access (Sections L/M).
5. Retry transient background job failures safely; report persistent failure through in-app notification; prevent duplicate imports/exports on retry.
6. Validate schema migrations and restore procedures before production updates.

## Section L: platform permissions/security (CONFIRMED)

1. **Platform administrator has full direct access to institution records at any time**, not break-glass-only, not dependent on school approval or reason prompts. This requires high-privilege MFA, protected access auditing and school contractual acceptance before real data.
2. Institution admins manage their staff invitations, roles and removals.
3. Warn about unsaved edits when switching schools, then clear previous school data/session context.
4. Enforce isolation in Django; evaluate PostgreSQL Row-Level Security for defence in depth without assuming it is already deployed.
5. Platform admin can access platform/technical organisation settings.
6. Log failed logins and suspicious behaviour with secure logs that don't contain passwords or unnecessary personal data.

## Section M: BHA and central identity (CONFIRMED, GOVERNANCE PENDING)

1. Platform administrator has **direct** record access at any time; audited automatically, mandatory MFA. No separate permission prompt.
2. BHA gets a *minimum baseline* automatically **after each institution has formally approved onboarding and lawful sharing**; actual baseline in Section N. No unauthorised auto-sharing in development/production.
3. BHA administrators manage BHA staff; institution staff govern shared information.
4. Potentially same-person records at different schools remain separate in BHA views until identity is verified; if each individually authorised they can appear independently.
5. Schools see an effective permission preview and can test what BHA will be shown, without granting unintended access.

## Section N: baseline BHA disclosure (CONFIRMED, SUBJECT TO INSTITUTIONAL APPROVAL)

1. Default baseline fields: **legal name, institution name, institution student ID**. DOB, phone, email and emergency details excluded by default.
2. Schools may disable any default field unless legally required otherwise; all user-configurable grants remain within legally approved limits.
3. **Only non-archived records** are BHA-visible. This includes Active, Completed and Withdrawn, where authorised; deleted records excluded.
4. BHA API can securely retrieve/export authorised records and fields, using scopes, rate limits and auditing.
5. Suspected same-person duplicates can appear as independently authorised separate records; never falsely describe them as verified links.

## Section O: BHA workflow and consolidation (CONFIRMED)

1. BHA may see Active, Completed and Withdrawn records when non-archived and authorised.
2. Verified same-person identity may produce one BHA consolidated view; retain individual institution information separately.
3. **All authorised BHA staff** (not only a specialist reviewer class) can verify, link and unlink cross-institution identities. Log actor, evidence/procedure, time and outcome; never alter school-owned records by linking.
4. BHA administrators control BHA users' ability to search/export, but these controls do not narrow the confirmed general ability of authorised BHA staff to perform identity-review actions without a future explicit owner change.
5. Exports of **150 or more student records** require BHA administrator approval.

## Final owner clarifications after Section O (CONFIRMED)

1. **Identity matching — historical, partly superseded by AD-03:** Compare identifying details to generate possible links; the original decision required **all links** to be manually confirmed by authorised BHA staff. Manual confirmation, correction and unlinking remain available. AD-03 replaces the unconditional manual-only rule.
2. **Competing identity decisions:** Maintain history, allow corrections/unlinks, reject conflicting concurrent decisions rather than silently overriding one.
3. **Student public forms:** Secure institution-specific public registration links, no student accounts.
4. **Delete without separate approval:** Institution administrators and administrative staff can delete student records. Deletion is immediately hidden from ordinary/ BHA visibility and recoverable by authorised staff for **48 hours**, with all fields and the original student ID intact. After this grace period, the record is no longer recoverable through the ordinary interface; permanent purge is subject to lawful retention, holds, audit/backup handling. **Do not claim immediate irreversible deletion at 48 hours.**
5. **Large BHA export trigger:** **150 or more rows**, not 500.
6. **Historical import:** CSV/XLSX preview, per-row validation/errors/duplicate flags; valid rows can import while invalid rows remain for correction. Allocate new institution-prefixed IDs to every imported student.
7. **Data-loss window accepted with daily backups:** If only the last daily backup survives a catastrophic failure, up to about **24 hours of committed changes** may be lost. Four-hour recovery time is a different measure; both are targets, not guarantees.
8. **Audit versions:** Preserve earlier student values for manual restoration when authorised, subject to retention/legal removal.
9. **Deletion permissions refined:** Read-only staff cannot delete; institution admins and admin staff can delete and restore within 48 hours; after 48 hours, retention-governed erasure replaces user-visible restore.
10. **Task 003 remains on hold.** These files record decisions but do not authorise coding, migrations, deployment or data ingestion.

---

## Owner future-scope decision — 2 December 2026

The owner approved **Courses, Student Enrolments and Student Retention & Performance Analytics as future scope**, separate from the current student-record MVP. This does not authorise implementation, task scheduling, changes to current roadmap priorities or Task 003. Preserve the [future analytics specification](docs/proposed-student-retention-analytics.md): latest-known employment Industry Retention Rate, Course Completion Rate, Withdrawal Rate, no separate Graduate Retention metric, no initial over-time trend charts, and surveys as information-collection checkpoints with staff-managed sending and follow-ups. Graduate counting, conflicting employment information, survey handling, retention, small-group privacy, exports and accuracy remain open for validation.

The owner intends that read-only staff may eventually download individual student records they are authorised to view without editing them. This conflicts with the current export policy and is an **explicit proposal, not an approved implementation change**. Security and privacy implications and the interaction with small-group controls require review; retain existing permissions unless a subsequent decision authorises a change. No BHA access is implied by the future module.

### Future course and enrolment planning — AN-01 / AN-02

The owner instructed that supplied planning decisions be recorded for agents. [AN-01](docs/future-an-01-course-intakes.md) retains school-owned courses and internal intakes; [AN-02 Rounds 1–6](docs/future-an-02-enrolment-progress.md) specify ordinary student-record entry and backend-managed intake matching. The [later Rounds A/B and AN-02 Rounds 7–9](docs/future-an-planning-rounds-a-b-7-9.md) approve a dedicated Courses & Intakes administration page, superseding the earlier prohibition; confirm provisional grouping, rename/cancellation rules, latest-outcome withdrawal reporting and table/bulk decisions; and resolve Round 9 Question 3 as Option A. Actual start suggests a year, while the selected intake determines final grouping and retains its own start-based year. AN-02 owns enrolment detail and verification; AN-05 owns detailed analytics calculations and verification. Preserve unresolved questions in the records; no development, task scheduling, MVP change or Task 003 is authorised.

**Confirmed / resolved cancellation label:** When an institution cancels an intake before a particular student actually starts, eligible students receive **Intake Cancelled (Not Started)** and are excluded from started-enrolment denominators. This is distinct from a pending Not Started enrolment, individual Cancelled Before Start, Withdrawn, Transferred and Course Cancelled after starting. Staff preview and confirm the cancellation; preserve completed, withdrawn and transferred outcomes, audit changes and prior values, and review resumptions on reopening without automatically making everyone Active. AN-05 owns detailed reporting definitions.

## Pending owner decisions — three planning ambiguities

These are **PROPOSED — OWNER APPROVAL REQUIRED**. They do not amend confirmed rules, authorise development or create APIs.

### A. Same-school identity and graduate counting

Confirmed: same-school suspected duplicates may be saved and flagged; institution staff review intentional repeats; records keep permanent school IDs, attempts have distinct internal enrolments, school-wide graduate reporting counts each person once, and cross-school BHA verification is separate. A student record, person identity and enrolment attempt are distinct concepts. If two approved same-school records represent one person, current decisions do not specify how to establish that identity for counting or which record gets a future enrolment. Example: two approved records with different school IDs for one graduate may otherwise appear as two graduates. While identity is unresolved, do not silently deduplicate or claim a confirmed unique-person count; disclose the unresolved uncertainty. Exact reporting treatment remains for owner decision.

**Proposal:** Authorised institution staff explicitly verify and associate same-school records without merging or deleting them; preserve each ID, history and existing enrolment ownership. Staff select the appropriate record for future enrolments. Count a verified association once per institution; do not automatically link suspected matches. Authorise and audit correction/unlinking. Associations confer no cross-school verification or BHA sharing rights. Owner must decide whether to permit this association, its review/unlink authority and unresolved-identity reporting; evidence and privacy rules need further governance.

### B. BHA approval threshold counting unit

Confirmed: BHA administrator approval is required at 150, with grants, authorisation and audit; repeated and overlapping exports remain monitored under AD-09. Historical wording says both **150 student records** (§4 and Section O) and **150 rows** (final clarification); current master §10.3 describes eligible exported student records. How consolidated or repeated-row exports are counted remains unresolved; do not silently replace the existing policy.

**Proposal:** Require approval if actual authorised output contains at least **150 data rows OR 150 distinct underlying institution-owned student records**. Count an underlying record once even if it occurs in multiple output rows; record both counts for authorised human and API exports. Examples: 149 rows/149 records is below both tests; 150 rows repeating 100 records triggers on rows; 100 consolidated rows representing 180 records triggers on records. Counting nested relationships, excluded records, snapshot/recheck timing and other output formats needs owner and security review. Keep the current approval policy pending resolution; no change to the numerical threshold, grants or rolling monitoring.

### C. Identical-date intakes

Confirmed: AN-02 says to group groups of the same course on identical dates into one intake; AN-01 permits multiple intakes and authorised staff-managed intake creation, and Rounds C–D govern duplicate merges. It is unclear how to represent genuinely distinct cohorts with identical dates. A true duplicate is two intake entries for the same delivery; two separate cohorts meeting at the same time may be genuinely distinct.

**Proposal:** Suggest reusing an existing same-institution/course/date intake by default; allow authorised administrative staff to confirm creation or selection of a separate genuinely distinct intake after a duplicate warning and brief explanation. Do not silently create or merge intakes. Preserve internal IDs, selected enrolment ownership, confirmed academic-year grouping and existing same-course/same-year audited merge rules. Owner approval is required for this exception; until then the confirmed same-date grouping rule remains active.

## Confirmed MFA Method — Email-Delivered One-Time Codes

**Owner decision — 7 December 2026; product design, not implemented or security certification.** Human platform administrators and BHA administrators must use MFA. Where the application implements their second step, secure primary authentication is followed by a one-time, expiring code sent to their verified registered email address; authentication fails if the required step fails. Keep this separate from ordinary school authorisation and never confer cross-school access through school endpoints. Ordinary institution-staff MFA is optional unless their institution requires it; future Microsoft/Google SSO must respect institution policy. Do not apply human email-code flows to BHA machine credentials. This supersedes earlier undecided or proposed administrator MFA methods, not the underlying MFA requirement.

**Security design and approvals remain open:** Cryptographically secure generation, secure code handling, one-time consumption and replay prevention, expiry and resend, attempt limits/throttling, enumeration protection, delivery failures, unavailable/compromised mailboxes, email changes, lost-email recovery, session and reauthentication, code-free audit logging, suspicious-request monitoring and privileged-operation freshness need design and testing. No numeric code length, lifetime, rate limit or assurance duration is owner-approved. Email OTP is not phishing-resistant and depends on mailbox security and recovery. [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) prohibits email for out-of-band authentication under that standard; [NCSC guidance](https://www.ncsc.gov.uk/collection/mfa-for-your-corporate-online-services/recommended-types-of-mfa) distinguishes message-based methods from phishing-resistant FIDO2. If institutional, BHA, procurement, regulatory or assurance requirements demand stronger authentication, live use is blocked pending owner and stakeholder review. Do not silently replace the chosen method or claim production compliance.

## Owner decisions — 7 December 2026

**Legal holds and restricted platform audit.** Designated institution privacy/legal representatives authorise creation, modification and release of normal school holds. The platform administrator may impose temporary emergency preservation holds but cannot independently release a school-authorised hold; emergency duration, expiry and release procedures remain open. Applicable holds block new deletion and final erasure; already-deleted protected information remains preserved. Authorised restoration within the original 48-hour window remains possible unless the particular hold prohibits it. A hold does not automatically restore, extend ordinary recovery or make information public; releasing it does not automatically erase anything. For privileged deletion, fail safely if current hold status cannot be verified; revalidate at final deletion so a newly introduced hold prevents an uncommitted deletion. Never use stale cached hold information to permit it. Log denied attempts in restricted security logs. School deletion remains subject to applicable holds and retention before real-data operation; this decision does not silently expand privileged-route mechanics to school routes. Legal authority and institutional arrangements require external approval.

The platform administrator is authorised to inspect restricted internal security audits. Keep platform activity out of ordinary school-facing histories and dashboards, protect audit records with access controls and tamper evidence, and prohibit erasure or improper alteration; lawful disclosure and compliance access remain possible. Additional audit readers, independent oversight, retention and disclosure arrangements, MFA enrolment, lost-factor recovery, verification freshness and revocation remain open; the method is confirmed above. Preserve R2-03, R2-09, R3-03 and R3-04. These are product decisions, not implemented or legally approved safeguards.

**AN-01 Rounds C–D, future scope only.** Institution administrators and administrative staff may create, edit, archive, cancel and reopen courses/intakes; read-only staff may view authorised information only. Course codes are unique and permanently reserved within each institution, even after archival, and lock once used for enrolment. A genuinely different course with another code is a new course; other institutions may use the same code. Authorised administrative staff may merge duplicate intakes only within the same institution, course and academic year, after correcting wrong dates through the audited correction workflow. Staff preview and choose the survivor, review retained dates and affected enrolments, and preserve individual starts, all history and historical reporting. No automatic one-click undo: reversal uses audited intake restoration or creation and enrolment reassignment. Remove an accidental intake only if no student has ever been enrolled, retaining an administrative audit. Existing intake, cancellation and AN-02/AN-05 boundaries remain in force.

**Graduate Employment Tracking Round 1, future scope only.** Flag conflicting updates for authorised institution staff to review; staff select the appropriate information with reasoning while preserving originals and correction history. Never automatically prefer latest entry or silently replace genuinely newer employment information with older data. Institution administrators and administrative staff may make reasoned, protected-audit corrections; read-only users cannot edit. Updates may occur anytime without unnecessary routine approval. Actual job start may be unknown; staff may record the date the reported status was confirmed to apply, separately from received/entered date and actual start. The existing three institution roles remain; no employment-specific role is authorised. The SRA team size and expected access mix are owner-provided context, not a verified institutional agreement. Separate verification status, final UI, simultaneous current jobs and their reporting, AN-05 calculation/period details and existing privacy questions remain open.

## Owner decision — split school and privileged deletion

The owner separates **002.9C-S**, the school-staff recoverable deletion and restoration path within Task 002, from **002.9C-P**, a separate privileged-administration workstream outside prototype-only 002.10 acceptance. School-path implementation at `601d14d` requires acceptance and remaining verification; implementation, test and GitHub status remain separate. 002.10 may proceed when 002.9C-S and its required dependencies are ready and retains the existing verification requirements. It does not certify privileged administration, production security, legal holds or Gate 3.

The previously confirmed platform authority remains direct cross-school read, edit and recoverable deletion without per-action school approval. The future deletion path requires separate authorisation, MFA and secure factor recovery, explicit confirmation, the same 48-hour lifecycle, hold/retention enforcement, and restricted tamper-evident internal auditing accessible to platform administrators. Ordinary school history excludes platform activity except legally or contractually required disclosures. No impersonation, audit erasure or BHA disclosure bypass is authorised. The path remains unavailable until dependencies, design, implementation and independent verification are complete; live activation additionally requires institutional, legal, privacy and Gate 3 approval.

**Owner-confirmed hold policy:** School privacy/legal representatives control normal holds. The platform may impose temporary emergency preservation holds but cannot independently release a school-authorised hold. Holds block new deletion and final erasure; preserve protected deleted records and allow authorised in-window restoration unless the specific hold prohibits it. Deny privileged deletion if current hold status cannot be verified, and record denied actions in restricted security logs. These are product decisions, not evidence of implemented or legally approved controls. MFA enrolment/recovery, verification expiry, additional audit readers, audit retention and remaining emergency-hold operations remain open; the MFA method is confirmed above.

## Owner working-process decision — 2 December 2026

The owner authorised replacing the former instruction to read the complete master plan before every repository change with the mandatory, task-specific reading process in [master plan §0.4](<School Admin Project Master Plan.md#04-project-wide-safety-and-task-reading>) and [AGENTS.md](AGENTS.md). The full master plan and this decision history remain authoritative; agents expand reading for affected areas and unresolved concerns, and stop affected work for owner resolution when requirements conflict or cannot be established. Explicit task audits, independent reviews and release gates remain required. This changes the working process only; product scope, safety rules and the Task 003 hold are unchanged. The [brief and handoff templates](<School Admin Project Master Plan.md#246-task-brief-and-handoff-templates>) and [navigation index](<School Admin Project Master Plan.md#05-document-navigation>) support this decision. Current status remains in [§24.3](<School Admin Project Master Plan.md#243-task-002-completion-roadmap>), with detailed evidence in linked verification records.

## Owner planning decisions — 26 November 2026

**Historical chat assignments:** superseded for future work by [Workflow V2](docs/feature-development-workflow.md); Task 002 assignments remain part of its evidence.

The owner established six existing project chats and assigned their responsibilities:

| Chat | Responsibility |
|---|---|
| **Roadmap & Decisions** | Scope, sequencing, open decisions, progress tracking and handoffs |
| **Backend & API** | Django, DRF, authentication, business rules and API tests |
| **Frontend & UX** | React, navigation, forms, accessibility and browser tests |
| **Database & Migrations** | PostgreSQL, Django migrations, database constraints and schema verification |
| **Security & Tenant Isolation** | Review of school boundaries, roles, field access and privilege regressions |
| **CI & Release Verification** | CI, Docker, PostgreSQL test runs and final release evidence |

The owner fixed the Task 002 order: **2.0** Git & project safety → **2.1** database migrations → **2.2** backend stabilisation → **2.3** authentication → **2.4** frontend foundation → **2.5** student listing → **2.6** student creation → **2.7** student editing → **2.8** emergency contacts → **2.9** status, archive & history → **2.10** final verification. The [master plan, §24.3](<School Admin Project Master Plan.md#243-task-002-completion-roadmap>) holds step objectives, single lead assignments, support deliverables, gates and current evidence. Track implementation, test verification and GitHub push status separately. Keep the earlier subtask identifiers and evidence.

**Historical questions now resolved:**

- **2.8 contact removal:** The earlier brief excluded removal. The owner separately approved [48-hour contact recovery](docs/decision-log.md#emergency-contact-removal-0028), subject to a free active slot and the one-active-primary rule. Permanent erasure remains subject to approved retention.
- **2.9 history scope:** The earlier brief allowed read-only metadata and implemented changed-field names only. AD-01 and AD-10 resolve both questions. Read-only staff receive no edit history, and protected before/after history is scheduled in the 2.9A workstream.

The 2.5 pagination objective implements the already-confirmed 25/50 requirement from Section H. The verified compatibility approach uses opt-in pagination and preserves the unpaginated response for existing callers. See the [API contract](docs/backend-api-verification.md#student-listing-pagination-0025). The 2.6 objective schedules the already-confirmed system-generated school IDs from Sections A/C and preserves existing IDs.

The roadmap supersedes the earlier blanket Task 002 completion report as a planning baseline. It does not authorise code changes or alter the confirmed safety rules. Task 003 remains on hold.

### Task 002.2 closeout scope

- **002.2C — API Validation, Error Handling & Database Integrity.** The owner supplied the scope: validate requests and write fields, return safe API errors, protect database integrity and atomic saves, and verify concurrent-edit behaviour. An outdated edit returns `409 Conflict` with refresh guidance and preserves the successful save.
- **002.2D — Final Backend Regression Testing & Verification.** The owner added a final verification gate for 002.1–002.2C covering the full backend suite, PostgreSQL, isolation, API regressions, database integrity, code and dependency checks, documentation, and a local Git checkpoint. The scope was verification and closeout of existing backend functionality.

The [master plan roadmap](School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap) records the resulting checkpoints and their status.

## Architecture decisions — 30 November 2026

Source and authority: explicit product-owner instructions in the comprehensive architecture update. The numbered decisions below govern current product intent. The [master plan](School%20Admin%20Project%20Master%20Plan.md) tracks implementation and evidence. Technical proposals and live approvals retain their separate status.

The consolidation received on 30 November 2026 reaffirms Round 1 (the existing AD IDs) and confirms Rounds 2 and 3 below. Round 3 controls where wording differs. Historical answers remain evidence of earlier requirements. Follow the supersession matrix for current policy.

### Round 1 — reaffirmed architecture decisions

| ID | Confirmed outcome | Supersession and remaining conditions |
|---|---|---|
| **R1-01 / AD-01 Edit-history access** | Only own-school institution administrators and administrative staff may access student edit history. Deny read-only staff metadata, actors, timestamps, field names and values. Enforce in backend endpoints, serializers, nested data and indirect channels including exports, searches and counts. | Replaces the early read-only metadata allowance. BHA and platform-admin privileges require separately approved policy and safeguards. |
| **R1-02 / AD-02 Mandatory pagination** | Student listings always paginate in the final contract, 25 by default with only 25 or 50 selectable. Filter and scope before totals or slicing. | Replaces the early 25/default-max-50-only rule and the permanent use of the 002.5 opt-in array. Inventory consumers, migrate and verify compatibility before enforcing the new default and removing the legacy path. |
| **R1-03 / AD-03 Cross-school matching** | Discover candidates automatically. Link automatically only with exceptionally strong independently verified evidence under an approved policy. Abstain on incomplete, ambiguous or conflicting matches. All appropriately authorised BHA staff retain review, confirm, correct and unlink rights. | Supersedes unconditional manual confirmation. Weak shared identifiers or a model score alone are insufficient. Approved authoritative sources, proof and abstention policy, error analysis, synthetic validation, audit/disputes and legal/stakeholder clearance precede live activation. Never merge or overwrite school records or disclose cross-school evidence to ordinary staff. |
| **R1-04 / AD-04 Matching data** | Authorise matching-engine processing, evidence inspection by BHA staff, and BHA search/view/export separately. Additional identifiers may be processed only under an explicit matching policy. | Matching permission confers no other privilege. Minimise fields, restrict sources/candidates, audit access, enforce revocation and retention. Specific sources, grants and lawful basis remain externally gated. |
| **R1-05 / AD-05 Independent editing** | Student and contact writes normally succeed independently across distinct data. Prevent conflicting changes to the same information, guide recovery and audit the winning changes. | Supersedes any assumed shared version for all contact changes. Choose and document conflict granularity and API/UX after inspecting the current student version and contact model. Prove independence and overlap rejection on PostgreSQL with role, archive and school restrictions. |
| **R1-06 / AD-06 Archive restoration** | 002.9B follows 002.9A. Own-school institution administrators and administrative staff restore an archived record with explicit Active/Completed/Withdrawn choice, original ID, audited change and concurrency protection. | Replaces the unscheduled restoration gap. Archive remains separate from deletion. |
| **R1-07 / AD-07 Recoverable student deletion** | School administrators and administrative staff can delete without separate approval. Hide immediately from ordinary school and BHA access. Recover the whole record and its relationships with the same ID within 48 hours. Audit both operations and prevent reissue. | Originally scheduled as one 002.9C; the later owner split keeps 002.9C-S in Task 002 and places 002.9C-P outside prototype 2.10. Deny read-only and expired recovery; permanent erasure follows approved retention, holds and backup/audit obligations. The separate contact recovery policy is unchanged. |
| **R1-08 / AD-08 Maintenance windows** | Short scheduled maintenance is acceptable for incompatible upgrades. Notify, drain and fence writes, protect unsaved work, verify backups, retire incompatible versions, verify after migration and rehearse rollback/recovery. | Replaces any implied uninterrupted-upgrade requirement. Compatible releases still minimise downtime. |
| **R1-09 / AD-09 BHA export monitoring** | Keep single-export approval at **150 or more eligible student records**. Monitor rolling 24-hour cumulative export activity per BHA user or authorised API principal, assess overlaps and repeat requests/downloads, log events and alert BHA admins to suspicious patterns. | Adds monitoring, alerts and suitable rate limits. No cumulative 150-record approval gate. Detection rules and alert thresholds remain later governance design. |
| **R1-10 / AD-10 Protected audit** | Record meaningful student/contact changes with actor, school, record, time, operation, changed fields, prior/new values and relevant outcome/version. Protect evidence with controlled read access, tamper resistance or evidence, encryption, access logging, retention and legal holds. Valid current-version no-op student writes leave the version unchanged and emit no change event. | Supersedes changed-field-only as the target and existing no-op update behaviour. Preserve historical metadata without inventing values. Security/access events are separate. Manual reapplication is a fresh validated, audited edit. Never log credentials. |

### Round 2 — confirmed refinements

| ID | Owner decision and boundary |
|---|---|
| **R2-01** | A universal trusted identifier is optional. Closely matching information may contribute evidence. R3-01 requires independently validated exceptional evidence for automatic verification. No approved numerical threshold. |
| **R2-02** | A conflicting automatic result goes to human review. Preserve the BHA human decision, rationale and history. Never automatically reverse, relink or overwrite it. |
| **R2-03** | The platform administrator may directly read, edit and recoverably delete across the four schools through a distinct privileged path with mandatory MFA, authorisation, audit and lawful holds. School approval and break-glass-only access are not requirements. No authority to impersonate, erase audit or bypass BHA disclosure. Live approval remains open. |
| **R2-04** | Authorised institution staff can reactivate Completed or Withdrawn students to Active with a required reason and audit. Preserve other approved transitions. |
| **R2-05** | An in-window student deletion restore reinstates the complete record, original ID, appropriate relationships, exact prior status and prior archived state. Archive restoration is a separate status-choice workflow. |
| **R2-06** | A pending public submission may be corrected with a protected, unpredictable, expiring, revocable link delivered to the applicant. Reject replay, out-of-scope use and corrections after approval; changes go to staff review. Duration remains a design parameter. |
| **R2-07** | An unchanged contact edit creates no change event and does not increment a future version. Separate security/access events and preserve validation/concurrency protections. |
| **R2-08** | Measure total exported rows, distinct records, repeated downloads and failed attempts by human/API principal and timestamp in rolling 24-hour windows. Track overlaps and alert BHA administrators; keep single-export approval unchanged. |
| **R2-09** | Platform-owner access events go only to restricted internal security logs, absent from ordinary school-facing history. Preserve permitted institution staff/BHA histories and compulsory compliance, regulatory, contractual or data-subject access. Live acceptability is a governance dependency. |
| **R2-10** | A dedicated table/card switcher follows 002.10 and precedes the School Workflow Gate. Both views share server scope, pagination, search and filters. |

### Round 3 — controlling policy

| ID | Owner decision and boundary |
|---|---|
| **R3-01** | Automatically verify/link only exceptionally strong, independently validated evidence. Multiple correlated attributes and model scores alone yield suggestions. Distinguish unmatched, possible, candidate group if useful, auto-verified, human-confirmed, rejected/disputed and corrected/unlinked. Keep live auto-link disabled until evidence, risk, stakeholder and legal gates are met; a universal ID is not required. |
| **R3-02** | Audit every auto-link and expose authorised oversight in a BHA review dashboard. Queue conflicts, unusual matches and weak evidence. Preserve versioned history and dominant human decisions; support authorised correction/unlink without altering school records. |
| **R3-03** | Platform deletion uses the same 48-hour recoverable student lifecycle: MFA, explicit confirmation, detailed tamper-evident audit, immediate ordinary school/BHA hiding, original-ID/state restoration and legal-hold/retention enforcement. |
| **R3-04** | Internal-only platform access logging is confirmed. No school-facing platform access dashboard. Restricted compliance access and compulsory disclosure remain possible; legal/contractual acceptance is a live gate. |
| **R3-05** | Public registration requires email to deliver a secure expiring correction link. No account. Include age-aware notices and email verification safeguards. Staff-created/import email remains institution-configurable. Transactional correction email is an exception to routine in-app-only notifications. |
| **R3-06** | Use whole-profile optimistic versioning. Any stale profile edit, even to different profile fields, requires review and explicit retry; no auto-merge. Contacts remain independent of unrelated profile edits and reject genuine same-contact conflicts. |

### Supersession matrix

| Conflict / historical wording | Active rule | Affected documents / delivery |
|---|---|---|
| A. Manual BHA confirmation for every link | R1-03, R2-02 and R3-01/02 permit gated auto-link and preserve human priority. | Master §9.5, Gate 2 and matching/oversight slices. |
| B. Close personal matches without universal ID might be treated as verified | R2-01 and R3-01 require independent validation; otherwise suggestion. | Master §§9.5, 27 and 28; proof/abstention tests. |
| C. Platform read only; edit/delete undefined | R2-03 and R3-03 confirm direct edit and guarded recoverable deletion alongside read. | Master §§8, 9.4 and 24.3; 9C privileged path with Gate 3 safeguards. |
| D. General school-visible access history | R2-09 and R3-04 exclude operator access from school views while preserving legally required disclosure. | Master §§8, 9.8 and Gate 3; separate internal logs. |
| E. Institution-optional email and in-app-only notifications | R2-06 and R3-05 require email and enable scoped transactional correction mail for public registration only. | Master §9.1, Gate 1 and intake roadmap. |
| F. Completed/Withdrawn cannot reactivate in current code | R2-04 adds versioned, reasoned and audited reactivation for school writers. | Master §9.4 and 9A.2. |
| G. Read-only metadata allowance | R1-01 denies all edit history to readers. | Master §8 and 9A.1; API inventory records baseline gap. |
| H. Field names only and spurious no-op events | R1-10 and R2-07 require protected changes and no-op suppression for students and contacts. | Master §§9.3, 9.8 and 24.3; no-op and tamper evidence. |
| I. Archive restore and deletion recovery treated alike | R1-06/07, R2-05 and R3-03 require explicit archive status choice and exact prior state on deletion recovery. | Master §9.4 and 9B/9C; archived-then-deleted test. |
| J. Same-field conflict wording could imply automatic profile merging | R1-05 and R3-06 distinguish whole-profile versions from independent contact writes. | Master §9.3 and 2.10-C; PostgreSQL contention evidence. |
| K. Unlimited legacy list and table/card grouped with general UI work | R1-02 requires 25/50 after cutover; R2-10 adds a post-2.10 pre-Gate-1 switcher. | Master §§24.3, 27 and 28. |

## Fixed boundaries (unchanged)

- Exactly four prospective educational tenants: **BRS, SRA, NHC and The National Stud**. **BHA is an oversight/authorised consumer**, never a school tenant.
- Current MVP is student record management only. No courses, enrolments or analytics in current work; those three are separately approved future scope only under the owner decision above. No timetables, attendance, assessments, qualifications, placements, finance, student accounts, first-version documents, or uncontrolled external integrations are authorised by that future-scope approval.
- Independent institution records; BHA identity linking does not change school ownership and school staff must not gain other institutions' records.
- Development/test data fictional; no real student PII without formal approval, legal arrangements, privacy review and security controls.
- System is not currently contracted to the schools or BHA; do not claim that it is.
- One development environment currently. Real-data deployment requires properly isolated production environment and tested operations.
- The shared React/TypeScript + Django REST Framework + PostgreSQL modular-monolith architecture is the current existing implementation direction, subject to inspection; don't rewrite functioning Task 001/002 code merely because the plan is revised.

## Stakeholder- or evidence-dependent decisions still open

| Topic | Who must confirm | Safe current rule |
|---|---|---|
| Each institution's actual Microsoft/Google SSO tenant and technical configuration | Each school / IT | Keep demo login; invite-only authorisation design |
| Real mandatory fields, custom fields, exact incoming formats and recent-history cutoff | Each school | Legal name + DOB minimum; fictional configs/records |
| Data retention, erasure obligations, lawful holds and child privacy details | Each school / privacy and legal | Do not irreversibly erase protected live data on an invented schedule |
| Formal BHA data sharing purposes, lawful basis, baseline field approval and per-field/search/export grants | Schools + BHA / data protection leads | No real-data sharing until agreement; synthetic sample grants only |
| Contractual acceptability and governance of unrestricted platform-admin PII access | Schools / BHA / legal | Can design feature with MFA/audit; no inference of lawful live access |
| BHA systems, auth/client requirements, and actual API contract | BHA IT | Document and mock only |
| Evidence criteria, training, dispute escalation and official procedures for BHA identity confirmation | BHA + schools | Manual authorised BHA review, no automatic merge |
| UK-region production vendor, uptime commitments, backup/recovery guarantees, DPA/subprocessors, commercial contract and pilot choice | Product owner + prospective customers | One fictional-data dev environment, aspirational operations targets |
| Exact technical implementation state and test evidence of Tasks 001/002 | Repository audit by developer/Codex | Do not claim code changes are already present or absent without inspection |
| Legal and contractual acceptance of privileged cross-school read/edit/recoverable deletion and internal-only access logs, and who independently reviews them | Schools / legal, privacy and security | Product powers are confirmed in R2-03 and R3-03/04. Require scoped MFA, protected audit, lawful preservation and external clearance before live use. |
| Public correction link expiry, delivery failure/reissue and email verification design | Engineering and privacy/security; schools for workflow validation | Email is required for public registration only. Propose a tested expiry and safe reissue/revocation policy without setting unapproved durations. |

## Engineering notes, not new owner decisions

- Retain separate `archived_at` and `deleted_at`; a 48-hour deletion grace period is distinct from archival and from 30-day backup retention.
- Enforce field hiding, tenant scoping, BHA grants and platform exceptions in backend policy checks; hiding a React component is insufficient.
- Use optimistic concurrency on edits and identity decisions; atomic student saves, idempotent import/background jobs and concurrency-safe student IDs.
- Keep exports private, grant-filtered, logged and expiring after 24 hours. A 150-row BHA export additionally needs administrator approval.
- Use authenticated HTTPS, CSRF-safe browser sessions, provider identity verification, MFA for administrators, secrets management, privacy notices and periodic backup restoration tests before production.
- Keep audit evidence access-controlled, append-only/tamper-evident; an administrator's elevated data access does not authorise removing their own audit trail.

**End of authoritative discovery register. No Task 003 implementation has been requested.**
