# Horseracing School Admin Project — Roadmap & Decisions Handoff
## AN-02: Student Enrolments & Course Progress

**Purpose:** Synchronise all newly confirmed planning decisions from AN-02 Rounds 1–6, including subsequent corrections to AN-01's proposed staff workflow.

**Status:** Future-module planning only. No implementation authorised.

> **Owner authorisation for this record:** The owner subsequently instructed Roadmap & Decisions to incorporate the supplied decisions into project documentation. The historical instruction below against documentation changes applied before that authorisation. This record confirms planning decisions only; it does not authorise code, database changes, implementation tasks or changes to the current development roadmap. Earlier AN-01 material is reconciled in [AN-01](future-an-01-course-intakes.md). Enrolment implementation and verification belong to AN-02; analytics calculations and verification belong to AN-05.

> **Supersession notice:** [Rounds A and B and AN-02 Rounds 7–9](future-an-planning-rounds-a-b-7-9.md) supersede this historical handoff wherever they conflict. A dedicated Courses & Intakes administration page is approved; provisional grouping, no-suitable-intake handling and same-attempt withdrawal reporting are resolved as described there. Rounds 7–9 are confirmed, including Round 9 Question 3 Option A. Historical statements below describing these points as prohibited, unanswered or unresolved are preserved for traceability, not current policy.

This handoff follows the previous AN-01 Course Structure & Intake Management handoff.

Please consolidate these decisions into the project's planning record, reconcile them with AN-01 and the proposed Student Retention & Performance Analytics specification, and identify any outstanding contradictions.

**Do not modify code, project files, documentation, or the development roadmap without separate explicit authorisation.** Do not begin AN-02 implementation, resume Task 003, or change the existing student-record MVP.

---

# 1. Primary design objective

The system must remain straightforward for nontechnical administrative staff at institutions such as the Scottish Racing Academy (SRA).

The future workflow should resemble a familiar Excel student-record system.

Staff should manage:

- Student information.
- Courses and relevant course dates.
- Course status and progression.
- Withdrawals, transfers and completions.
- Necessary corrections.

The backend should manage:

- Course and intake relationships.
- Enrolment records and historical attempts.
- Academic-year grouping.
- Relationships between transfers and subsequent attempts.
- Audit history.
- Data needed for future analytics.

**Historical wording superseded by Round A:** A dedicated Courses & Intakes administration page is now approved; ordinary student enrolments remain in the student-record workflow. There must be no attendance-management system and no additional user-facing Enrolment ID.

Staff use the existing permanent, institution-prefixed HSRMS Student ID, such as `SRA-0001`.

Internal database identifiers may be used as necessary without exposing them to ordinary staff.

# 2. SRA Excel structure used as a workflow reference

During my internship at SRA, the student-management Excel system included the following fields:

- Student Key
- ID
- First Name
- Surname
- Date of Birth
- Sex
- NI_Number
- Email Address
- Mobile Number
- Postcode
- Academic Year
- Course
- Course Code
- GAN/Qualification Code
- Level (Course Level)
- Course Status
- Course Start Date
- Expected End Date
- Actual End Date
- Learning Site
- Destination
- All Data Recieved

These fields inform the future staff-facing interface.

Important clarifications:

- The old Excel Student Key was an initials-based identifier, such as `AA-001`.
- The old Excel ID represented an enrolment identifier.
- The future HSRMS interface does not need to replicate either identifier as an additional automatically generated visible ID.
- The existing HSRMS Student ID is sufficient for ordinary staff.
- Multiple course attempts must remain separately identifiable internally.
- GAN/Qualification Code and Course Level may be stored as course metadata; this does not authorise a qualification-management module.
- The meaning and workflow of All Data Recieved remain to be confirmed.
- National Insurance numbers require a demonstrated need, restricted access and appropriate privacy safeguards before inclusion.
- Existing institution-specific fields should be configurable rather than imposed unnecessarily on every school.

# 3. Automatic course intake management

## Confirmed decisions

When staff add course information to a student record, the backend should automatically identify and suggest an appropriate existing intake or create the required internal intake record.

The matching process should consider:

1. The institution.
2. The course.
3. The relevant academic year.
4. The overall course period.
5. Existing appropriate intakes.

Individual students can begin a course on different dates while belonging to the same intake.

**A different actual start date does not automatically mean a different intake.**

Common intake/course dates are entered once and reused when further students join.

When two existing intakes overlap and automatic matching is ambiguous, the student form should offer a straightforward choice between appropriate intakes.

**Superseded:** Round A approves a separate Courses & Intakes administration page alongside the ordinary student-record workflow.

If two groups of the same course run on identical dates, group them into one intake for simplicity.

