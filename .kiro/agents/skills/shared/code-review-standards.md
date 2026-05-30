---
name: code-review-standards
description: Common code quality expectations and review checklist for all agents
triggers: [review, quality, standards, code-review, best-practices]
---

# Code Review Standards

## Quality Checklist

- [ ] Code is readable without comments explaining the obvious
- [ ] Functions are small and focused (single responsibility)
- [ ] Naming is clear and consistent with project conventions
- [ ] Error handling is explicit — no swallowed exceptions
- [ ] Input validation exists at trust boundaries
- [ ] No hardcoded secrets, credentials, or environment-specific values
- [ ] No dead code or commented-out blocks
- [ ] Dependencies are necessary and pinned to versions

## Structural Checks

- [ ] Files are focused — one concept per file where practical
- [ ] Imports are organized and unused imports removed
- [ ] Public API surface is minimal (don't expose internals)
- [ ] Interfaces are used at module boundaries
- [ ] Circular dependencies are absent

## Security Baseline

- [ ] User input is validated before use
- [ ] SQL queries are parameterized
- [ ] Authentication checks are present on protected routes
- [ ] Sensitive data is not logged
- [ ] HTTPS is enforced for external communication

## Performance Baseline

- [ ] No N+1 query patterns
- [ ] Large collections are paginated
- [ ] Expensive operations are cached where appropriate
- [ ] Async operations don't block unnecessarily
