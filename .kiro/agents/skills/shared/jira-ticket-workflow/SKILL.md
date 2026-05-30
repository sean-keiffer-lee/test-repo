---
name: jira-ticket-workflow
description: >
  How to read, interpret, reference, and work with Jira tickets consistently across all agents.
  Use this skill whenever the task involves Jira issues — fetching ticket details, interpreting
  status/priority, referencing tickets in artifacts, understanding workflow transitions, or
  deciding what information to extract from a ticket. Also trigger when agents need to summarize
  tickets, group them, or make decisions based on ticket metadata.
triggers: [jira, ticket, issue, bug, story, sprint, status, priority, assignee, HPS-, defect, backlog]
---

# Jira Ticket Workflow

How to consistently work with Jira tickets across all workflow agents.

## Reading a Ticket

When fetching a ticket, always extract these core fields:

| Field | Why It Matters |
|-------|---------------|
| Key | Primary reference (e.g., HPS-140246) |
| Summary | One-line description of the issue |
| Status | Current workflow position |
| Priority | Urgency signal (Blocker > Critical > Major > Minor > Trivial) |
| Issue Type | Bug, Internal Defect, Story, Task, Sub-task, Dev Support |
| Assignee | Who owns it (or "Unassigned") |
| Reporter | Who raised it |
| Labels | Tags for categorization (ESCALATED, DevSupport, etc.) |
| Created / Updated | Timeline context |
| Planned Version | Target release |

For deeper investigation, also fetch:
- `expand=changelog` — status transitions, field changes
- Comments — customer context, PR links, workarounds
- Linked issues — duplicates, blocks/blocked-by, parent/child

## Status Meanings

Our Jira workflow uses these statuses (in order):

```
Open → Approved → Development → Build → Review → Test → Closed
                                                    ↘ Clarification (side loop)
                                                    ↘ On Hold (parked)
```

| Status | Meaning |
|--------|---------|
| Open | Triaged but not started |
| Approved | Accepted for work, not yet picked up |
| Development | Actively being coded |
| Build | Code complete, in build/CI pipeline |
| Review | Code review in progress |
| Test | QA verification |
| Closed | Done |
| Clarification | Waiting for more info (from customer or internal) |
| On Hold | Parked — blocked or deprioritized |

## Priority Interpretation

| Priority | Response Expectation |
|----------|---------------------|
| Blocker | Drop everything. Production impact. Same-day fix. |
| Critical | High urgency. Fix within current sprint. Escalation likely. |
| Major | Standard priority. Plan within sprint. |
| Minor | Low urgency. Fix when capacity allows. |
| Trivial | Nice-to-have. Backlog candidate. |

## Referencing Tickets in Artifacts

Always use the full key format: `HPS-140246` (not just the number).

In tables:
```markdown
| Key | Summary | Status | Assignee |
|-----|---------|--------|----------|
| HPS-140246 | Errors in Sync Batch Audits | Clarification | Unassigned |
```

In prose: "HPS-140246 (Sync Batch Audit errors, Critical, Clarification)"

## Labels to Watch For

| Label | Meaning |
|-------|---------|
| ESCALATED | Customer or management escalation — high visibility |
| DevSupport | Developer support request (not a product bug) |
| CustomerReproducible | Customer can reproduce — easier to verify fix |
| Reproducible | Team can reproduce internally |
| OnPremSpecific | Only affects on-premises deployments |
| MultiTenant | Affects multi-tenant cloud deployments |
| RCANoCodeChanges | Root cause was config/data, not code |
| Sprint9Priority | Carried from previous sprint with priority flag |

## Grouping Tickets

When grouping tickets for reports or assignments:

1. **By status category** — To Do, In Progress, Done
2. **By issue type** — Bugs vs Stories vs Internal Defects
3. **By assignee** — Workload distribution
4. **By priority** — Risk assessment
5. **By domain/label** — Functional area grouping

## Common Patterns

**Ticket is stale:** Status hasn't changed in >5 days AND no recent comments. Flag for standup.

**Work started but status not updated:** Status is Open/Approved but comments contain PR links, commit hashes, or merge request URLs. Flag as "status needs updating."

**Backward transition:** Review → Development or Test → Development. Indicates rework — worth noting in reports.

**Unassigned + Critical/Blocker:** Immediate triage needed. Always flag these.

## JQL Patterns

```
# Active sprint issues
sprint = {sprintId} AND status != Closed

# Blockers and Criticals
priority in (Blocker, Critical) AND status != Closed

# Unassigned active work
assignee = EMPTY AND status not in (Closed, Open) AND sprint = {sprintId}

# Escalated tickets
labels = ESCALATED AND status != Closed

# Stale tickets (not updated in 5+ days)
updated <= -5d AND status not in (Closed, "On Hold")
```
