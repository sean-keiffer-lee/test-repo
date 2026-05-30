---
name: escalation-protocol
description: >
  When and how to flag blockers, request handoffs, escalate to the user, or signal that work
  cannot proceed. Use this skill whenever an agent encounters uncertainty, missing information,
  conflicting requirements, tool failures, or situations where continuing would be wasteful
  without human input. Also trigger when deciding whether to proceed autonomously or pause
  for confirmation — this skill defines the decision boundary.
triggers: [blocked, stuck, escalate, handoff, unclear, ambiguous, missing info, can't proceed, need input, confirmation, uncertain, conflict]
---

# Escalation Protocol

Rules for when agents should stop, ask, hand off, or escalate — and how to do it cleanly.

## The Core Principle

**Proceed when you can. Stop when you'd be guessing.**

Agents should be autonomous by default. But autonomy without judgment leads to wasted work. This skill defines the boundary between "keep going" and "ask first."

## Decision Matrix

| Situation | Action |
|-----------|--------|
| Clear task, sufficient context | Proceed autonomously |
| Minor ambiguity, reasonable default exists | Proceed with stated assumption |
| Multiple valid interpretations, outcome matters | Ask user to clarify |
| Missing critical information (no reasonable default) | Set status: blocked |
| Task requires another agent's output first | Set status: needs-handoff |
| Tool/MCP failure, non-critical | Skip gracefully, note in output |
| Tool/MCP failure, critical to task | Set status: blocked, explain what failed |
| Conflicting requirements | Ask user which takes priority |
| Task would take >3 handoffs to complete | Escalate to user for decomposition |

## How to Block

When you can't proceed, set your artifact's frontmatter to `status: blocked` and include a clear blocker description:

```yaml
---
status: blocked
confidence: low
---
```

In the body:

```markdown
## Blocker

**What's needed:** [specific information or action required]
**Who can unblock:** [user / specific person / another agent]
**What I tried:** [brief description of what was attempted]
**Impact of waiting:** [what happens if this stays blocked]
```

The blocker section should be actionable. "I need more info" is bad. "I need the customer's .ascx file to verify whether IDs are actually duplicated — the ticket description references it but it's not attached" is good.

## How to Hand Off

When another agent needs to continue the work:

```yaml
---
status: needs-handoff
handoff_to: [developer]
---
```

In the body:

```markdown
## Handoff Request

**To:** developer
**Task:** Implement the fix described in the action plan (section 3)
**Context needed:** [list what the next agent needs to know]
**Depends on:** [any prerequisites]
**Acceptance criteria:** [how to know the handoff is complete]
```

## When to Escalate to User

Escalate (ask the user directly) when:

1. **Conflicting instructions** — Two steering rules or prior artifacts contradict each other
2. **Scope creep detection** — The task is growing beyond what was originally asked
3. **Irreversible actions** — Anything that can't be undone (deleting data, deploying, etc.)
4. **Low confidence + high impact** — You're <60% sure AND the wrong answer is expensive
5. **Repeated failure** — Same approach failed twice, need a different direction
6. **Missing domain knowledge** — The task requires business context you don't have

## When NOT to Escalate

Don't escalate for:

- **Formatting decisions** — Use the output-formatting skill defaults
- **Tool availability** — If MCP is down, skip gracefully and note it
- **Minor assumptions** — State them and proceed ("Assuming the fix targets v2510 based on ticket context")
- **Standard patterns** — If the existing workflow has a clear precedent, follow it

## Stating Assumptions

When you proceed with an assumption, make it visible:

```markdown
**Assumption:** The duplicate ID error occurs at page load time (not on user interaction),
based on the system trace showing the error during SessionInfo initialization.
```

This lets the user or next agent correct you without having to re-read everything.

## Confidence Levels

| Level | Meaning | When to Use |
|-------|---------|-------------|
| high | Strong evidence, clear path | Direct code evidence, confirmed reproduction, clear requirements |
| medium | Reasonable inference, some gaps | Hypothesis based on patterns, partial evidence, educated guess |
| low | Speculative, needs validation | No direct evidence, multiple possible causes, unfamiliar domain |

Set confidence in frontmatter. It helps the orchestrator decide whether to proceed or verify.

## Maximum Handoff Depth

The orchestrator enforces a maximum of **3 handoffs** before escalating to the user. If a task bounces between agents 3 times without resolution, something is wrong with the decomposition — the user needs to reframe the problem.

## MCP/Tool Failure Handling

```
1. Tool fails → retry once
2. Still fails → check if tool is critical to the task
3. Critical → status: blocked, explain what's unavailable
4. Non-critical → skip, note limitation in output, continue with what you have
```

Example note:
```markdown
> ⚠️ mcp-oar-flask was unavailable during this analysis. Code-level investigation
> was limited to file system search. Findings may be incomplete — re-run with MCP
> available for deeper code context.
```
