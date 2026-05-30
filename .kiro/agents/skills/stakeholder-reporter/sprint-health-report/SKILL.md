---
name: sprint-health-report
description: >
  Generate a comprehensive Sprint Health Report from Jira data. Use this skill whenever the user asks
  about sprint status, sprint health, burndown, team workload, sprint summary, scrum report, or wants
  to check how the current sprint is going. Also trigger when the user mentions checking for stuck tickets,
  scope changes, blocked items, or engineer workload distribution — even if they don't say "sprint report"
  explicitly. This skill queries Jira boards, sprints, and issues to produce a structured health check.
triggers: [sprint, health report, burndown, scrum, sprint status, workload, carryover, sprint summary, sprint check, scope changes, blocked tickets, stuck in review]
---

# Sprint Health Report

Generate a structured sprint health report by querying Jira and analyzing ticket states, transitions, and team workload.

## Configuration

The report requires these parameters. Check `scrum-reports/config.json` first. If it doesn't exist, ask the user for:
- **project**: Jira project key (e.g., "HPS")
- **boardId**: Scrum board ID (find via `get_agile_boards`)
- **sprintName**: Target sprint name (or "active" for current)
- **devEngineerField**: Custom field ID for Dev Engineer (find via `search_fields` with keyword "engineer")

On first run, save the config so future reports don't need to ask again:
```json
{
  "project": "HPS",
  "boardId": "123",
  "sprintName": "active",
  "devEngineerField": "customfield_10100"
}
```

## Report Generation Workflow

### Step 0: Resolve Sprint

1. If sprintName is "active", call `get_sprints_from_board(board_id, state="active")` to get the current sprint
2. Note the sprint ID, name, start date, and end date

### Step 1: Fetch All Sprint Issues

```
get_sprint_issues(sprint_id, fields="*all", limit=50)
```
Paginate if needed. Collect all issues in the sprint.

### Step 2: Classify Issues

Split into:
- **Defects/Bugs**: issueType in (Bug, "Internal Defect")
- **Stories**: issueType = Story
- **Sub-tasks**: issueType = Sub-task
- **Other**: everything else

### Step 3: Generate Report Sections

Process each section below. Use JQL searches and issue data to populate.

---

## Report Sections

### 1. DEFECTS & BUGS

**1.0 Summary** — Count by status (Open, Approved, Development, Review, Test, Closed). List non-closed tickets with key, summary, assignee, status.

**1.1 Sprint Commitment** — Total defect/bug count in sprint.

**1.2 Missing Details** — Tickets where Dev Engineer, assignee, Planned Version, or team is empty. These are incomplete and need attention.

**1.3 Work Started But Status Not Updated** — Tickets in Open/Approved status that have comments containing merge request, PR, or commit links. Flag as "status needs updating" because work has clearly started.

**1.4 Stuck in Review** — Tickets in "Review" status for more than 1 business day. Use the `updated` field or changelog to determine how long.

**1.5 Moved Back to Development** — Tickets that transitioned backward (Review → Development, or Test → Development). Use `expand=changelog` to detect these transitions.

**1.6 High Priority** — All Blocker and Critical tickets. Flag any that are unassigned.

**1.7 Blocked Dependencies** — Tickets with "Blocked" status or blocked links where the blocking ticket isn't progressing.

**1.8 Weekly Engineer Workload** — Group tickets by Dev Engineer field. Show count per engineer. Flag anyone with >5 active tickets as potentially overloaded.

**1.9 Sprint Burndown** — Compare: total tickets, completed (Closed), remaining, days left in sprint. Alert if completion rate suggests the sprint is off-track.

**1.10 Sprint Scope Changes** — Tickets added after sprint start date (check `created` vs sprint startDate). Tickets removed (harder to detect — note as limitation).

### 2. STORIES & SUB-TASKS

**2.1 Sprint Commitment** — Total story count.

**2.2 Stories Closed with Open Sub-tasks** — Stories in Done/Closed where child sub-tasks are still open. Use `search(jql="parent = KEY AND status != Closed")`.

**2.3 Deliverables Checklist** — Stories missing key deliverables in description: Requirements, Design, Functional Demo, Test Cases, Quality Assurance. Check description text for these keywords.

### 3. END-OF-SPRINT SUMMARY

Only include if sprint end date is within 2 days or past:
- Completed vs planned count
- Carryover items (not closed, will roll to next sprint)
- Velocity (if historical data available)

---

## Output Format

Write the report to `scrum-reports/sprint-report-{MM-DD-YYYY}.md` with this structure:

```markdown
# Sprint Health Report: {Sprint Name}
**Generated:** {date}  
**Sprint:** {start} → {end} ({days remaining} days remaining)  
**Total Issues:** {count} | **Closed:** {count} | **Remaining:** {count}

## 🚨 Alerts
- [list critical items needing immediate attention]

## 1. Defects & Bugs
### Summary
[table of tickets by status]

### Missing Details
[table]

### Stuck / Needs Attention
[items from 1.3, 1.4, 1.5]

### High Priority
[table]

### Engineer Workload
[table: engineer | active tickets | in review | blocked]

### Burndown
[progress indicator]

### Scope Changes
[added/removed since sprint start]

## 2. Stories
### Commitment
[count and list]

### Closed with Open Sub-tasks
[list]

### Missing Deliverables
[list]

## 3. Summary (if end-of-sprint)
[completion stats]
```

## Jira Tool Usage

| Need | Tool | Parameters |
|------|------|-----------|
| Find board | `get_agile_boards` | board_name or project_key |
| Get active sprint | `get_sprints_from_board` | board_id, state="active" |
| Get sprint issues | `get_sprint_issues` | sprint_id, fields="*all" |
| Search with JQL | `search` | jql string, expand="changelog" |
| Get issue details | `get_issue` | issue_key, expand="changelog" |
| Find custom fields | `search_fields` | keyword |

## Error Handling

- If board not found: ask user to provide board name or ID
- If no active sprint: list recent sprints and ask which one
- If Dev Engineer field not found: skip workload section, note in report
- If pagination needed (>50 issues): loop with start_at increments

## Tips

- Run the report at the start of standup for maximum usefulness
- The "Alerts" section at the top should contain only items needing immediate action (blocked, stuck >2 days, unassigned criticals)
- Keep tables concise — ticket key + summary + assignee + status is enough for most sections
