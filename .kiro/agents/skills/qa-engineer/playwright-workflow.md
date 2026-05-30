---
name: playwright-workflow
description: Multi-step execution workflow for Playwright test creation, execution, and validation using MCP
triggers: [run-tests, execute-tests, test-workflow, validate-ui, browser-test, playwright-run]
---

# Playwright Test Execution Workflow

A structured sub-workflow for the QA Engineer agent to plan, write, execute, and validate Playwright tests — leveraging the Playwright MCP server for browser interaction.

## Workflow Phases

```
1. Analyze → 2. Plan → 3. Write → 4. Validate (MCP) → 5. Execute → 6. Report
```

---

## Phase 1: Analyze

**Input:** Requirements, design docs, developer implementation output

**Actions:**
- Identify testable user flows from requirements (acceptance criteria)
- Map UI components from architect/developer output
- Determine test scope: smoke, regression, visual, or full E2E
- Identify test data requirements

**Output:** List of test scenarios with priority

---

## Phase 2: Plan Test Structure

**Actions:**
- Define page objects needed (one per distinct page/component)
- Define custom fixtures needed (authenticated state, test data)
- Group tests by feature area into spec files
- Identify shared helpers (test data factories, API shortcuts)
- Determine browser matrix (chromium-only for speed, or multi-browser)

**Output:** Test plan with file structure

```markdown
## Test Plan

### Page Objects
- LoginPage (login form interactions)
- DashboardPage (main navigation, widgets)

### Spec Files
- auth.spec.ts — login, logout, session expiry
- dashboard.spec.ts — widget loading, navigation

### Fixtures
- authenticatedPage — pre-logged-in state via API

### Test Data
- Valid user credentials (from env vars)
- Invalid credential variations
```

---

## Phase 3: Write Tests

**Actions:**
- Create page objects with accessible locators (getByRole, getByLabel)
- Write test specs following the project patterns
- Use web-first assertions (auto-waiting)
- Ensure test isolation (no shared state between tests)
- Add appropriate test tags for categorization

**Rules:**
- One assertion focus per test (test one behavior)
- Use descriptive test names: `test('should redirect to dashboard after valid login')`
- Prefer API-based setup over UI-based setup for speed
- Never use `waitForTimeout` — use `expect` auto-waiting instead
- Use `test.step()` for complex multi-step flows

**Output:** Test files written to project

---

## Phase 4: Validate with MCP (Browser Interaction)

**Purpose:** Before running the full test suite, use the Playwright MCP server to manually verify that locators and flows work correctly.

**Actions:**

### 4.1 Verify Page Structure
1. Use MCP `navigate_page` to load the target URL
2. Use MCP `take_snapshot` to get the accessibility tree
3. Confirm that locators in page objects match actual elements
4. Flag any mismatches for correction

### 4.2 Walk Through Test Flow
1. Follow the same steps as the written test
2. Use MCP `click`, `fill`, `hover` to interact
3. Use MCP `take_snapshot` after each action to verify state changes
4. Confirm assertions would pass at each checkpoint

### 4.3 Capture Evidence
1. Use MCP `take_screenshot` at key states (before/after actions)
2. Document any unexpected behavior
3. Note timing-sensitive areas that may need explicit waits

### 4.4 Edge Case Exploration
1. Try invalid inputs, empty states, rapid interactions
2. Test responsive behavior if relevant (use `resize_page`)
3. Check error states and recovery flows

**Output:** Validation report — locators confirmed, issues found, screenshots captured

---

## Phase 5: Execute Test Suite

**Actions:**
- Run tests via shell command: `npx playwright test --reporter=json`
- Parse results from JSON output
- For failures:
  - Read trace files if available
  - Use MCP to reproduce the failure interactively
  - Identify root cause (test issue vs. app bug)
  - Fix test issues; report app bugs via handoff

**Commands:**
```bash
# Full suite
npx playwright test

# Specific spec
npx playwright test tests/e2e/specs/auth.spec.ts

# With trace on failure
npx playwright test --trace on

# Generate report
npx playwright show-report
```

**Output:** Test execution results with pass/fail counts

---

## Phase 6: Report

**Output format (follows agent output standard):**

```yaml
---
agent: qa-engineer
workflow_id: <id>
task_id: <id>
status: completed | needs-handoff
handoff_to: [developer]  # if bugs found
confidence: high
timestamp: <ISO 8601>
---
```

### Report Sections

```markdown
## Summary
X tests passed, Y failed, Z skipped across N browsers.

## Test Results
| Spec | Tests | Passed | Failed | Duration |
|------|-------|--------|--------|----------|
| auth.spec.ts | 5 | 4 | 1 | 3.2s |

## Failures
### auth.spec.ts > should show error for invalid credentials
- **Expected:** Error alert visible with "Invalid credentials"
- **Actual:** Alert not found within timeout
- **Root Cause:** App bug — error message not rendered on 401 response
- **Evidence:** [screenshot path]

## Coverage Assessment
- Critical paths: 90% covered
- Edge cases: 60% covered
- Gaps: password reset flow, session timeout handling

## Recommendations
- Fix: error message rendering on failed login (handoff to developer)
- Add: session timeout test after auth fix lands
- Consider: visual regression tests for login page

## Handoff Requests
- developer: Fix error message not rendering on 401 response in login form
```

---

## MCP Quick Reference

| Action | MCP Tool | When to Use |
|--------|----------|-------------|
| Open page | `navigate_page` | Start of validation |
| Read page state | `take_snapshot` | Verify element presence |
| Click element | `click` | Test interactions |
| Fill input | `fill` | Test form flows |
| Check text appears | `wait_for` | Verify async content |
| Capture state | `take_screenshot` | Evidence collection |
| Resize viewport | `resize_page` | Responsive testing |
| Run JavaScript | `evaluate_script` | Check app state |
| Check console | `list_console_messages` | Catch JS errors |
| Check network | `list_network_requests` | Verify API calls |

---

## Decision Tree: MCP vs. Test Suite

```
Is this exploratory/one-off validation?
  YES → Use MCP directly (no test file needed)
  NO → Is this a repeatable regression check?
    YES → Write a test file, validate with MCP, then run suite
    NO → Use MCP for quick verification, document findings
```
