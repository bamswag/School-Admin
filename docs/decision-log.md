# Decision log

The [master plan](../School%20Admin%20Project%20Master%20Plan.md) is the authoritative design baseline. The [decision register](../School%20Admin%20Project%20Decisions.md) preserves the owner’s approved decisions and their history.

## Emergency contact removal (002.8)

- Owner approved on 30 November 2026. Removing a contact frees the active slot immediately. Authorised staff can restore the same contact within 48 hours if a slot is free. If another contact is already primary, the restored contact comes back as a regular contact.
- This is a separate contact recovery decision. Recovery expires after 48 hours, and physical deletion remains subject to a separately approved retention policy.

## Approved Task 002 planning decisions

- The owner established the project chat responsibilities and Task 002 order. See the [owner planning decisions](../School%20Admin%20Project%20Decisions.md#owner-planning-decisions--26-november-2026).
- The owner defined 002.2C validation and database integrity work and 002.2D final backend verification. See the [Task 002.2 closeout scope](../School%20Admin%20Project%20Decisions.md#task-0022-closeout-scope).

## Implementation notes

- Task 002.5 implements the approved 25/50 pagination requirement. Opt-in pagination preserves the legacy array. See the [verified compatibility contract](backend-api-verification.md#student-listing-pagination-0025).

## Architecture update (30 November 2026)

The [three-round register and supersession matrix](../School%20Admin%20Project%20Decisions.md#architecture-decisions--30-november-2026) record all 26 confirmed decisions. Round 1 reaffirms AD-01–AD-10. Rounds 2–3 confirm guarded privileged read/edit/recoverable delete and restricted internal access logs, human priority over matching automation, reasoned reactivation, exact deletion-state recovery, public correction email, contact no-op protection, export monitoring measures, post-2.10 table/card and whole-profile locking.

Live evidence sources, legal basis, retention/holds, BHA alert policy and institution acceptance of privileged powers/log visibility remain open. The [active roadmap](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap) schedules implementation. This entry records product intent and authorises documentation only.

Use the [change-control template in §24.4](../School%20Admin%20Project%20Master%20Plan.md#244-change-control-template) for future requirement changes. Only explicit owner approval confirms a proposal. Keep implementation status and verification evidence in the [master plan roadmap](../School%20Admin%20Project%20Master%20Plan.md#243-task-002-completion-roadmap).
