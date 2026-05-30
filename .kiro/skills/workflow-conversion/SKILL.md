---
name: workflow-conversion
description: >
  Convert external workflows, processes, runbooks, or documented procedures into the Agnostic Kiro
  Workflow system. Use this skill when a user provides a document describing how they do something
  (sprint reports, deployment checklists, review processes, onboarding steps) and wants it integrated
  as a skill, steering file, hook, or agent. Also trigger when the user says "convert this",
  "integrate this into the workflow", "turn this into a skill", or drops a process document into context.
triggers: [convert, integrate, turn into, workflow conversion, process, runbook, checklist, procedure, adopt, onboard, import workflow]
---

# Workflow Conversion

Convert external processes into the appropriate Agnostic Kiro Workflow component.

## When This Triggers

A user provides a document (in `.kiro/context/`, pasted inline, or referenced) that describes a process they want automated or integrated. Examples:
- Sprint report generation rules
- Code review checklists
- Deployment runbooks
- Onboarding procedures
- Testing protocols
- Incident response playbooks

## Conversion Decision Tree

Analyze the source document and classify what it should become:

```
Is it a repeatable task with specific steps?
├── Yes → Does it belong to one agent?
│   ├── Yes → Create an AGENT-SPECIFIC SKILL
│   └── No → Does it apply to all agents?
│       ├── Yes → Create a SHARED SKILL
│       └── No → Create MULTIPLE SKILLS (one per agent)
├── Is it a set of rules/conventions (not steps)?
│   ├── Yes → Create a STEERING FILE
│   └── No
├── Is it a reaction to an event (file save, task complete)?
│   ├── Yes → Create a HOOK
│   └── No
└── Is it a distinct role with its own constraints?
    └── Yes → Create a NEW AGENT
```

### Quick Reference

| Source Document Type | Becomes | Location |
|---------------------|---------|----------|
| Step-by-step process for one role | Agent skill | `agents/skills/<agent>/` |
| Cross-cutting checklist | Shared skill | `agents/skills/shared/` |
| Team conventions / formatting rules | Steering file | `.kiro/steering/` |
| "Run X when Y happens" automation | Hook | `.kiro/hooks/` |
| Entirely new role with unique constraints | New agent | `.kiro/agents/` |
| Reference data (not instructions) | Context file | `.kiro/context/` |
| Meta-process (creates/modifies the workflow itself) | Top-level skill | `.kiro/skills/` |

## Conversion Process

### Step 1: Analyze the Source

Read the source document and identify:
1. **Purpose** — What outcome does this process produce?
2. **Trigger** — When/why does someone execute this process?
3. **Steps** — What are the sequential actions?
4. **Inputs** — What data/tools does it need?
5. **Outputs** — What does it produce?
6. **Audience** — Who executes this? (maps to which agent)
7. **Frequency** — One-time, per-sprint, per-ticket, on-demand?

### Step 2: Classify the Target

Based on the analysis, determine what to create (use the decision tree above).

If unclear, ask the user:
> "This process could be a skill for [agent] or a steering file. The difference:
> - Skill: teaches the agent HOW to do this specific task (triggered by keywords)
> - Steering: defines rules that ALWAYS apply (loaded every session)
> Which fits better for your use case?"

### Step 3: Extract and Restructure

Transform the source content into the target format:

**For Skills:**
- Extract triggers from the document's purpose/context
- Convert prose instructions into structured workflow steps
- Identify tool usage patterns (Jira queries, MCP calls, file operations)
- Add error handling for common failure modes
- Define output format

**For Steering:**
- Distill rules into declarative statements
- Remove procedural steps (those belong in skills)
- Keep it concise — steering files should be scannable
- Set the appropriate inclusion mode (always/fileMatch/manual)

**For Hooks:**
- Identify the triggering event
- Determine the action (askAgent or runCommand)
- Define the prompt or command
- Set appropriate file patterns or tool types

