# Horseracing School Admin Project — Roadmap & Decisions Handoff
## Future Courses, Enrolments & Analytics — Planning Consolidation

**Scope:** Confirmed Rounds A and B, plus AN-02 Rounds 7–9.

**Status:** Planning decisions confirmed by project owner. No development authorisation.

**Pending interpretation:** An exception for distinct cohorts with identical dates is [proposed only](../School%20Admin%20Project%20Decisions.md#c-identical-date-intakes); the existing same-date grouping rule continues unless the owner approves a change. The separate confirmed merge safeguards remain unchanged.

This handoff supplements the previous AN-01 and AN-02 Rounds 1–6 handoff. Preserve all previously confirmed decisions unless explicitly superseded below.

### 1. AN-01 — Courses & Intakes Administration (Round A)

**Dedicated administration page**

- A separate Courses & Intakes administration page is now approved for the future module.
- This supersedes the earlier restriction against a dedicated intake-management screen.
- Staff continue managing ordinary student enrolments through student records.
- Backend-assisted intake matching and grouping remain in place.

**Provisional grouping**

- For Not Started students without an actual start date, use the planned intake date to determine provisional academic-year grouping.
- When no suitable intake exists, suggest creating a new intake, subject to staff confirmation.
- Actual student start dates determine default academic-year suggestions once available.
- Staff may select a different intake manually.
- The selected intake determines final academic-year grouping.
- Never silently override an intake deliberately selected by staff.

**Course renaming**

- All intakes where no student has actually started adopt a newly renamed course name.
- Preserve previous course names in audit history.
- Intakes where students have already started retain their historical course names.

### 2. AN-01 / AN-05 — Analytics & Cancellation (Round B)

**Withdrawal reporting**

- AN-05's main Withdrawal Rate uses the latest course outcome for each relevant started enrolment.
- A student who withdrew, resumed the same attempt and subsequently completed is not classified as currently Withdrawn.
- Historical withdrawal events remain preserved and separately reportable.
- Resuming the same attempt must not create an additional attempt or started-enrolment count.
- Previously published reports remain available.
- AN-05 owns detailed metric definitions, calculation rules and reporting-period behaviour.

**Cancelling a started intake**

- Staff initiate the intake cancellation.
- The system previews affected students and proposed resulting statuses.
- Staff confirm once.
- The backend applies the authorised changes automatically.
- Eligible in-progress enrolments become Course Cancelled, not Withdrawn.
- Previously Completed, Withdrawn and Transferred outcomes remain preserved.
- Students who never started must not enter started-enrolment calculations.
- Record the cancellation and resulting changes in audit history.

**Reversing an intake cancellation**

- Staff may reopen a cancelled intake.
- Preserve the original cancellation and reopening events.
- Staff review which students should resume.
- Do not automatically restore every affected student to Active.
- Preserve independent student decisions, subsequent transfers and other historical changes.

**Confirmed / resolved by the subsequent owner decision:** Use **Intake Cancelled (Not Started)** for eligible students who have not actually started when their institution cancels the intake. Exclude this status from started-enrolment denominators. It differs from Not Started (still pending) and Cancelled Before Start (individual cancellation independent of intake cancellation). Staff preview and confirm once; eligible started students still studying receive Course Cancelled, while Completed, Withdrawn and Transferred outcomes remain unchanged. Preserve all changes and prior values in audit history. Reopening retains cancellation history and requires staff review of resumptions, without automatically restoring everyone to Active. AN-05 owns detailed reporting definitions.

### 3. AN-02 — Student Table and Editing (Round 7)

**Student table**

- Show one row per student.
- Display the current or most relevant course in the summary.
- Allow staff to expand a row to view separate historical course attempts.
- Maintain one visible HSRMS Student ID.
- Do not expose additional enrolment identifiers.

**Editing**

- Support inline editing for simple fields.
- Use the full student record for complicated actions.
- Require explicit Save Changes.
- Preserve role permissions, concurrent-edit protection and audit history.

**Bulk actions**

- Support bulk course completion.
- Support straightforward bulk Active and Not Started updates.
- Withdrawals, transfers and historical corrections remain individual actions.

**Column layouts**

- Provide separate default layouts for student administration and course administration.
- Support optional column customisation.
- Staff must be able to view all columns they are authorised to access.

### 4. AN-02 — Filtering and Bulk Validation (Round 8)

**Filtering**

- Support a search bar and multiple simultaneous filters.
- Filters include course, intake, academic year and course status.

**Bulk completion dates**

- Prefill a shared completion date.
- Allow individual student date overrides before saving.

**Validation**

- Preview proposed bulk changes before confirmation.
- Clearly display invalid records and errors.
- Allow staff to correct or exclude invalid entries.
- Save only validated records after explicit staff confirmation.
- Report which records succeeded or failed.

**Column visibility**

- Provide both a Show All Columns toggle and a column chooser.
- Allow personalised column layouts.
- Enforce existing field and institution access permissions.

### 5. AN-02 — Bulk Safeguards (Round 9)

**Selecting the correct course attempt**

Support both:

1. Filtering by course/intake before bulk selection.
2. Selecting specific course attempts when a student has multiple enrolments.

In every case, show precisely which course attempt will be modified.

**Bulk Active updates**

- Prefill one shared actual start date.
- Allow individual date overrides.
- Validate each student's start date and applicable course information before saving.
- Do not activate students automatically when a scheduled course date arrives.

**Bulk Not Started — FINAL CONFIRMED DECISION**

- Bulk Not Started applies only to enrolments without a genuine recorded start.
- Prevent bulk changes from treating students who actually started as though they never began.
- If a start was recorded incorrectly, authorised staff correct the individual enrolment.
- Individual corrections require a brief reason and preserved audit history.
- Corrections must update the relevant current information without silently rewriting historical evidence.

This resolves AN-02 Round 9 Question 3.

**Sensitive fields**

- Show All Columns may display every field the staff member is authorised to view, including sensitive fields where existing permissions permit.
- It must not expose fields, records or institution data outside the user's existing authorisation.
- Collection and access to sensitive fields such as National Insurance numbers remain subject to necessity, security and privacy requirements.
- This decision does not expand anyone's permissions.

### 6. Existing requirements to preserve

- Staff-controlled course statuses.
- No attendance-management functionality.
- No extra user-facing Enrolment ID.
- Distinct student-level and course-level statuses.
- Permanent institution-prefixed Student IDs.
- Historical enrolment and transfer preservation.
- Staff-controlled completion and actual start dates.
- Explicit saving and protected audit history.
- Independent institutional data access.
- Existing AN-01 course/intake rules and AN-02 enrolment rules.
- AN-05 ownership of detailed analytics formulas.

### 7. Remaining design and verification work

The following are implementation-design considerations, not newly approved product decisions:

- Bulk selections across multiple pages or filtered datasets.
- Concurrent record updates during bulk operations.
- Records becoming ineligible before confirmation.
- Partial-save failure handling and accurate success/error summaries.
- Ambiguous course-attempt selection.
- Permission changes during editing.
- Accurate historical reporting after corrections.
- Pre-start intake-cancellation terminology was subsequently resolved as **Intake Cancelled (Not Started)**; detailed AN-05 reporting definitions remain to be designed.

Do not invent unresolved business rules. Escalate decisions that require owner approval.

### 8. Requested action from Roadmap & Decisions

1. Consolidate Rounds A, B and AN-02 Rounds 7–9 into the future-module planning record.
2. Explicitly supersede earlier conflicting wording about the absence of a Courses & Intakes administration page.
3. Mark AN-02 Round 9 Question 3 as resolved with Option A.
4. Check consistency with existing AN-01, AN-02 and AN-05 decisions.
5. Identify any material unresolved requirements.
6. Prepare proposed documentation updates for owner review.

**Do not start implementation, change the current roadmap, modify the MVP, resume Task 003 or authorise deployment.**

Courses, Enrolments and Analytics remain a separate future scope requiring explicit development approval.
