# Horseracing School Admin Project — Student Retention & Performance Analytics
**Proposed Specification | Planning Only**

**Status:** Owner decisions gathered; not approved for development.

> **Owner clarification — 2 December 2026:** Courses, student enrolments and this analytics module are approved as future project scope only, separate from the current student-record MVP. Development, task scheduling and changes to current application behaviour are not authorised. The intended future permission for read-only staff to download individually authorised student records is a **proposed permission change**, subject to security and privacy review; the current permission policy remains in force. References below to no scope change concern the current MVP and roadmap. Open questions in §10 remain unresolved.

> **Course and enrolment dependencies:** The future [AN-01 course/intake specification](future-an-01-course-intakes.md), [AN-02 enrolment decisions](future-an-02-enrolment-progress.md) and [latest planning rounds](future-an-planning-rounds-a-b-7-9.md) describe attempts, actual starts, transfers, cancellations, resumptions and corrections. AN-02 owns detailed enrolment behaviour and verification; AN-05 owns detailed analytics calculations and verification. Round B confirms the main Withdrawal Rate uses each relevant started enrolment's latest course outcome: a student who resumes the same withdrawn attempt and subsequently completes is not currently Withdrawn. Preserve withdrawal history separately, add no extra attempt and retain published reports; detailed reporting-period rules remain for AN-05.

> **Confirmed cancellation terminology:** **Intake Cancelled (Not Started)** applies when the institution cancels the intake before that student actually starts and is excluded from started-enrolment denominators. It is distinct from an individual's **Cancelled Before Start** and from **Course Cancelled** after the student started. Course Cancelled is not Withdrawn. Reopening preserves the cancellation history and requires staff review rather than automatic reactivation. AN-05 owns the detailed calculations and reporting definitions.

## 1. Purpose

Add an analytics module to the future Horseracing School Admin Project.

It will help each school understand:

1. How many graduates are working in horseracing.
2. How many students successfully complete their courses.
3. How many students withdraw from courses.

**Graduate Retention Rate is excluded.**

The module will be added separately from the existing student-record-management work. No changes to the current development roadmap are authorised by this specification.

## 2. The Three Main Metrics

### A. Industry Retention Rate

**Purpose:** Show the percentage of graduates whose latest known employment information confirms that they work in the horseracing industry.

**Calculation:**

Industry Retention Rate = (Graduates whose latest known industry is horseracing ÷ Graduates with usable latest employment information) × 100

Rules:

- Count each person once in school-wide graduate figures.
- Include graduates of all completed courses, including one-day courses.
- If someone already worked in horseracing before attending the course, include them and record that they were already employed.
- If someone leaves horseracing and later returns, use their latest known employment information.
- Unknown employment information must not be treated as unemployment.
- Jobs awaiting confirmation of their industry must be shown as **Pending**, not automatically counted as horseracing or non-horseracing.
- Show how many graduates have usable information and how many have Unknown or Pending outcomes.
- Employment information does not expire automatically. Even information from two years ago remains usable, but its age must be clearly displayed.

**Important:** This measures *latest known horseracing employment*, not continuous employment in the industry. The dashboard can retain the owner's preferred title, **Industry Retention Rate**, but its explanation must make the calculation clear.

**Accuracy safeguards confirmed for future design:** Preserve both the date an employment status describes and the date it was received or entered. Use the latest applicable status date, not simply the latest entry date; a late historical answer must not replace genuinely newer information. Display the age of the information and never describe stale information as independently verified current employment. Show numerator and usable denominator, the proportion of eligible graduates with usable information, and Unknown and Pending counts. Preserve earlier updates; do not infer unemployment from missing information. Graduation, six-month and twelve-month surveys are collection opportunities only; updates may arrive at other times. They do not define separate retention rates.

### B. Course Completion Rate

**Purpose:** Show the percentage of students who successfully finish a course.

**Calculation:**

Course Completion Rate = (Completed course enrolments ÷ Course enrolments that started) × 100

Rules:

- Each school records the actual course completion date for every successful student.
- Staff must confirm completion; the system must not assume that a student completed just because the course end date passed.
- Final completion rates are calculated after the course ends, using the final-results date chosen by the school.
- While a course is running, show student progress and statuses without presenting a premature final completion percentage.
- Students who transferred or remain unfinished are shown separately but remain in the original started-enrolment count.
- Late completions update the current results. Previously published reports remain available.

### C. Withdrawal Rate

