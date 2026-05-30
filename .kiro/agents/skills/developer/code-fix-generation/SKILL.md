---
name: code-fix-generation
description: >
  Generate PR-ready code fixes from investigation findings. Use this skill when a bug has been
  investigated and a fix needs to be implemented as actual code changes (not just an action plan).
  Triggers on prompts like "implement the fix", "generate a PR for HPS-XXXXX", "write the code
  changes for this bug", "create a diff for this issue".
triggers: [implement fix, generate PR, write fix, code change, diff, patch, apply fix, fix code, PR draft]
---

# Code Fix Generation

Transform investigation findings into PR-ready code changes.

## When This Triggers

After a bug investigation produces an action plan (root cause + fix approach + target files), this skill takes the next step: generating the actual code diff.

Example flow:
1. Investigation skill identifies: "HPS-139587 — `idsTextbox._lastFocusEdit` not initialized for read-only fields"
2. Action plan specifies: "Remove the read-only guard in `_setupEvents()` focus handler"
3. **This skill produces:** the actual code change with before/after, tests to run, and PR description

## Required Inputs

Before generating a fix, ensure you have:

| Input | Source | Required |
|-------|--------|----------|
| Target file path | Action plan | Yes |
| Method/function to modify | Action plan | Yes |
| Current implementation | Read the file directly | Yes |
| Fix description | Action plan | Yes |
| Test approach | QA Engineer or co-derived | Recommended |

If any required input is missing, set `status: blocked` and request it.

## Workflow

### Step 1: Read the Current Code

Read the target file using available file tools or MCP code fragment retrieval. Quote the exact current implementation.

### Step 2: Generate the Diff

Produce a unified diff or before/after block:

```diff
- if (!this.isReadOnly()) {
-     this._lastFocusEdit = this.getControlValue();
- }
+ this._lastFocusEdit = this.getControlValue();
```

### Step 3: Explain the Change

Brief explanation of WHY the change works:
- What was wrong with the original
- What the new code does differently
- Why the new behavior is correct

### Step 4: Identify Test Coverage

List test scenarios that should pass after the fix:
- The original bug reproduction (must now succeed)
- Existing behavior that must not regress
- Edge cases the fix might affect

### Step 5: Draft PR Description

Generate a PR description in the team's standard format:

```markdown
## Summary
Fixes HPS-XXXXX — [one-line description]

## Root Cause
[1-2 sentences]

## Change
[1-2 sentences describing the fix]

## Testing
- [ ] Reproduction case verified
- [ ] Regression tests pass
- [ ] Specific edge cases covered

## Related
- Jira: HPS-XXXXX
- Investigation: [path to findings]
```

## Output Format

```markdown
## Code Fix: HPS-XXXXX

### File: <path/to/file>

**Before:**
```<lang>
[current code]
```

**After:**
```<lang>
[new code]
```

**Why:** [explanation]

### Test Coverage
- [scenarios]

### PR Description
[draft]
```

## Constraints

- **No speculation.** Only generate fixes when the root cause is known and the action plan is clear.
- **One fix per skill invocation.** If multiple files need changes, generate them sequentially with clear scope per file.
- **Preserve existing patterns.** Match the surrounding code style, naming, error handling.
- **No new dependencies.** If a fix would require a new library, flag it as needs-handoff to solution-architect.
- **Reversible changes only.** Fixes should be implementable as a single PR that can be reverted cleanly.

## What This Skill Does NOT Do

- Investigate root causes (that's the investigation phase, before this)
- Write tests (handoff to qa-engineer with `test-code-generation` skill)
- Deploy the fix (out of scope — humans deploy)
- Modify multiple unrelated files (split into separate fixes)
