# Horseracing School Admin Project — AN-01: Course Structure & Intake Management

**Status:** Owner-confirmed future planning decisions; technical details remain open
**Scope:** Future Courses & Analytics module only
**Implementation:** Not authorised

> **Latest owner-approved planning update:** [Rounds A and B and AN-02 Rounds 7–9](future-an-planning-rounds-a-b-7-9.md) approve a dedicated Courses & Intakes administration page, superseding the earlier prohibition on one. Ordinary enrolments remain in the student-record workflow, with backend-assisted matching. For Not Started students, planned intake dates suggest provisional academic year; where no suitable intake exists, suggest creating one subject to staff confirmation. The selected intake determines final grouping. Unstarted intakes adopt a renamed course's new name; started intakes retain historical names. Cancellation is previewed and staff-confirmed; reopening does not automatically reactivate everyone. See the latest decisions for full rules. [AN-02](future-an-02-enrolment-progress.md) owns enrolment details; AN-05 owns detailed analytics. No development, existing-roadmap change or Task 003 is authorised.

## 1. Purpose

Allow schools to create and manage courses that may run multiple times, while preserving accurate historical student information.

The system must be straightforward for non-technical school staff.

## 2. Courses and Intakes

### Courses

A course is the main, reusable definition of a programme.

It contains:

- Course name
- Course code
- Course type
- Supported school-specific additional fields

Each course belongs to one institution.

**Course codes must be unique within an institution. Different institutions may use the same course code. Each course remains institution-owned and strictly isolated from other institutions.**

