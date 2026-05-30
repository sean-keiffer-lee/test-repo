---
name: output-formatting
description: >
  Standard formatting rules for all workflow artifacts — YAML frontmatter, markdown structure,
  tables, naming conventions, and concise writing. Use this skill whenever producing any output
  document, report, findings, action plan, or artifact that will be saved to the workflow folder.
  Also trigger when the task involves writing structured markdown, creating tables, or formatting
  information for human consumption. This ensures consistency across all agents.
triggers: [artifact, report, document, findings, output, format, markdown, frontmatter, write, create file, action plan, summary]
---

# Output Formatting

Standard formatting conventions for all workflow artifacts. Every agent follows these rules when producing output documents.

## YAML Frontmatter (Mandatory)

Every file in the workflow folder starts with frontmatter. This is how the orchestrator tracks, routes, and resumes work.

```yaml
---
agent: <agent-name>
workflow_id: wf-MM-DD-YYYY-NNN
task_id: task-<descriptive-slug>
status: completed | blocked | needs-handoff
handoff_to: [agent-name]  # only when needs-handoff
confidence: high | medium | low
timestamp: MM-DD-YYYY HH:MM
---
```

**Why this matters:** Without frontmatter, artifacts become orphaned. The orchestrator can't find them, resume them, or chain them to other tasks. Always include it.

## Document Structure

Every artifact follows this skeleton:

```markdown
# Title — Clear, Specific

## Summary
1-2 sentences. What was done, what was found, or what's recommended.
Enough for the orchestrator to route without reading the full document.

## Findings / Content
The detailed work product. Tables, analysis, code, whatever the task requires.

## Recommendations
Actionable next steps. What should happen next and who should do it.

## Handoff Requests (optional)
Only if another agent needs to pick up work from here.
```

## Writing Style

- **Concise over verbose.** State conclusions first, then evidence.
- **One idea per paragraph.** Short paragraphs (2-4 sentences max).
- **Active voice.** "The system throws an error" not "An error is thrown by the system."
- **Specific over vague.** "3 tickets are unassigned" not "some tickets lack owners."
- **No filler.** Cut "it should be noted that", "in order to", "as mentioned previously."

## Tables

Use tables for structured data. They're scannable and compact.

```markdown
| Key | Summary | Status | Assignee | Priority |
|-----|---------|--------|----------|----------|
| HPS-140546 | Batch manager warning | Build | Stanley Law | Blocker |
```

Rules:
- Always include a header row
- Align columns for readability (pipes don't need to align in source, but it helps)
- Keep cell content short — link to details rather than inlining paragraphs
- Use consistent column ordering across similar tables in the same document

## Code Blocks

Use fenced code blocks with language identifiers:

````markdown
```csharp
public void ProcessTask(TaskInfo task) { ... }
```
````

For shell commands or JQL:
````markdown
```sql
sprint = 174865 AND status != Closed AND priority = Blocker
```
````

## Naming Conventions

| Element | Format | Example |
|---------|--------|---------|
| Workflow ID | `wf-MM-DD-YYYY-NNN` | `wf-05-22-2026-001` |
| Task ID | `task-<descriptive-slug>` | `task-initial-findings` |
| File name | `<workflow-id>-<task-id>.md` | `wf-05-22-2026-001-task-initial-findings.md` |
| Folder | `<task-id>/` | `task-initial-findings/` |
| Timestamps | `MM-DD-YYYY HH:MM` | `05-26-2026 14:30` |

## Date Format

Always use `MM-DD-YYYY` (not ISO 8601, not YYYY-MM-DD).

- In frontmatter: `timestamp: 05-26-2026 14:30`
- In prose: "Created on 05-26-2026"
- In workflow IDs: `wf-05-26-2026-001`

## Lists

Use bullet points for unordered items, numbered lists for sequences or priorities.

```markdown
## Unordered (no sequence matters)
- Item A
- Item B
- Item C

## Ordered (sequence matters)
1. First, do this
2. Then do this
3. Finally, verify
```

## Headings

- `#` — Document title (one per file)
- `##` — Major sections (Summary, Findings, Recommendations)
- `###` — Subsections within a major section
- `####` — Rarely needed. If you're this deep, consider restructuring.

## Emphasis

- **Bold** for key terms on first use, important values, or warnings
- *Italic* for file names, variable names in prose, or slight emphasis
- `Code` for ticket keys, field names, status values, file paths

## Length Guidelines

| Artifact Type | Target Length |
|---------------|-------------|
| Summary section | 1-3 sentences |
| Initial findings | 200-500 words |
| Action plan | 300-800 words |
| Full report | 500-1500 words |
| Sprint health report | 800-2000 words |

These are guidelines, not hard limits. Completeness beats brevity when the content is dense.
