---
name: playwright-testing
description: Playwright test authoring patterns, best practices, and MCP browser interaction for E2E testing
triggers: [playwright, e2e, end-to-end, browser, ui-test, integration-test, visual, screenshot, mcp]
---

# Playwright Testing Skill

## Setup

Project uses `@playwright/test` (TypeScript) with the `@playwright/mcp` server for direct browser interaction.

### Project Structure

```
tests/
├── e2e/
│   ├── fixtures/          # Custom fixtures and page objects
│   │   └── base.ts
│   ├── pages/             # Page Object Models
│   │   └── login.page.ts
│   ├── specs/             # Test specifications
│   │   └── auth.spec.ts
│   └── helpers/           # Shared utilities
│       └── test-data.ts
├── playwright.config.ts
└── package.json
```

### Configuration Pattern

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e/specs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html'],
    ['json', { outputFile: 'test-results/results.json' }]
  ],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
```

## Test Authoring Patterns

### Page Object Model

```typescript
// tests/e2e/pages/login.page.ts
import { type Page, type Locator } from '@playwright/test';

export class LoginPage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;

  constructor(private page: Page) {
    this.emailInput = page.getByLabel('Email');
    this.passwordInput = page.getByLabel('Password');
    this.submitButton = page.getByRole('button', { name: 'Sign in' });
    this.errorMessage = page.getByRole('alert');
  }

  async goto() {
    await this.page.goto('/login');
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }
}
```

### Test Structure

```typescript
// tests/e2e/specs/auth.spec.ts
import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';

test.describe('Authentication', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test('successful login redirects to dashboard', async ({ page }) => {
    await loginPage.login('user@example.com', 'validpassword');
    await expect(page).toHaveURL('/dashboard');
  });

  test('invalid credentials show error', async () => {
    await loginPage.login('user@example.com', 'wrong');
    await expect(loginPage.errorMessage).toBeVisible();
    await expect(loginPage.errorMessage).toContainText('Invalid credentials');
  });
});
```

### Custom Fixtures

```typescript
// tests/e2e/fixtures/base.ts
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/login.page';

type Fixtures = {
  loginPage: LoginPage;
  authenticatedPage: Page;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await use(loginPage);
  },
  authenticatedPage: async ({ page }, use) => {
    await page.goto('/login');
    const loginPage = new LoginPage(page);
    await loginPage.login(process.env.TEST_USER!, process.env.TEST_PASS!);
    await page.waitForURL('/dashboard');
    await use(page);
  },
});

export { expect } from '@playwright/test';
```

## Best Practices

### Locator Strategy (Priority Order)

1. `getByRole()` — accessible roles (button, link, heading)
2. `getByLabel()` — form inputs by label
3. `getByPlaceholder()` — inputs by placeholder
4. `getByText()` — visible text content
5. `getByTestId()` — data-testid attributes (last resort)

**Avoid:** CSS selectors, XPath, nth-child — brittle and hard to maintain.

### Assertions

```typescript
// Prefer web-first assertions (auto-wait)
await expect(page.getByRole('heading')).toHaveText('Welcome');
await expect(page.getByRole('button')).toBeEnabled();
await expect(page).toHaveURL('/dashboard');

// Avoid manual waits
// BAD: await page.waitForTimeout(1000);
// GOOD: await expect(locator).toBeVisible();
```

### Test Isolation

- Each test should be independent — no shared state between tests
- Use `test.beforeEach` for setup, not `test.beforeAll` (unless truly shared)
- Use API calls for test data setup (faster than UI)
- Clean up test data in `test.afterEach` if needed

### Handling Async Operations

```typescript
// Wait for network idle after navigation
await page.goto('/dashboard', { waitUntil: 'networkidle' });

// Wait for specific response
const responsePromise = page.waitForResponse('**/api/users');
await page.getByRole('button', { name: 'Load' }).click();
await responsePromise;

// Wait for element state
await expect(page.getByRole('table')).toBeVisible();
```

## Playwright MCP Server Integration

The `@playwright/mcp` server provides direct browser interaction tools for exploratory testing and validation without writing full test files.

### MCP Configuration

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@latest"]
    }
  }
}
```

### MCP Workflow: Exploratory Testing

1. **Navigate** to the target page
2. **Take snapshot** to understand current page state
3. **Interact** — click, fill, hover to test flows
4. **Assert** — verify expected elements/text appear
5. **Screenshot** — capture evidence of pass/fail states

### MCP Workflow: Test Validation

After writing test files, use MCP to manually verify:
1. Navigate to the page under test
2. Walk through the same steps as the test
3. Confirm locators match actual elements
4. Identify any timing or state issues

### MCP Workflow: Bug Reproduction

1. Navigate to the reported bug location
2. Follow reproduction steps
3. Screenshot the failure state
4. Document exact element states for the test fix

## Running Tests

```bash
# Run all tests
npx playwright test

# Run specific file
npx playwright test auth.spec.ts

# Run with UI mode (debugging)
npx playwright test --ui

# Run specific project (browser)
npx playwright test --project=chromium

# Generate test from browser interaction
npx playwright codegen http://localhost:3000
```

## Test Categories

| Category | Location | Purpose | Run Frequency |
|----------|----------|---------|---------------|
| Smoke | `specs/smoke/` | Critical paths work | Every commit |
| Regression | `specs/regression/` | No regressions | Every PR |
| Visual | `specs/visual/` | UI hasn't changed | Weekly/release |
| Performance | `specs/perf/` | Load times acceptable | Release |