**Owner-confirmed Rounds C–D:** Institution administrators and administrative staff may create, edit, archive, cancel and reopen courses and intakes; read-only staff may view authorised information but cannot modify it. Once used for an enrolment, a course code is locked, and codes remain permanently reserved within the institution even after archive. A genuinely different course needing another code is created as a new course. See the [authoritative decisions](../School%20Admin%20Project%20Decisions.md#owner-decisions--7-december-2026).

Authorised administrative staff may merge duplicate intakes only within the same institution, course and academic year. First correct wrong dates through the audited correction workflow. Preview the merge, choose the survivor, review retained dates and affected enrolments, and preserve individual student starts, all enrolment/intake/audit history and historical reporting. There is no automatic one-click undo; reversal requires restoring or creating an appropriate intake and reassigning enrolments through audited corrections. An accidental intake may be removed only if no student has ever been enrolled, retaining an administrative audit; being currently empty is insufficient.

The confirmed AN-02 same-date grouping rule remains in force. An exception for genuinely distinct cohorts on identical dates is [proposed only](../School%20Admin%20Project%20Decisions.md#c-identical-date-intakes) and requires owner approval; confirmed duplicate-merge rules remain unchanged.

### Intakes

An intake represents a particular delivery of a course.

For example:

- Course: Stable Staff Foundation — `SSF-001`
- January 2027 intake
- September 2027 intake

One course can have multiple intakes in the same year or across different years.

Each intake has:

- A unique, automatically generated identifier
- Start date
- End date
- Academic year
- Final-results date
- Its own student enrolments

Staff must not have to generate intake identifiers manually.

## 3. Academic Years

Academic years run from **1 August to 31 July**.

Each intake belongs to the academic year in which it starts.

For example:

- Starts 15 July 2027 → 2026/27
- Starts 10 September 2027 → 2027/28

The system calculates the academic year automatically from the intake's start date.

## 4. Student Enrolments

Each student's participation in an intake has a separate enrolment record.

Rules:

- Students may take the same course multiple times.
- Each attempt has its own enrolment.
- Earlier attempts must never be overwritten.
- A student who registers but never starts is recorded as **Not Started**.
- Not Started enrolments are excluded from completion and withdrawal rate calculations.
- Actual student start dates must be recorded accurately.
- Student enrolment states must remain separate from the existing main HSRMS student-record lifecycle.

Detailed enrolment workflows will be designed in AN-02.

## 5. Changing Course Names

When a course is renamed:

- The main course name is updated.
- Intakes with no student who has actually started use the new name.
- Intakes with at least one student who has actually started retain their original course name for historical reporting.
- Existing student histories and previously published reports must not be silently rewritten.

Latest Round A clarifies that every intake where no student has actually started adopts the new name, including an already-created intake; preserve previous names in audit history.

This must work without staff having to create duplicate courses.

## 6. Changing Intake Dates

### Before any student starts

Authorised staff can edit intake dates using a normal editing screen.

### After at least one student starts

All authorised institution staff **except read-only staff** can correct intake dates.

They must provide a short explanation.

The system must:

- Preserve the original dates.
- Record the new dates.
- Record who made the correction and when.
- Preserve the correction reason.
- Recalculate the academic year when the corrected start date changes it.
- Update applicable current calculations without overwriting previously published report versions.

No separate approval workflow is required for these corrections.

Read-only staff cannot make corrections.

## 7. Cancelling Intakes

### Before anyone starts

Staff can mark an intake **Cancelled**.

The intake remains in the system, but its students are excluded from completion and withdrawal calculations because nobody started.

### After students have started

Staff can still cancel the intake.

The system must:

- Preserve the intake and its history.
- Preserve already completed enrolments.
- Automatically mark students who started and were still studying as **Course Cancelled**, not Withdrawn.
- Preserve other previously recorded outcomes, including withdrawals and transfers.
- Keep everyone who actually started in the relevant reporting population.
- Display the cancellation outcome separately so that reports are not misleading.

Latest owner decision: authorised staff preview affected students and proposed changes, then confirm once. Eligible students who never started receive **Intake Cancelled (Not Started)**; eligible students who started and are still studying receive **Course Cancelled**. Preserve Completed, Withdrawn and Transferred outcomes and audit all changes and previous values. Exclude Intake Cancelled (Not Started) from started-enrolment denominators. Staff may reopen a cancelled intake; preserve cancellation and reopening events, let staff review resumptions, and do not automatically make everyone Active. AN-05 owns detailed reporting definitions.

A cancelled intake must not automatically mark its students as having withdrawn from the course or the institution.

## 8. Archiving Courses

Staff can archive a course when the school stops offering it.

Archiving:

- Prevents creation of new intakes.
- Does not interrupt existing intakes.
- Preserves previous enrolments, course information and reports.
- Does not delete student history.

The course can be restored by authorised staff, after which new intakes may be created again.

Archiving a course and cancelling an intake are separate actions.

## 9. Simple Staff Experience

The standard workflow should be:

1. Enter course information through the student record, choosing an existing course or creating one.
2. Enter relevant dates; the system suggests or creates an internal intake and reuses its common dates.
3. Choose an appropriate intake only when necessary, including when overlapping matches are ambiguous.

The separate Courses & Intakes administration page is also available for course and intake management; it does not replace the ordinary student-record workflow.

The system handles:

- Intake identifier generation.
- Academic-year calculation.
- Record preservation.
- Reporting consistency.
- History tracking.

Complicated corrections and exceptional cases should appear only when relevant.

Use familiar language, clear confirmation messages and straightforward forms.

## 10. Security and Boundaries

- Schools manage only their own courses and intakes.
- Course codes must be unique within each institution, but may be reused by different institutions. Course-code validation and access must be institution-scoped, preventing cross-school data exposure.
- Read-only staff cannot change course or intake information.
- Corrections must preserve relevant audit history.
- Existing student-record permissions and lifecycle rules remain unchanged.
- No additional BHA access is authorised.
- Development and testing must use fictional data.

## 11. Acceptance Criteria

AN-01 can be considered functionally complete when the following future tests pass:

- [ ] A school can create a course with a code that is unique within its own institution.
- [ ] A duplicate course code within the same school is rejected safely.
- [ ] The same course can have multiple intakes in one academic year.
- [ ] Every intake receives a unique system-generated identifier.
- [ ] Intake dates correctly determine the academic year.
- [ ] A student can retake a course without overwriting earlier enrolments.
- [ ] Students who never started are excluded from completion and withdrawal calculations.
- [ ] Renaming a course preserves historical intake names.
- [ ] Authorised staff can correct intake dates after students start by providing a reason.
- [ ] Read-only staff cannot modify intake dates.
- [ ] Cancelling an unstarted intake preserves the record without affecting completion or withdrawal denominators.
- [ ] Cancelling a started intake preserves completions and correctly distinguishes Course Cancelled from Withdrawn.
- [ ] Archiving a course prevents new intakes without interrupting existing ones.
- [ ] Course and intake actions cannot expose or modify another school's data.
- [ ] Existing HSRMS student records, permissions and histories remain intact.
- [ ] Two different schools can use the same course code without conflicts or exposure of each other's course information.

## 12. Remaining Implementation Details

These are not blockers to understanding AN-01, but must be resolved during technical design:

- Exact generated intake-identifier format.
- Additional course-field configuration and editing rules.
- The detailed interface for reopening an intake, within the confirmed Round B safeguards.
- The detailed treatment of cancelled intakes in final published KPI reports.
- Backend data model, API contracts, and migration strategy.

These details must not be silently treated as owner-approved requirements.

## 13. Development Boundary

AN-01 is a future planning specification.

It does not authorise application development, database changes, additions to the existing roadmap, or the start of Task 003.
