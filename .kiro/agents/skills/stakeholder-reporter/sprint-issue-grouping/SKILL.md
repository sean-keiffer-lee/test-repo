---
name: sprint-issue-grouping
description: Use before each sprint to group backlog issues by shared root cause or functional area for refinement and stakeholder reporting
triggers:
  - sprint planning
  - refinement
  - grouping
  - cluster
  - next sprint
  - backlog
  - issue grouping
---

# Sprint Issue Grouping

## Overview

Before each sprint, the team needs a clear picture of how backlog issues relate to each other. Grouping issues by shared root cause or functional area enables:
- Efficient batch fixing (one code change resolves multiple tickets)
- Better sprint capacity planning (grouped issues are faster to resolve)
- Clear stakeholder communication (themes instead of ticket lists)
- Smarter assignment (one developer owns a cluster end-to-end)

## When to Use

Use this skill when:
- Preparing issues for the next sprint from a refinement backlog
- The PO asks for a sprint summary or stakeholder report
- You need to identify which issues share root causes
- Sprint planning needs capacity estimates based on grouping efficiency

## Process

### Step 1: Gather Sprint Issues

1. Identify the target sprint or backlog (e.g., "Ready for Refinement" sprint)
2. Pull all issues with key fields: `key`, `summary`, `issuetype`, `priority`, `labels`, `assignee`, `status`
3. Note the total count and composition (Bug vs Internal Defect, priority distribution)

### Step 2: Classify Issue Types

Distinguish between:
- **Bug** — Customer-reported issues escalated through support. These are the highest priority because they directly impact customers.
- **Internal Defect** — Issues found by internal QA before customers encounter them. Proactive quality work.

Note which epics the Internal Defects belong to (e.g., Phase 1 sustaining, Responsive Controls sustaining).

### Step 3: Group by Root Cause or Functional Area

For each issue, determine its grouping based on:

1. **Shared root cause** (highest value) — Multiple tickets caused by the same code defect. A single fix resolves all.
   - Look for: same control name in labels, same page/module, same symptom pattern
   - Check kirofindings if available for confirmed shared root causes

2. **Shared functional area** (medium value) — Issues in the same UI component or module. May not share exact root cause but benefit from being worked together.
   - Look for: same labels (e.g., `NewUIButton`, `NewUIDropdown`, `NewUILayoutDesigner`)
   - Look for: same module (Cashiering, Work Management, CDR, GIS)

3. **Standalone** (individual) — Issues with unique root causes that don't cluster with others.

### Step 4: Structure the Groups

For each group, document:

```markdown
## Group N: [Descriptive Name]

**Shared Root Cause**: [One-line description of what's broken and where]
**Primary Fix File(s)**: [Key file(s) that need changes]
**Confidence**: 🟢 High / 🟡 Medium / 🟠 Low
**Shared Fix Possible**: ✅ Yes — single fix / ⚠️ Partial / ❌ No — varied causes

| # | Key | Summary | Type | Priority | Assignee | Status |
|---|-----|---------|------|----------|----------|--------|
```

### Step 5: Add Summary Statistics

Create a summary table showing:
- Issues per group
- Bug vs Internal Defect split per group
- Critical+ count per group
- Whether a shared fix is possible

### Step 6: Recommend Work Order

Prioritize groups for sprint execution:
1. Groups with shared fixes first (maximum tickets closed per code change)
2. Customer-reported Bugs before Internal Defects
3. Critical/Blocker priority before Major
4. Groups with assigned developers before unassigned

## Grouping Heuristics (O&R / IPS Specific)

Based on historical patterns in the O&R codebase:

| Label Pattern | Likely Group |
|---------------|-------------|
| `NewUIButton` | Button/Action menu issues — check `idsButton.ts` |
| `NewUIDropdown` | Dropdown control issues — check `idsDropdown` |
| `NewUICalendar`, `NewUIInput` | Date/input control issues — check `idsTextbox.ts` |
| `NewUILayoutDesigner` | SLD issues — check `ipsProxyManager.js` |
| `NewUITabs` | Tab/navigation lifecycle — check `TaskManagement.js`, `view.js` |
| `NewUIPhase1` + `Regression` | Likely a recent code change broke existing behavior |
| `NewUIOverlapIssue`, `NewUIResponsive` | Layout/positioning — CSS or responsive grid |
| `NewUIEditor` | Rich text editor — check `idsRichTextEditor.ts` |
| `NewUIToast` | Toast/messaging — check toast rendering logic |
| `ResourcesModule` | GIS/Map integration |
| `CustomerServiceModule` | Call Center / Service Request |
| `CashieringModule` | Cashiering module |
| `WorkManagementModule` | Work Order flows |
| `BuildingPermitsModule` | CDR / Building Permits |

## Output Format

The final artifact should be saved as a workflow artifact with:
- YAML frontmatter (agent, workflow_id, task_id, status, confidence, timestamp)
- Title: "Issue Grouping — [Sprint Name] ([N] Issues)"
- All groups with tables
- Summary statistics table
- Recommended work order

## Example Grouping (from Sprint Vielle Refinement)

See: `wf-2026-05-22-001/requirements-analyst/2026-05-22T06-00-00Z-issue-grouping.md`

That artifact grouped 52 issues into 12 clusters, identifying that Groups 1-4 (18 issues) could be resolved with ~4-5 focused code changes — a third of sprint capacity knocked out early.

## Tips

- If kirofindings exist for the issues, use them to confirm shared root causes (high confidence grouping)
- Without kirofindings, group by labels and symptoms (medium confidence)
- Always call out which groups have "cascading fix" potential — this is the key insight for stakeholders
- Keep the stakeholder version outcome-focused (what customers see fixed), keep the dev version root-cause-focused (what files to change)
