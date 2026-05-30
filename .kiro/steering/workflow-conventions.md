---
inclusion: manual
---

# Workflow Conventions

Shared conventions for the multi-agent SDLC workflow system. All agents reference this file for consistent behavior.

## Output Format

All workflow artifacts **must** include YAML frontmatter. This is mandatory for every file in the workflow folder — it enables the orchestrator and agents to reference, resume, and route based on prior outputs.

```yaml
---
agent: <agent-name>
workflow_id: wf-MM-DD-YYYY-NNN
task_id: task-NNN
status: completed | blocked | needs-handoff
handoff_to: [agent-name, ...]  # optional, only when needs-handoff
confidence: high | medium | low
timestamp: MM-DD-YYYY HH:MM
---
```

**Frontmatter is required because:**
- Users reference artifacts by workflow-id or task-id in prompts
- The orchestrator uses frontmatter to locate, resume, and chain tasks
- Without it, artifacts become orphaned and unroutable

### Required Body Sections

1. `## Summary` — 1-2 sentences for orchestrator routing
2. `## Findings` — detailed analysis or output
3. `## Recommendations` — actionable next steps
4. `## Handoff Requests` — (optional) what other agents need to do

## Naming Conventions

- **Workflow IDs:** `wf-MM-DD-YYYY-NNN` (e.g., `wf-05-22-2026-001`)
- **Task IDs:** Derive a short descriptive name from the user's prompt. Format: `task-<descriptive-slug>` (e.g., `task-initial-findings`, `task-dev-assignments`, `task-security-review`)
- **Task ID fallback:** If no clear name can be derived from the prompt, ask the user. If unavailable, default to `task-NNN` (sequential number).
- **Agent names:** lowercase, hyphenated (e.g., `requirements-analyst`, `qa-engineer`)

### Task ID Naming Rules

1. **Derive from prompt** — Extract the core action/subject from the user's request
   - "create initial findings on HPS-140246" → `task-initial-findings`
   - "assign issues to developers" → `task-dev-assignments`
   - "write playwright tests for login" → `task-login-e2e-tests`
2. **Ask user** — If the prompt is ambiguous or too broad to name clearly
3. **Default** — `task-NNN` (sequential) as last resort

### Artifact File & Folder Structure (MANDATORY)

Each task gets its own **folder** inside the workflow directory. All artifacts for that task live inside its folder.

```
.kiro/workflow/active/<workflow-id>/
├── manifest.md
├── <task-id>/
│   ├── <workflow-id>-<task-id>.md          # primary artifact
│   ├── <workflow-id>-<task-id>-<sub>.md    # additional artifacts (if needed)
│   └── ...
```

**Examples:**
```
wf-05-22-2026-001/
├── manifest.md
├── task-initial-findings/
│   └── wf-05-22-2026-001-task-initial-findings.md
├── task-dev-assignments/
│   └── wf-05-22-2026-001-task-dev-assignments.md
```

**Rules:**
1. Every task creates a folder named after its task-id
2. Files inside the task folder use `<workflow-id>-<task-id>.md` as the primary artifact name
3. Additional artifacts within the same task append a suffix: `<workflow-id>-<task-id>-<descriptor>.md`
4. The only file at the workflow root level is `manifest.md`
5. If a filename would deviate from this format, **ask the user for confirmation** before creating it
6. The task-id in the filename and folder must match the `task_id` in the file's YAML frontmatter

## Interaction Protocol

1. All agents return output to the orchestrator — never directly to the user
2. Use `handoff_to` in frontmatter when another agent's input is needed
3. Set `status: blocked` when unable to proceed without user input
4. Include `confidence` level to help orchestrator assess reliability
5. Keep chat summary concise (2-3 sentences max); full detail goes to file

## Folder Structure

```
.kiro/
├── context/                          # USER-OWNED: reference material (never modified by agents)
│   ├── README.md
│   ├── <user-supplied-files>
│   └── <subfolders>/
├── workflow/                          # AGENT-OWNED: task tracking & output artifacts
│   ├── active/<workflow-id>/
│   │   ├── manifest.md
│   │   ├── <task-id>/
│   │   │   ├── <workflow-id>-<task-id>.md
│   │   │   └── <workflow-id>-<task-id>-<sub>.md
│   │   └── <task-id>/
│   │       └── ...
│   └── completed/<workflow-id>/...
```

### `context/` — User Input
- You add files here to give agents more information
- Agents read but **never write, modify, or delete** these files
- Persistent until you remove them manually

### `workflow/` — Agent Output
- Agents create manifests, findings, and handoff documents here
- Lifecycle managed by orchestrator (TTL-based cleanup)
- Tracks task progress across multi-agent workflows

## Skill Organization

Skills are organized by agent, with optional sub-directory grouping for teams or domains:

```
.kiro/agents/skills/
├── shared/                          # Cross-cutting (all agents)
│   ├── jira-ticket-workflow/
│   ├── output-formatting/
│   └── escalation-protocol/
├── developer/                       # Developer agent
│   ├── backend/                     # Grouping folder (optional)
│   │   ├── oar-backend-codebase/
│   │   └── systematic-debugging/
│   ├── frontend/                    # Grouping folder (optional)
│   │   └── ids-controls/
│   └── devops/
│       └── deployment-pipelines/
├── solution-architect/
│   └── adr-creation/
└── stakeholder-reporter/
    └── sprint-health-report/
```

### Rules
- Grouping folders are **purely organizational** — they don't affect trigger matching
- The orchestrator scans **recursively** within each agent's skill folder
- A folder is a skill if it contains a `SKILL.md` file
- A folder without `SKILL.md` is treated as a grouping folder (ignored for loading, used for navigation)
- Grouping folders can be named by team (`backend/`, `frontend/`), domain (`auth/`, `reporting/`), or any logical category

## File Path Patterns

```
.kiro/context/<filename>
.kiro/context/<subfolder>/<filename>
.kiro/workflow/active/<workflow-id>/manifest.md
.kiro/workflow/active/<workflow-id>/<task-id>/<workflow-id>-<task-id>.md
.kiro/workflow/active/<workflow-id>/<task-id>/<workflow-id>-<task-id>-<sub>.md
.kiro/workflow/completed/<workflow-id>/...
```

## Workflow Manifest Structure

```markdown
---
workflow_id: wf-MM-DD-YYYY-NNN
created: MM-DD-YYYY HH:MM
status: active | completed | blocked
output_path: <user-specified or default>
ttl_days: 7
---

## Task Plan

| # | Task | Agent | Status | Depends On |
|---|------|-------|--------|------------|
| 1 | ... | ... | pending/in-progress/completed/blocked | — |

## Progress Log

- [MM-DD-YYYY HH:MM] <event description>
```

## Routing Prefixes

- `quick: <request>` — force keyword routing (single agent)
- `plan: <request>` — force full decomposition (multi-agent plan)
- No prefix — hybrid auto-detection (default)

## Cleanup Rules

- Completed workflows move to `completed/` folder
- TTL default: 7 days in `completed/` before deletion
- Active and blocked workflows are never auto-deleted
- User can override TTL per-workflow or trigger manual cleanup
