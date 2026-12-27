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

For each authorised local commit, push, pull request or merge, Feature Implementation or GitHub prepares a concise handoff containing **feature ID/name, branch, exact commit SHA, operation, local/published state, GitHub link when applicable, change summary, tests and CI, outstanding reviews and next action**. Route commits and pushes to Documentation and meaningful publication milestones to Roadmap Organisation as described below. Roadmap independently verifies the relevant available GitHub facts and updates the central feature record.

Track independently: implementation in progress, local implementation, local tests, local commit, push, PR, required verification, merge, owner acceptance and separately authorised deployment. Do not infer one state from another. Feature branch plus PR is a **proposed default for substantial changes**, subject to an approved Git policy; it is not a mandate. Never automatically commit, push, merge, force-push or deploy merely because tests passed. Explicit owner authorisation and repository safeguards apply.

## Milestone handoffs and delivery

The owner authorises the following project coordination handoffs. Keep each short, identify the recipient's requested action, and send only to chats whose responsibilities are affected.

| Trigger and sender | Recipient and requested action | Required information |
|---|---|---|
| An authorised commit or push, including one made outside Codex; GitHub or the chat reporting the operation | **Documentation:** assess affected project documents, preserve unrelated work, update what is warranted and report changes and unresolved questions. | Exact SHA, branch, committed versus pushed state, link where available, concise change description. A local commit is not a push. |
| Feature work starts; **Feature Implementation** | **Testing:** prepare independent verification and identify required specialists. | Feature ID, approved scope, acceptance criteria, relevant designs, expected behaviour and boundaries. |
| A reviewable change is ready; **Feature Implementation** | **Testing:** determine and run appropriate checks, coordinate independent security, database or other specialist review as needed, and avoid duplicate checks that valid evidence already covers. | Exact commit or identifiable diff, affected behaviour, implementation checks and results, known risks and unverified areas. Preserve mandatory independent reviews. |
| Work starts, scope or requirements change, implementation is ready, testing finishes, a blocker appears or is resolved, a commit is pushed, or owner acceptance is requested or received; each delivery or verification chat | **Roadmap Organisation:** reconcile the handoff with available evidence, flag contradictions or gaps, and maintain the master plan as the sole current feature-status source. | Feature ID, status, one lead, exact commit or diff, checks and results, blockers, unverified items and next owner or action. |
| A change affects another chat's responsibilities | The affected chat: perform the named review or deliverable. Involve **Documentation** for records and **Testing** for verification where needed. | The relevant change, contract or decision, evidence and specific requested action. |

Every milestone handoff distinguishes **implementation**, **test verification**, **GitHub publication** and **owner acceptance**; use “unverified” or “not applicable” where appropriate. A handoff is not feature, scope, commit, push, merge or deployment approval. Roadmap must not infer completion or acceptance from a report alone; retain tested revision/diff and evidence links in the master plan or linked verification record.

**Delivery and fallback:** When actively working in Codex, use an available direct chat handoff tool if applicable user permission exists, the intended recipient is identified and the tool is available. Record what was sent and to whom; do not claim delivery on an error or without confirmation. If direct delivery is unavailable or fails, give the owner a concise ready-to-forward message and name the destination chat; Roadmap tracks the missing handoff until receipt is confirmed. A shared document update is evidence available to a chat, not proof it was notified or reviewed it.

The available direct handoff tool requires an active agent to invoke it; the available scheduled automation is time-based. No supported event-triggered link from arbitrary Git commits or GitHub pushes to these chats has been verified. In particular, commits or pushes made outside Codex do **not** automatically trigger these handoffs. The person performing such an operation should tell the GitHub chat the SHA, branch, operation and link; that chat then sends the Documentation and Roadmap handoffs or provides ready-to-forward messages. Reconcile missed events on the next relevant chat turn. Do not describe this workflow as automatic without a separately configured and tested event integration.

## Context packs and continuity

Context Management helps the other chats start or resume work with the information they need. When relevant and actively engaged, it prepares a short pack for an authorised feature or a new chat, an evidence map when a change is ready for review, and a continuity handoff when work moves between chats or a long conversation needs a fresh start. It also sends a targeted update when a decision, blocker, revision or verification result materially changes a recipient's next action. Use the delivery and fallback rules above; this does not replace the milestone sender's responsibility or add a mandatory approval gate.

Each pack identifies the feature and requested action, approved scope and exclusions, authoritative brief and decision links, relevant code and contracts, exact baseline or tested revision, and checks with their results and evidence links. Label assumptions, outstanding decisions and unverified claims. Distinguish implementation, verification, publication and owner acceptance where relevant. For later updates, include what changed and link to the earlier evidence instead of repeating the full history. The master plan and decision register remain authoritative; Context Management does not approve scope or maintain a separate status tracker.

Reuse existing evidence only when its tested revision and scope still apply. Testing remains responsible for coordinating required independent reviews; a context pack is not itself verification and does not replace a genuinely independent assessment.

## Status and completion handoff

The central feature register belongs in the master plan, not a parallel tracker. For an approved feature record its ID/title, section/objective, lead, canonical brief, dependencies, status, branch/verified SHA, PR/CI, verification, blockers and owner approval. Delivery statuses: Proposed, Awaiting Approval, Approved, In Development, Awaiting Verification, Changes Required, Verified, Accepted, Released/Deployed, Blocked and Deferred. Git publication is tracked separately. Section 3 feature IDs 3.1–3.10 are approved for planning; Features 3.1–3.4 and the custom-fields delivery of 3.5 are separately authorised for implementation. Consult the [central register](../School%20Admin%20Project%20Master%20Plan.md#central-feature-register--section-3-sra-administrative-mvp) for current status; 3.5 visibility and other features require separate approval.

Feature Implementation's concise completion report includes: **Feature; Implementation; Changed files; Git status; Testing; Independent verification; Acceptance criteria; Known issues; Documentation; Next action**. Include exact tested commit/diff and preserve the conversation in its original chat. Roadmap confirms actual handoff delivery and identifies the next owner.

## Non-negotiable boundaries

Task 003 and later implementation remain on hold pending explicit owner approval. Courses, enrolments and analytics are separately approved future scope only. Use fictional data until real-data approvals. Preserve tenant isolation, existing role and field rules, BHA's separate oversight and approved grants, central identity, deletion/recovery, protected audit, MFA, database integrity, legal holds and retention. Required independent reviews and release gates remain in force; any tenant, field or privilege leak blocks release. The synthetic Task 002 pass is not live-data, privileged 002.9C-P or Gate 3 approval. Prior owner instruction excludes screen-reader-specific work; other applicable accessibility and usability checks remain.