This remains the confirmed rule. A possible exception for genuinely distinct cohorts is [proposed, not approved](../School%20Admin%20Project%20Decisions.md#c-identical-date-intakes).

Preserve AN-01's approved rules concerning independent course definitions, school-local unique course codes, multiple intakes, historical preservation, cancellations and archival.

## Update to AN-01's proposed interface

AN-01 previously described a more explicit intake-creation workflow.

The confirmed AN-02 direction supersedes that proposed user experience:

- Staff enter course details through the student-record workflow.
- Intakes are managed behind the scenes.
- Staff only choose an intake directly when necessary.

Do not remove the underlying intake data model.

# 4. Academic-year rules — latest correction

**This section supersedes the previous AN-02 answer that always assigned late starters to the academic year of an existing earlier intake.**

The academic year runs from 1 August to 31 July.

For automatic grouping of a newly started student:

- Use the student's actual start date to determine the default academic-year grouping.
- Suggest or reuse a suitable intake in that academic year.
- Allow staff to manually select another appropriate intake, including an earlier academic year's intake.
- Preserve the student's actual start date even when a different intake is manually selected.

Example:

An SRA course intake begins in July 2027, belonging to academic year 2026/27.

James actually begins on 5 August 2027.

By default, his new course entry should be grouped under academic year 2027/28.

However, if staff intentionally assign James to the existing July intake, his course entry belongs to that intake and therefore to academic year 2026/27.

His actual start date remains 5 August 2027.

**An intake itself must have one consistent academic year.** Its academic year remains determined by the intake's overall start date.

Distinguish between the academic year initially suggested for a student and the academic year of the intake ultimately selected.

**Historical unresolved point, now resolved by Round A:** Use the planned intake date for provisional grouping; if no suitable intake exists, suggest creating one subject to staff confirmation. See the [latest decisions](future-an-planning-rounds-a-b-7-9.md).

# 5. Student course status and actual start dates

Staff exclusively control course-status changes.

The system must not automatically change a student's Course Status to Active when the scheduled course start date arrives.

A student should be marked Active only once staff establish that they actually started the course.

Staff can record an individual actual start date, including a later date when a student joins after the intake begins.

This is administrative course-record management, not attendance tracking.

There must be no daily attendance registers, session check-ins, lesson attendance calculations or additional attendance-confirmation system.

If a student was incorrectly marked Active but never started:

- Authorised staff correct the status to Not Started.
- Current calculations must no longer count the student as having started.
- Preserve the correction in audit history.

Course Status must remain separate from the overall HSRMS student-record status.

A student transferring, withdrawing or completing one course must not automatically change the status of their entire student identity record.

A student's started/not-started history must also remain distinguishable from their current course status. Completed and Transferred students may still need to count as having started.

# 6. Course enrolments and identifiers

A student can attend several courses or make several attempts at the same course.

Use:

- One existing student identity and HSRMS Student ID.
- Separate internal enrolment records for distinct course attempts.
- Preserved history for previous attempts.
- No additional visible enrolment identifier.

New course attempts must not automatically create duplicate main student identities.

The interface must make relevant course attempts accessible without exposing database complexity.

# 7. Course cancellations before starting

Previously confirmed AN-02 decision:

When a student cancels their place before actually starting, preserve the enrolment as **Cancelled Before Start**.

Exclude that enrolment from started-enrolment denominators for completion and withdrawal calculations.

This is distinct from:

- Not Started.
- Withdrawn after starting.
- Transferred before starting.
- Course Cancelled because the institution cancels a running intake.

**Confirmed / resolved — institution cancellation before this student started:** Use **Intake Cancelled (Not Started)**, distinct from Not Started (place pending) and Cancelled Before Start (the individual's place cancelled independently of an institution-wide cancellation). Exclude it from started-enrolment denominators. When staff cancel an intake, preview proposed changes and confirm once: eligible students who never started receive this status; those who started and are still studying receive Course Cancelled. Keep Completed, Withdrawn and Transferred outcomes unchanged, and preserve all changes and previous values in audit history. Course Cancelled is distinct from Withdrawn. On reopening, preserve cancellation history and have staff review resumptions; never automatically restore everyone to Active. AN-05 owns detailed analytics and reporting definitions.

These categories must not be merged in a way that misrepresents outcomes.

# 8. Withdrawals

Staff should be able to select Withdrawn as a course status.

The interface requires:

- Actual withdrawal date.
- Optional withdrawal reason.
- Explicit Save Changes.
- Automatic audit history.

If staff learn about a withdrawal after the event, they record the actual date the student withdrew, rather than assuming that the entry date was the withdrawal date.

Withdrawals after starting count in the withdrawal rate.

Do not automatically classify transfers as withdrawals.

# 9. Transfers between courses or intakes

When a student transfers:

1. Preserve the original course enrolment.
2. Mark the original entry as Transferred.
3. Create the destination enrolment under the same HSRMS Student ID.
4. Set the new enrolment to Not Started initially.
5. Staff change it to Active when the student actually begins.

A transfer before the student ever started the original course is still recorded as Transferred, but that original enrolment must be excluded from started-enrolment denominators.

A transfer after starting remains in the original course's started-enrolment denominator.

Preserve the relationship between the original and destination enrolments.

# 10. Resuming after withdrawal

Staff must be able to choose between:

**Option A — Resume previous attempt**

Use this when the same course attempt is genuinely continuing.

- Preserve the original actual start date.
- Record an additional resume date.
- Preserve the previous withdrawal event and its details.
- Continue using the same underlying enrolment.
- Do not create a second started-enrolment count.
- Allow staff to set the appropriate current course status.

**Option B — Create new attempt**

Use this when the student is undertaking a genuinely separate attempt.

- Preserve the earlier withdrawn course history.
- Create a new internal enrolment.
- Retain the same HSRMS Student ID.
- Apply the normal new-attempt and intake rules.

The staff interface should present these as two simple choices with brief explanations.

The system must distinguish a genuine resumption or new attempt from correcting an incorrectly recorded withdrawal.

# 11. Corrections to course results

Authorised institution staff may directly correct an incorrectly recorded course result.

For example, when a student was marked Withdrawn by mistake instead of Completed.

Requirements:

- Staff select the correct result.
- Staff provide a brief correction reason.
- The system records the actor, timestamp, previous values and new values.
- No routine institution-administrator approval is required for every correction.
- Explicit Save Changes remains mandatory.
- Existing concurrent-edit safeguards continue to apply.

Corrections may update current analytics, but previously published report versions must remain available.

This does not authorise bypassing the institution's existing role or field permissions.

# 12. Course completion

Preserve the earlier AN-02 decisions:

- Staff explicitly confirm successful course completion.
- Staff record actual completion/end dates.
- Completion can be recorded individually or in a bulk workflow.
- The system must not automatically mark a course Completed just because its expected end date has passed.

Bulk completion confirmation has been agreed in principle, but the complete set of permitted bulk actions and their detailed user experience remain unresolved.

# 13. Paused enrolments

Preserve the earlier AN-02 decision:

- A paused student can resume the same enrolment.
- Their existing course history and original dates remain preserved.
- Pause and resumption must not silently create an additional course attempt.

Further user-interface details may be confirmed later.

# 14. Analytics accuracy

The future analytics specification distinguishes:

- Course Completion Rate.
- Withdrawal Rate.
- Industry Retention Rate.

The course metrics depend on started enrolments, not merely a student's current visible status.

The backend must correctly handle:

- Students who never started.
- Late starters.
- Pre-start transfers.
- Post-start transfers.
- Withdrawals.
- Resumed attempts.
- Genuine new course attempts.
- Staff corrections.
- Cancelled intakes.

Previously published reports remain preserved when records are corrected or later updated.

**Updated by Round B:** The main Withdrawal Rate uses the latest course outcome for each relevant started enrolment. A withdrawn student who resumes the same attempt and subsequently completes is not currently Withdrawn; retain the historical withdrawal separately without adding an attempt. AN-05 owns detailed formulas and reporting-period behaviour.

# 15. Staff-facing interface — next discovery stage

The preferred direction remains a simple Excel-style student-record table.

**Historical status:** Round 7 was unanswered in this handoff. It and Rounds 8–9 are now confirmed in the [latest planning decisions](future-an-planning-rounds-a-b-7-9.md).

The following were open at the time of this handoff and were subsequently resolved to the extent described in the latest planning rounds:

1. Whether to show one row per student with expandable course history, or one row per course attempt.
2. Whether to support inline cell editing, a dedicated edit panel, or both.
3. Which additional bulk actions to support beyond the agreed ability to confirm course completions in bulk.
4. Whether essential columns appear by default with staff-selected additional columns, or all fields are displayed with horizontal scrolling.

The historical questions below are resolved only to the extent specified in the latest handoff; do not infer additional decisions.

Additional related questions may be needed concerning table filtering, editable fields, sensitive columns and validation.

# 16. Boundaries that must remain unchanged

This remains a future Courses, Student Enrolments and Analytics planning exercise.

It does not authorise:

- Changes to the current MVP.
- Changes to Task 002.
- Resuming Task 003.
- Production deployment.
- Use of actual SRA or other institutional student data.
- Attendance management.
- Qualification management.
- Student accounts.
- Changes to the existing BHA sharing permissions.
- Automatic sharing of analytics or graduate-employment data with BHA.

No school or BHA adoption, access agreement or integration should be implied.

Existing institution isolation, role permissions, protected audit history and security requirements continue to apply.

# 17. Requested actions from Roadmap & Decisions

Please:

1. Acknowledge and consolidate AN-02 Rounds 1–6 as planning decisions.
2. Apply the latest academic-year correction and explicitly supersede earlier conflicting wording.
3. Identify which AN-01 staff workflow descriptions need revision because intake management is now backend-driven.
4. Check compatibility with the existing Course Structure, Student Retention & Performance Analytics and core HSRMS specifications.
5. Separate confirmed decisions from assumptions, recommendations and unresolved matters.
6. Identify any remaining requirements that could cause incorrect enrolment grouping, status handling or analytics.
7. Prepare a concise proposed update to the future-module planning specifications and decision log for my review.
8. Keep the existing development roadmap and implementation priorities unchanged unless I explicitly approve a change.
9. Mark AN-02 Round 7 as the next active discovery stage, not completed.

Do not generate implementation tasks or start coding from this handoff.

**The objective is to synchronise our planning accurately while keeping the current HSRMS development work completely separate.**
