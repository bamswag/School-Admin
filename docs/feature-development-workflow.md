# Feature development workflow — V2

**Owner decision, 18 December 2026.** This workflow replaces the former six-specialist-chat coordination model for future work. It changes organisation, not product requirements or authorisation. Task 001/002 numbering, historical handoffs and evidence remain intact. The [master plan](../School%20Admin%20Project%20Master%20Plan.md) is the sole roadmap/status authority; the [decision register](../School%20Admin%20Project%20Decisions.md) owns approved decisions. `AGENTS.md` contains repository-wide guidance and [backend findings](backendfindings.md), if available, records outstanding findings rather than feature status.

## Six chats and responsibilities

| Chat | Responsibility and boundary |
|---|---|
| **Roadmap Organisation** | Owns scope, sequencing, concise briefs, the central feature register and handoffs. Checks available GitHub evidence before new briefs, milestone changes and acceptance. Recommends readiness; records acceptance only after verification and owner approval. |
| **GitHub** | Verifies repository, branch, commit, PR, merge and CI state and performs explicitly authorised Git operations. An ordinary feature does not require a separate GitHub handoff for each small change. |
| **Feature Implementation** | One delivery lead owns an approved outcome across frontend, backend, API and database, chooses routine technical approaches, tests, documents relevant contracts and requests independent review. Performs Git operations only when authorised. |
| **Context Management** | Prepares concise evidence-labelled context packages and continuity handoffs; references authoritative records without making product decisions or maintaining a competing status. |
| **Documentation** | Maintains documentation quality, technical references and backend findings; Roadmap owns planning and status. Small in-scope technical updates may be made by Feature Implementation. |
| **Testing** | Independently verifies acceptance criteria and coordinates applicable security, tenant, database, API, browser, CI and release checks. Reports pass/fail/blocked with evidence; does not accept features for the owner. |

Testing coordinates specialist reviews; it does **not** waive required independently performed security, database or other assessments. An implementation author's self-review is not an independent review. Identify the reviewer and scope for each required check.

## Feature lifecycle

1. **Plan:** Roadmap Organisation checks the latest available GitHub state, defines a coherent user outcome and a concise brief: feature ID, priority/status, objective, existing reusable behaviour, requirements, approved design reference if applicable, exclusions, edge cases, dependencies, tests, independent reviews and handoff evidence. One or two pages is a target, not a limit for sensitive work. A canonical `docs/features/<feature-id>-<feature-name>.md` is proposed for each approved feature; do not create placeholder briefs for unapproved features.
2. **Approve:** A proposal is not permission to implement. The owner explicitly approves the feature before implementation; significant UI direction also requires owner-approved Figma direction, which may be approved together. Figma is a reference, not proof of implementation. Backend-only and trivial UI changes need no new design by default.
3. **Implement:** Feature Implementation verifies the baseline, reads `AGENTS.md`, the approved brief, affected code/tests/contracts and decisions, and prepares a concise plan. It owns all necessary layers and resolves routine in-scope issues. Escalate conflicting requirements, material scope expansion, unapproved architectural/security policy changes, separately authorised dependencies and serious safety/integrity concerns before affected work.
4. **Test:** Use focused checks while developing and required integration/regression checks at their gate. Reuse valid evidence only for the identical relevant revision and environment; retain mandatory independent checks. Record check, result, failure and unverified items; include full logs only where diagnostic.
5. **Verify:** Testing checks the exact commit or diff against the acceptance criteria and coordinates genuinely independent reviewers where required. It reports passed, failed and blocked checks, evidence, gaps and corrections.
6. **Accept:** Roadmap Organisation reviews implementation, verification, GitHub state, criteria and risks. A feature is accepted only after required verification **and explicit owner approval**. Implementation, verification, acceptance, merge and deployment are separate states.

Default to one active implementation feature. Parallel features may be considered when their changes and dependencies are sufficiently independent and conflicts can be controlled; this is not authorisation to start unapproved work.

## GitHub reporting and synchronisation

For each authorised local commit, push, pull request or merge, Feature Implementation or GitHub prepares a concise handoff containing **feature ID/name, branch, exact commit SHA, operation, local/published state, GitHub link when applicable, change summary, tests and CI, outstanding reviews and next action**. Pass it to Roadmap Organisation; Roadmap independently verifies the relevant available GitHub facts and updates the central feature record. Chats do not automatically communicate: claim delivery only when the handoff was actually delivered or the shared project record updated and verified. If delivery is unavailable, give the owner a ready-to-forward handoff.

Track independently: implementation in progress, local implementation, local tests, local commit, push, PR, required verification, merge, owner acceptance and separately authorised deployment. Do not infer one state from another. Feature branch plus PR is a **proposed default for substantial changes**, subject to an approved Git policy; it is not a mandate. Never automatically commit, push, merge, force-push or deploy merely because tests passed. Explicit owner authorisation and repository safeguards apply.

## Status and completion handoff

The central feature register belongs in the master plan, not a parallel tracker. For an approved feature record its ID/title, section/objective, lead, canonical brief, dependencies, status, branch/verified SHA, PR/CI, verification, blockers and owner approval. Delivery statuses: Proposed, Awaiting Approval, Approved, In Development, Awaiting Verification, Changes Required, Verified, Accepted, Released/Deployed, Blocked and Deferred. Git publication is tracked separately. Section 3 feature IDs 3.1–3.10 are approved for planning in the [central register](../School%20Admin%20Project%20Master%20Plan.md#central-feature-register--section-3-sra-administrative-mvp); Feature 3.1 is separately owner-authorised and in development; other features are not authorised for implementation.

Feature Implementation's concise completion report includes: **Feature; Implementation; Changed files; Git status; Testing; Independent verification; Acceptance criteria; Known issues; Documentation; Next action**. Include exact tested commit/diff and preserve the conversation in its original chat. Roadmap confirms actual handoff delivery and identifies the next owner.

## Non-negotiable boundaries

Task 003 and later implementation remain on hold pending explicit owner approval. Courses, enrolments and analytics are separately approved future scope only. Use fictional data until real-data approvals. Preserve tenant isolation, existing role and field rules, BHA's separate oversight and approved grants, central identity, deletion/recovery, protected audit, MFA, database integrity, legal holds and retention. Required independent reviews and release gates remain in force; any tenant, field or privilege leak blocks release. The synthetic Task 002 pass is not live-data, privileged 002.9C-P or Gate 3 approval. Prior owner instruction excludes screen-reader-specific work; other applicable accessibility and usability checks remain.
