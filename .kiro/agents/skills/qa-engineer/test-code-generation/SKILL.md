---
name: test-code-generation
description: >
  Generate executable test code (unit, integration, e2e) from test cases or bug fixes. Use this
  skill when test cases have been designed and now need to be implemented as runnable test files.
  Triggers on prompts like "write the tests for this fix", "generate unit tests for X", "create
  e2e tests for the login flow", "implement the test cases".
triggers: [write tests, generate tests, implement tests, test code, unit test, integration test, e2e test, playwright test, test file, jest, xunit, nunit]
---

# Test Code Generation

Transform test cases into executable test code.

## When This Triggers

After test cases have been designed (test scenarios with steps, expected results, priorities), this skill produces the actual test files in the project's testing framework.

Example flow:
1. QA designs test cases for HPS-139587 fix (5 scenarios)
2. **This skill produces:** runnable test files in the appropriate framework (xUnit, Jest, Playwright, etc.)

## Required Inputs

| Input | Source | Required |
|-------|--------|----------|
| Test cases (scenarios + expected results) | QA test plan | Yes |
| Target framework | Project conventions | Yes |
| Subject under test (file/class) | Action plan or test plan | Yes |
| Existing test patterns | Similar tests in codebase | Recommended |

If the framework is unknown, check for: `*.csproj` (xUnit/NUnit), `package.json` (Jest/Vitest/Playwright), `*.test.ts` files, etc.

## Workflow

### Step 1: Identify the Framework

Detect from project files:
- `.NET`: xUnit (`Xunit` package), NUnit (`NUnit`), MSTest
- `JS/TS`: Jest, Vitest, Mocha, Playwright (e2e)
- Look at existing test files for naming/structure conventions

### Step 2: Match Existing Patterns

Read 1-2 similar test files in the codebase. Match:
- File naming (`*Tests.cs`, `*.test.ts`, `*.spec.ts`)
- Folder location
- Setup/teardown patterns
- Mock/fixture conventions
- Assertion library style

### Step 3: Generate Tests

For each test case, produce:
- Descriptive test name (matches scenario)
- Arrange / Act / Assert structure
- Specific assertions (not just "should work")
- Mock setup if dependencies exist
- Cleanup if state is mutated

### Step 4: Provide File Path and Run Command

Tell the user:
- Where to save the test file
- Command to run only these tests
- Expected test count

## Output Templates

### xUnit (C#)

```csharp
using Xunit;
using Hansen.Core.Component;

public class IdsTextboxTests
{
    [Fact]
    public void LastFocusEdit_InitializedOnReadOnlyFocus_DirtyCheckReturnsFalse()
    {
        // Arrange
        var textbox = new IdsTextbox { ReadOnly = true, Value = "test" };

        // Act
        textbox.Focus();
        var isDirty = textbox.IsDirty();

        // Assert
        Assert.False(isDirty);
        Assert.Equal("test", textbox._lastFocusEdit);
    }
}
```

### Jest (TypeScript)

```typescript
import { IdsTextbox } from './idsTextbox';

describe('IdsTextbox', () => {
    it('initializes _lastFocusEdit on focus for read-only fields', () => {
        // Arrange
        const textbox = new IdsTextbox();
        textbox.setReadOnly(true);
        textbox.setValue('test');

        // Act
        textbox.focus();

        // Assert
        expect(textbox._lastFocusEdit).toBe('test');
        expect(textbox.isDirty()).toBe(false);
    });
});
```

### Playwright (E2E)

```typescript
import { test, expect } from '@playwright/test';

test('CashDrawerDeposit closes without hang after tabbing through read-only fields', async ({ page }) => {
    await page.goto('/cashiering/monitor');
    await page.click('text=Drawer Deposit');
    await page.locator('[data-field="employee"]').focus();
    await page.keyboard.press('Tab'); // tab through fields
    // ... continue tabbing
    await page.click('button:has-text("Close")');
    await page.click('button:has-text("Yes")');
    await expect(page.locator('.loading-spinner')).not.toBeVisible({ timeout: 5000 });
});
```

## Constraints

- **One test file per invocation.** Don't generate tests for unrelated areas in one go.
- **Use real test data.** Avoid `var x = "test"; assert(x == "test")` — make tests meaningful.
- **No flaky patterns.** No `setTimeout` for waits in async tests — use proper wait conditions.
- **Match project style.** If the codebase uses `should_*` naming, match it. Don't impose `Test_*`.
- **Independent tests.** Each test should set up and tear down its own state.

## What This Skill Does NOT Do

- Design test cases (that's the test plan phase)
- Run tests (the developer or CI does that)
- Generate test infrastructure (frameworks, helpers) — flag if needed
- Modify production code (that's the developer)

## Output Format

```markdown
## Generated Tests: HPS-XXXXX

### File: <path/to/test/file>
### Framework: <framework>

```<lang>
[test code]
```

### Run Command
```
<command to run only these tests>
```

### Coverage
- TC-1: [scenario] → covered by `[test name]`
- TC-2: [scenario] → covered by `[test name]`

### Notes
- [any framework-specific observations]
- [missing fixtures/helpers if applicable]
```
