---
name: issue-clustering
description: >
  Automatically group Jira tickets by shared root cause, affected files, or semantic similarity.
  Use this skill when faced with a large set of tickets that need triage organization, when planning
  sprint work, or when the user asks to "group these tickets", "find related issues", "cluster bugs",
  or "find the common root cause across these tickets".
triggers: [group tickets, cluster bugs, related issues, common root cause, triage, group by, similar tickets, ticket grouping, organize tickets]
---

# Issue Clustering

Group related tickets to enable shared-fix efficiency and surface root cause patterns.

## When This Triggers

- User has 10+ tickets and needs to organize them
- Planning a sprint and wants to identify shared-fix opportunities
- Investigating whether multiple reports describe the same underlying issue
- Pre-assignment phase of work distribution

## Clustering Strategies

Pick the right strategy based on the task:

| Strategy | When to Use | Signal Source |
|----------|-------------|---------------|
| **Root cause** | Bug-heavy backlog | Stack traces, error messages, affected method |
| **Affected file** | Code-related tickets | File paths in descriptions, git history |
| **Semantic similarity** | Mixed ticket types | Summary + description text similarity |
| **User journey** | UX bugs | Page/feature mentioned (Login, Search, Checkout) |
| **Component** | Architecture-aligned | System component (frontend, API, DB, infra) |

## Workflow

### Step 1: Gather Tickets

Get the ticket set:
- From a JQL query (e.g., active sprint, label, project)
- From a list provided by the user
- From an existing context file

For each ticket, fetch: key, summary, description, labels, priority, status.

### Step 2: Choose Clustering Strategy

Default to **multi-pass** for unfamiliar sets:
1. First pass: cluster by affected file/module if mentioned
2. Second pass: cluster remaining by error message similarity
3. Third pass: cluster remaining by semantic similarity of summary

### Step 3: Identify Clusters

For each cluster:
- Name it (e.g., "Group 1: Action Button Menu Issues")
- State the shared root cause or theme
- List member tickets
- Estimate confidence (high/medium/low) that they truly share a fix

### Step 4: Surface Standalones

Tickets that don't fit any cluster go into "Standalone — needs individual investigation."

### Step 5: Recommend Order of Work

Suggest which clusters to tackle first based on:
- Shared-fix efficiency (one fix → many tickets closed)
- Priority distribution (clusters with Blockers/Criticals first)
- Effort vs. impact

## Output Format

```markdown
## Issue Clustering Results

**Total tickets analyzed:** N
**Clusters identified:** M
**Standalone tickets:** K

### Cluster Summary

| Cluster | Tickets | Shared Cause | Confidence | Suggested Owner |
|---------|---------|--------------|------------|-----------------|
| 1. ... | 5 | idsButton setNewCommands guard | High | TBD |
| 2. ... | 4 | RTE getControlValue isEmpty regex | High | TBD |

### Cluster Details

#### Cluster 1: Action Button Menu Issues
**Shared Root Cause:** [specific code-level cause]
**Primary Fix File:** [path]
**Confidence:** High — single fix resolves all
**Tickets:**
| Key | Summary | Priority | Status |
|-----|---------|----------|--------|

[repeat for each cluster]

### Standalone Tickets

| Key | Summary | Why Standalone |
|-----|---------|----------------|

### Recommended Work Order

1. [Cluster X] — N tickets, single fix, high confidence
2. [Cluster Y] — ...
```

## Confidence Calibration

Set confidence based on evidence:

| Confidence | Evidence Required |
|-----------|-------------------|
| **High** | Same error message + same file/method, or stack traces match |
| **Medium** | Same component/page + similar symptoms |
| **Low** | Semantic similarity only, no code-level confirmation |

Lower confidence does NOT mean don't cluster — it means flag for verification before assigning a single owner to the whole cluster.

## Constraints

- **Don't force clusters.** If tickets aren't related, leave them standalone.
- **Quote evidence.** "These share the same error: 'duplicate Control ID'" is better than "these look similar."
- **Acknowledge uncertainty.** When confidence is low, say so and recommend the cluster be verified before assignment.
- **Preserve original tickets.** Don't merge or modify Jira tickets — clustering is informational, not destructive.

## What This Skill Does NOT Do

- Modify Jira tickets (no automatic linking, merging, or status changes)
- Assign owners (that's a separate concern — produce the cluster, let the user assign)
- Investigate root causes deeply (that's per-ticket investigation)
- Generate fixes (that's developer with code-fix-generation)