**For Agents:**
- Define the role boundary (what it does AND doesn't do)
- Specify output format with frontmatter
- Define interaction protocol (when to block, hand off, or proceed)
- List capabilities and constraints

### Step 4: Create Using Skill-Creator

For skills, always use the skill-creator process:
1. Draft the SKILL.md
2. Create 2-3 test cases
3. Run evals
4. Iterate until passing

For steering/hooks/agents, create directly (no eval loop needed).

### Step 5: Validate

After creation, verify:
- [ ] The converted component triggers correctly on relevant prompts
- [ ] The output matches what the original process would produce
- [ ] Nothing from the source was lost or misinterpreted
- [ ] The component integrates cleanly with existing workflow pieces

## Conversion Patterns

### Pattern: Checklist → Skill

Source:
```
Code Review Checklist:
- Check for SQL injection
- Verify input validation
- Ensure error handling
- Check for hardcoded secrets
```

Becomes a skill with the checklist as structured output the agent produces when reviewing code.

### Pattern: Runbook → Skill + Hook

Source:
```
Deployment Process:
1. Run tests
2. Build artifact
3. Deploy to staging
4. Smoke test
5. Deploy to production
```

Becomes:
- A skill teaching the developer agent the deployment steps
- A `postTaskExecution` hook that runs tests automatically after implementation tasks

### Pattern: Team Rules → Steering

Source:
```
Our team uses MM-DD-YYYY dates.
All PRs need 2 approvals.
We deploy on Tuesdays.
```

Becomes a steering file with `inclusion: always`.

### Pattern: Report Template → Skill

Source:
```
Sprint Report:
- List all bugs by status
- Show workload per engineer
- Flag blockers
- Calculate burndown
```

Becomes a skill for the stakeholder-reporter agent (like the sprint-health-report skill).

### Pattern: Role Description → Agent

Source:
```
The Release Manager:
- Decides what goes into each release
- Coordinates deployment timing
- Communicates release notes to stakeholders
- Manages hotfix prioritization
```

Becomes a new agent definition if the role is distinct enough. Otherwise, becomes skills on existing agents (stakeholder-reporter for communication, developer for deployment).

## New Agent Validation

Before creating a new agent, run through this checklist. All 4 criteria must be met — if any fail, the process should become a skill on an existing agent instead.

### Criteria

| # | Question | Must Be |
|---|----------|---------|
| 1 | Does this role have **unique constraints** that conflict with existing agents? | Yes |
| 2 | Does it need its own **output format** distinct from all current agents? | Yes |
| 3 | Would it be invoked **independently** (not always as part of another agent's work)? | Yes |
| 4 | Would it require **3+ skills** on an existing agent to approximate the behavior? | Yes |

### Disqualifiers (do NOT create a new agent if)

- The role only applies to one specific task → make it a skill
- It's a subset of an existing agent's responsibilities → make it a skill
- It would only ever be called by one other agent → make it a skill on that agent
- The "role" is really a process, not a persona → make it a skill or hook
- Adding it would create routing ambiguity (overlapping keywords with existing agents)

### Validation Process

1. **Name the role** — Can you describe it in one sentence without overlapping existing agents?
2. **Define boundaries** — Write the "Does NOT" list. If it overlaps heavily with an existing agent, stop.
3. **Check routing** — Add the proposed keywords to the routing table. Do they conflict with existing entries?
4. **Simulate** — Take 3 realistic prompts that would route to this agent. Could an existing agent + skill handle them equally well?
5. **Ask the user** — Present the analysis: "This could be a new agent OR a skill on [existing agent]. Here's the trade-off: [explanation]. Which do you prefer?"

### Example: Pass

> "We need a Release Manager that decides what goes into each release, coordinates timing, and manages hotfix prioritization."

- Unique constraints? Yes — it makes release decisions (no existing agent does this)
- Unique output? Yes — release plans, go/no-go decisions, hotfix priority lists
- Independent invocation? Yes — "what's in the next release?" routes here directly
- 3+ skills needed? Yes — release planning, hotfix triage, deployment coordination, release notes

**Result:** Create new agent.

### Example: Fail

> "We need a Code Reviewer agent that checks code quality, naming, and security."

- Unique constraints? No — developer already reviews code, security-reviewer handles security
- Unique output? No — same checklist format as existing code-review-standards skill
- Independent invocation? Debatable — "review this code" could route to developer or security-reviewer
- 3+ skills needed? No — one shared skill (code-review-standards) already covers this

**Result:** Don't create agent. Enhance the existing `code-review-standards` shared skill instead.

## What NOT to Convert

Some things should stay as context files rather than being converted:
- Raw data (logs, traces, spreadsheets) → keep in `.kiro/context/`
- One-time reference material → keep in `.kiro/context/`
- External API specs → keep in `.kiro/context/` (reference from skills)
- Meeting notes → keep in `.kiro/context/` (temporary)

## Examples

| Source | Converted To | Rationale |
|--------|-------------|-----------|
| `scrum-master-rules.md` | `sprint-health-report` skill (stakeholder-reporter) | Repeatable process, single agent, specific output format |
| "Use MM-DD-YYYY dates everywhere" | Steering file (workflow-conventions.md) | Convention, applies to all agents, always active |
| "Run lint after every file edit" | Hook (fileEdited → runCommand) | Event-triggered automation |
| "How to search the O&R codebase" | `oar-backend-codebase` skill (developer) | Domain knowledge, single agent, tool usage patterns |
| "Our code review standards" | Shared skill (code-review-standards) | Checklist, multiple agents need it |
