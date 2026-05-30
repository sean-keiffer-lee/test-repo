---
inclusion: manual
---

# Scrum Master Sprint Health Report Rules

These rules define the structure and checks for generating a Sprint Health Report. Configuration (project, boardId, sprintName, devEngineerField) is read from `scrum-reports/config.json`.

## 1. DEFECTS & BUGS

### 1.0 Defects/Bugs Summary
- List all defects/bugs in the sprint that are NOT in Closed status
- Group by current status

### 1.1 Sprint Commitment
- Count total defects/bugs in the sprint (issueType in (Bug, Defect) AND sprint = "{sprintName}")

### 1.2 Missing Details
- List tickets where any of these are empty: Dev Engineer (devEngineerField), assignee, Planned Version, or teams

### 1.3 Work Started But Status Not Updated
- Tickets with status in (Open, Approved) that have comments containing merge request/PR/commit links
- Flag these as "status needs updating"

### 1.4 Stuck in Review
- Tickets in "Review" status for more than 1 day

### 1.5 Moved Back to Development
- Tickets that transitioned from Review or Test back to Development
- Use changelogs to detect backward transitions

### 1.6 High Priority
- List all Blocker and Critical priority tickets
- Flag any that are unassigned

### 1.7 Blocked Dependencies
- Tickets that are blocked where the blocking ticket isn't progressing

### 1.8 Weekly Engineer Workload
- Group tickets by Dev Engineer field where duedate is within this week

### 1.9 Sprint Burndown
- Compare total tickets vs completed tickets vs remaining days in sprint
- Alert if off-track

### 1.10 Sprint Scope Changes
- Tickets added after sprint start
- Tickets removed from sprint

## 2. STORIES & SUB-TASKS

### 2.1 Sprint Commitment
- Count total stories in the sprint

### 2.2 Stories Closed with Open Sub-tasks
- Stories in Done/Closed status where child sub-tasks are still open

### 2.3 Deliverables Checklist Missing
- Stories missing any of: Requirements list, Design, Functional Demo, Stakeholder Assurance, Test Cases, Quality Assurance
- Check description or custom fields for these items


## 3. END-OF-SPRINT SUMMARY (if applicable)
- Completed vs planned
- Carryover items

## Report Format
- Use clear counts, tables, and ticket links
- Write output to `scrum-reports/sprint-report-{today's date}.md`