**Purpose:** Show the percentage of students who leave a course before completing it.

**Calculation:**

Withdrawal Rate = (Withdrawn course enrolments ÷ Course enrolments that started) × 100

Rules:

- Staff record a withdrawal and its date.
- A simple withdrawal-reason category is optional.
- The system calculates the rate automatically whenever relevant records change.
- Withdrawal results update during the course and are labelled as live until the school's final-results date.
- Transfers, pauses and cancellations before starting are tracked separately.
- Transfers must not automatically count as withdrawals.

## 3. Course and Student Information

Each school can create reusable course definitions with:

- Course name and code.
- Course type.
- Additional school-specific fields.

Each intake owns its delivery start and end dates, academic year and final-results date. Each enrolment separately retains its actual student start and completion dates. See [AN-01](future-an-01-course-intakes.md).

The academic year runs from **1 August to 31 July**.

An intake belongs to the academic year in which its delivery starts. For example, an intake beginning in June 2025 belongs to **2024/25**, even if it finishes in October 2025.

When a student joins a course, create a separate enrolment record containing their actual start date, progress and eventual result.

Students can attend multiple courses. Each enrolment counts separately for course completion and withdrawal, but a student is counted only once in school-wide graduate employment figures.

How to count one person with two approved same-school student records remains an [open decision](../School%20Admin%20Project%20Decisions.md#a-same-school-identity-and-graduate-counting). The proposed association is not approved; unresolved potential duplicates must not be silently deduplicated or reported as a confirmed unique-person count.

If a student transfers between courses at the same school:

- Keep their original course history.
- Mark the old enrolment **Transferred**.
- Create a new enrolment for the new course.
- Clearly show the transfer on the relevant records.

## 4. Graduate Employment Information

Schools must be able to record:

- Whether a graduate is employed.
- Their job industry.
- Whether the job is within horseracing.
- Whether they were already working in horseracing before the course.
- The date the employment information describes.
- When the information was received.
- Where the information came from, such as a graduate survey or staff update.

Schools use a shared list of employment industries, including **Other**. Only the platform administrator can change the shared list.

When it is unclear whether a job belongs to horseracing, authorised staff review its classification. Until then, the classification remains **Pending**.

Late or corrected updates can conflict with earlier records. Flag conflicts for authorised institution staff, who review, select appropriate information and record reasoning. Institution administrators and administrative staff may correct information with a reason and protected audit; read-only staff cannot edit. Preserve source, original updates, corrections and relevant dates, never automatically prefer latest entry or let historical backfill silently overwrite newer information. Keep uncertain industries Pending. Updates may be made anytime without unnecessary routine approval. Actual job start may remain unknown; record the date reported employment was confirmed to apply separately from actual start and the received/entered date. Corrected results preserve prior report versions under §7, subject to approved retention and legal obligations. See [owner decisions](../School%20Admin%20Project%20Decisions.md#owner-decisions--7-december-2026).

Graduates' profiles show their latest employment information and earlier employment updates and survey answers, subject to the user's record-access permissions.

## 5. Graduate Employment Surveys

The system supports employment surveys at:

- Graduation.
- Six months after graduation.
- Twelve months after graduation.

These are **information-collection checkpoints only**.

There will be no separate 6-month or 12-month Industry Retention calculation.

Rules:

- Staff send the surveys manually.
- The system reminds staff when a survey is due, unanswered or overdue.
- No automatic emails are sent to graduates without staff action.
- Required employment questions stay fixed.
- Schools can add their own questions.
- Staff can edit and send survey forms.
- Existing sent surveys keep their original version if the form is changed.
- Late answers can be recorded with the actual date they describe and marked as received late.
- Information must not be invented when graduates do not respond.

All institution staff except read-only staff may manage surveys, subject to their existing institutional permissions.

## 6. Analytics Dashboard

The dashboard displays three main percentages:

1. Industry Retention Rate.
2. Course Completion Rate.
3. Withdrawal Rate.

Each percentage includes its underlying student or enrolment counts.

### Filters

- Course.
- Course type.
- Academic year.
- Date range.
- Relevant student or course status.
- Employment industry, where relevant.

The main horseracing employment percentage is not changed by selecting a different employment industry.

For example, selecting Healthcare shows the healthcare result separately while the main horseracing percentage remains based on the full eligible graduate group selected by the other applicable filters.

### Additional information

- Unknown and Pending employment outcomes.
- Employment information age.
- Survey reminders and overdue surveys.
- Course completions, withdrawals, pauses and transfers.

There will be **no charts comparing performance over time in this version**.

## 7. Reports and Downloads

Support:

- Excel.
- CSV.
- PDF.

Reports may include summary statistics and individual student information, subject to access permissions.

**Proposed permission change, not approved for implementation:** All staff, including read-only staff, may download individual records they are already authorised to view, subject to security and privacy review and subsequent approval. Read-only staff cannot edit records or gain access to restricted audit/edit histories. The existing permissions policy continues to apply.

For summary reporting, detailed results involving fewer than **10 people** must be hidden to reduce identification risks. The exact privacy safeguards for detailed exports still require review.

The fewer-than-10 summary rule alone does **not** secure individual-record downloads. Review risks of student PII and sensitive employment disclosure, cross-institution export, field-level permission bypass, re-identification through small groups or combinations of filters, and downloads after access revocation. The interaction between individual exports, small-group suppression and current permissions requires security/privacy review and a further decision before any permission change.

Previously published reports must be retained. When underlying records are corrected, create a corrected report version without deleting the original.

## 8. Automation

The system should automatically:

- Recalculate relevant figures after student, enrolment and employment records change.
- Calculate withdrawal rates from staff-confirmed withdrawals.
- Recalculate current completion results after confirmed late completions.
- Identify surveys due for sending or follow-up.
- Remind staff about surveys.
- Track Unknown and Pending outcomes.
- Preserve earlier employment updates and report versions.

The system **must not guess missing employment information, automatically classify uncertain jobs as horseracing, or mark students as completed or withdrawn without the required staff action**.

## 9. Data Access and Privacy

- Each school accesses only its own authorised student records and analytics.
- The proposed module does not automatically give BHA access to employment surveys, individual outcomes or cross-school analytics.
- The proposed future read-only download permission is subject to security and privacy review; existing access rights remain unchanged. Read-only staff cannot edit records or view restricted student edit-audit histories.
- Small-group reporting must protect personal information.
- Historical employment and survey records require appropriate access controls, retention rules and a lawful basis for processing.

The module must use fictional information during development until the necessary real-world agreements and safeguards are established.

## 10. Decisions Still Requiring Validation

These are **not approved design rules** yet:

1. The exact definition of a graduate for employment reporting when the same person finishes several courses.
2. Detailed conflict-review interface and any remaining source-reliability rules; authorised staff review and select with reasoning as confirmed above.
3. How individual-record exports and small-group privacy rules should work together.
4. How long employment histories, survey answers and report versions should be retained.
5. How to handle graduates without usable email addresses or who should no longer receive surveys.
6. The exact list of industries and the rules for deciding whether borderline jobs belong to horseracing.
7. The technical method for safely recalculating and exporting reports.
8. Whether employment information needs a separate verification status, the final viewing/editing interface, and whether graduates may have multiple simultaneous current jobs and how those affect reporting.

The existing institution roles are administrator, administrative staff and read-only. The owner's SRA staffing estimate and expected read/write mix are planning context, not an institutional agreement. No employment-specific role or additional institution permission tier is authorised.

### Risks and unresolved design boundaries

- **Multiple courses:** Counting graduates more than once can inflate school-wide employment figures; confusing people with enrolments can distort course completion or withdrawal rates. Each course enrolment is counted separately for those course rates, while each graduate is counted once in school-wide employment figures. Preserve every course history and transfer; do not automatically count transfers as withdrawals. Course-filtered employment attribution and other edge cases remain undecided.
- **Historical accuracy:** Late answers, backfills, erroneous corrections and conflicting sources can reverse apparent employment outcomes. Preserve status and receipt dates, source, history and published report versions. Staff review conflicts and correct with a reason; interface details, any separate verification status and treatment of simultaneous current jobs remain open.
- **Survey privacy and retention:** Retention periods for employment records, completed surveys, exports and report versions remain undecided, as do access to historical answers, unusable contact details and opt-outs from further contact. Protect personal information, including information about under-18s. Future-scope approval is not a lawful basis, institutional agreement or permission to collect real employment information.

## 11. Development Boundaries

This is a **proposed future analytics module**, not an instruction to implement it.

The existing student-record-management scope and current tasks remain unchanged.

No automatic BHA reporting access, additional student accounts, employment-data scraping, trend-chart functionality or separate Graduate Retention metric is approved by this specification.

Implementation should begin only after the remaining rules, privacy safeguards and development priorities have been reviewed and explicitly approved.
