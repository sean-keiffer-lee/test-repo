---
name: comprehensive-review
description: >
  Perform a full PR-style code review covering security, performance, best practices, and
  maintainability — not just security alone. Use this skill when the user asks for "review this PR",
  "code review", "review the changes", or "automated PR review". Extends beyond security-only
  reviews to catch performance issues, code smells, and standards violations.
triggers: [code review, PR review, review changes, review the code, automated review, comprehensive review, performance review, best practices, code quality, lint check]
---

# Comprehensive Review

A complete code review covering security, performance, correctness, and maintainability.

## When This Triggers

Use when the user wants a full review — not just one dimension. If the user asks specifically for "security review" or "performance review" alone, scope accordingly.

## Review Dimensions

### 1. Security (OWASP Top 10 baseline)

- [ ] Input validation at trust boundaries
- [ ] SQL injection (parameterized queries)
- [ ] XSS prevention (output encoding)
- [ ] Authentication checks on protected paths
- [ ] Authorization (per-resource, not just role)
- [ ] Secrets handling (no hardcoded credentials, no logging)
- [ ] Dependency vulnerabilities (known CVEs)
- [ ] Cryptographic correctness (if applicable)

### 2. Performance

- [ ] N+1 query patterns
- [ ] Unnecessary loops or recursion
- [ ] Synchronous I/O in async contexts
- [ ] Memory leaks (event listeners, subscriptions, timers)
- [ ] Excessive allocations (string concat in loops, etc.)
- [ ] Caching opportunities missed
- [ ] Pagination on large collections

### 3. Correctness

- [ ] Null/undefined handling
- [ ] Off-by-one errors
- [ ] Race conditions
- [ ] Error handling (no swallowed exceptions)
- [ ] Edge cases covered
- [ ] Logic matches requirements

### 4. Maintainability

- [ ] Function size (single responsibility)
- [ ] Naming clarity
- [ ] Comments only for complex logic (not obvious code)
- [ ] No dead code or commented-out blocks
- [ ] No magic numbers (extract constants)
- [ ] Public API surface minimal

### 5. Conventions

- [ ] Matches existing project patterns
- [ ] Consistent naming with codebase
- [ ] Imports organized
- [ ] No mixing of paradigms (e.g., callback hell next to async/await)

## Severity Levels

| Severity | Meaning | Example |
|----------|---------|---------|
| Critical | Security vulnerability or data corruption risk | SQL injection, hardcoded secret |
| High | Likely production issue | N+1 query in hot path, race condition |
| Medium | Code smell with real impact | Function too long, missing error handling |
| Low | Style or minor consistency | Naming inconsistency, missing comment |
| Info | Suggestion or observation | "Consider extracting this" |

## Workflow

### Step 1: Identify Scope

What's being reviewed?
- Specific files (PR diff)
- Entire feature
- Specific module
- Recent changes (since X commit)

### Step 2: Read the Code

Use file tools to read all in-scope files. Quote specific lines when reporting findings.

### Step 3: Apply the Checklist

Walk through each dimension. Don't just list violations — note positive findings too (security measures that are correctly implemented).

### Step 4: Prioritize Findings

Sort by severity. Critical/High findings appear first. Don't pad with minor issues if the code is mostly good.

### Step 5: Provide Actionable Remediation

For each finding:
- Quote the problematic code
- Explain the issue
- Show the recommended fix (or describe it specifically)

## Output Format

```markdown
## Comprehensive Review: <Subject>

### Files Reviewed
- file1.ts (lines X-Y)
- file2.cs (lines A-B)

### Summary
[1-2 sentences: overall assessment]

### Critical Findings (must fix)
| ID | File:Line | Issue | Fix |
|----|-----------|-------|-----|
| C-1 | ... | ... | ... |

### High Severity
[same table format]

### Medium Severity
[same table format]

### Low / Info
[bullet list, no table needed]

### Positive Findings
- [things done well]

### Test Coverage Observations
[gaps if any]

### Recommendations
- [structural suggestions, refactoring opportunities]
```

## Constraints

- **Read the code first.** Never review without quoting specific lines.
- **Be specific.** "This could be slow" is bad. "This loop calls the database N times where N = items.length, causing N+1 query pattern. Replace with a batch query." is good.
- **Severity honesty.** Not everything is critical. Padding with high-severity findings reduces signal.
- **No bikeshedding.** Don't flag every style preference. Focus on substance.
- **Acknowledge good code.** Positive findings matter — they confirm the dev got things right.

## What This Skill Does NOT Do

- Implement the fixes (that's the developer)
- Run the code (no execution, just analysis)
- Replace human review entirely (humans should still spot-check critical findings)
- Review tests (test review is its own scope — focus on production code unless explicitly asked)
