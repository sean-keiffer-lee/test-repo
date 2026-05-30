---
skill: sprint-health-report
iteration: 1
date: 05-26-2026
overall_result: pass
---

# Sprint Health Report Skill — Eval Results (Iteration 1)

## Environment

- Board: OAR Bug Busters (ID 4804)
- Sprint: Sprint 10 (ID 174865, active)
- Total Issues: 48
- Date: 05-26-2026

## Test Case 1: Full Sprint Health Report

**Prompt:** "generate a sprint health report for the bug buster team's current sprint"

**Result:** ✅ Pass

**What worked:**
- Resolved board via `get_agile_boards` (board_name="Bug Busters")
- Found active sprint via `get_sprints_from_board` (state="active")
- Fetched all 48 issues via `get_sprint_issues`
- Grouped by status, type, assignee, priority
- Identified blockers and unassigned critical tickets
- Produced alerts section with actionable items

**Gaps:**
- Did not check for "work started but status not updated" (section 1.3) — would need comment inspection
- Did not check changelogs for backward transitions (section 1.5)
- Dev Engineer custom field not queried (would need `search_fields` first)

## Test Case 2: Targeted — Stuck/Blocked/Overloaded

**Prompt:** "are there any tickets stuck in review or blocked in our current sprint? also check if anyone is overloaded"

**Result:** ✅ Pass

**What worked:**
- Recognized as targeted sprint health check (not full report)
- Queried Review and Blocked statuses directly via JQL
- Found On Hold ticket as potential blocked item
- Produced workload table with active ticket counts per engineer
- Correctly noted no engineer exceeds >5 threshold
- Flagged 9 unassigned tickets as concern

**Gaps:**
- None significant for this scope

## Test Case 3: End-of-Sprint Summary

**Prompt:** "sprint is ending friday, give me a summary of where we stand — what's closing, what's carrying over"

**Result:** ✅ Pass

**What worked:**
- Recognized end-of-sprint framing
- Produced burndown with completion rate projection
- Listed completed items (26) with highlights
- Identified likely carryover (22) with risk levels
- Separated "may close by Friday" (Test status) from "likely carryover"
- Provided concise 3-sentence summary

**Gaps:**
- Sprint end date not verified from Jira (assumed "Friday" from user prompt)
- No historical velocity comparison (would need prior sprint data)

## Overall Assessment

The skill triggers correctly on all 3 prompt variations and produces appropriately scoped output. The workflow (board → sprint → issues → analysis) works end-to-end. Main improvement areas:

1. **Section 1.3** (work started, status not updated) requires inspecting comments for PR/commit links — expensive but valuable
2. **Section 1.5** (moved back to development) requires `expand=changelog` — adds API calls but detects regressions
3. **Dev Engineer field** needs to be resolved via `search_fields` for proper workload grouping by the custom field vs assignee

These are enhancements for iteration 2, not blockers.
