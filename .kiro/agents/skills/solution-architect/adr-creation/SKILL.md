---
name: adr-creation
description: >
  Create Architecture Decision Records (ADRs) that document technical decisions, their context,
  options considered, and consequences. Use this skill whenever the task involves making or
  documenting an architectural decision, evaluating technical trade-offs, choosing between
  approaches, selecting technologies, or when someone asks "why did we choose X?" This skill
  ensures decisions are recorded in a structured, searchable format that future team members
  can reference.
triggers: [adr, architecture decision, trade-off, decision record, why did we, choose between, evaluate options, technical decision, design decision, approach comparison]
---

# ADR Creation

Architecture Decision Records capture the context, options, and reasoning behind significant technical decisions. They answer "why did we do it this way?" for future readers.

## When to Write an ADR

Write an ADR when:
- Choosing between multiple valid technical approaches
- Adopting or replacing a technology/framework/library
- Defining a pattern that the team should follow consistently
- Making a decision that would be expensive to reverse
- Resolving a technical disagreement

Don't write an ADR for:
- Obvious choices with no real alternatives
- Temporary workarounds (use a ticket instead)
- Implementation details that don't affect architecture

## ADR Template

```markdown
---
adr_id: ADR-NNN
title: <Short Decision Title>
status: proposed | accepted | deprecated | superseded
date: MM-DD-YYYY
decision_makers: [names]
supersedes: ADR-NNN  # optional
superseded_by: ADR-NNN  # optional
---

# ADR-NNN: <Short Decision Title>

## Status

<proposed | accepted | deprecated | superseded by ADR-NNN>

## Context

What is the issue that we're seeing that is motivating this decision or change?
Describe the forces at play — technical constraints, business requirements, team
capabilities, timeline pressure. Be specific about what triggered this decision now.

## Decision

What is the change that we're proposing and/or doing?
State the decision clearly and concisely. One or two sentences.

## Options Considered

### Option 1: <Name>

**Description:** What this option entails.

**Pros:**
- Pro 1
- Pro 2

**Cons:**
- Con 1
- Con 2

**Effort:** Low | Medium | High

### Option 2: <Name>

**Description:** ...

**Pros / Cons / Effort:** ...

### Option 3: <Name> (if applicable)

...

## Consequences

What becomes easier or more difficult to do because of this change?

### Positive
- Benefit 1
- Benefit 2

### Negative
- Trade-off 1
- Trade-off 2

### Risks
- Risk 1 (mitigation: ...)
- Risk 2 (mitigation: ...)

## Follow-up Actions

- [ ] Action item 1 (owner)
- [ ] Action item 2 (owner)
- [ ] Update affected documentation
```

## Writing Guidelines

### Context Section
- Explain the problem, not the solution
- Include relevant constraints (performance requirements, team size, timeline)
- Reference tickets or incidents that triggered the decision
- A reader unfamiliar with the project should understand why this decision matters

### Options Section
- Include at least 2 options (otherwise it's not really a decision)
- Include "do nothing" as an option when relevant
- Be honest about cons — don't strawman rejected options
- Quantify where possible ("adds ~200ms latency" vs "slower")

### Decision Section
- State it in one clear sentence
- Don't re-explain the context or options here
- If the decision is conditional, state the conditions

### Consequences Section
- Think 6-12 months ahead
- Include operational consequences (monitoring, deployment, on-call)
- Note what becomes harder, not just what becomes easier
- Identify risks and their mitigations

## File Location

Save ADRs to: `docs/adr/ADR-NNN-<slug>.md`

If the `docs/adr/` folder doesn't exist, create it with an index:

```markdown
# Architecture Decision Records

| ADR | Title | Status | Date |
|-----|-------|--------|------|
| ADR-001 | ... | accepted | ... |
```

## Numbering

- Sequential: ADR-001, ADR-002, ADR-003
- Check existing ADRs to determine the next number
- If no ADRs exist yet, start at ADR-001

## Status Lifecycle

```
proposed → accepted → [deprecated | superseded]
```

- **Proposed:** Under discussion, not yet agreed upon
- **Accepted:** Team has agreed, this is the current decision
- **Deprecated:** No longer relevant (context changed)
- **Superseded:** Replaced by a newer ADR (link to it)

## Examples of Good ADR Titles

- "Use Redis for session storage instead of in-memory"
- "Adopt event sourcing for audit trail"
- "Migrate from REST to GraphQL for mobile API"
- "Scope control IDs per detail page container"
- "Use ConcurrentDictionary over lock-based synchronization for task state"

## Anti-Patterns

- **Too vague:** "Use a better database" — better: "Migrate from SQLite to PostgreSQL for production workloads"
- **Too detailed:** Including implementation code in the ADR — that belongs in the PR
- **Missing options:** Only showing the chosen approach — document what was rejected and why
- **Stale ADRs:** Decisions that were superseded but never marked as such
- **Decision by omission:** Not writing an ADR because "everyone knows" — they won't in 6 months
