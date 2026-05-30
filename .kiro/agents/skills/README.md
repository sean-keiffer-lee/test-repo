# Agent Skills

Skills extend agent capabilities with domain-specific knowledge, patterns, and instructions.

## Adding a Skill

1. Create a `.md` file in the appropriate agent subfolder (e.g., `developer/react-patterns.md`)
2. Include the required frontmatter:

```markdown
---
name: my-skill-name
description: What this skill provides
triggers: [keyword1, keyword2, keyword3]
---

# Skill content here
Instructions, patterns, examples, checklists, etc.
```

3. The agent will automatically pick up skills from its folder + `shared/`

## Directory Structure

```
skills/
├── developer/          # Skills for the Developer agent
├── qa-engineer/        # Skills for the QA Engineer agent
├── security-reviewer/  # Skills for the Security Reviewer agent
├── solution-architect/ # Skills for the Solution Architect agent
├── requirements-analyst/ # Skills for the Requirements Analyst agent
├── technical-writer/   # Skills for the Technical Writer agent
├── stakeholder-reporter/ # Skills for the Stakeholder Reporter agent
└── shared/             # Skills available to ALL agents
```

## Frontmatter Fields

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Unique skill identifier |
| `description` | Yes | What the skill provides (shown to orchestrator) |
| `triggers` | Yes | Keywords that activate this skill for a task |

## Tips

- Keep skills focused — one concept per skill file
- Use `triggers` to help the orchestrator match skills to tasks
- Put cross-cutting concerns (code standards, review checklists) in `shared/`
- Agent-specific patterns (React for developer, OWASP for security) go in agent folders
