# Testing Documentation

## Overview

The 2 Seasons application uses a comprehensive testing strategy covering unit tests, integration tests, E2E tests, load tests, and security tests. This document provides guidance on running tests, writing new tests, and maintaining test quality.

## Table of Contents

- [Test Structure](#test-structure)
- [Running Tests](#running-tests)
- [Unit Tests](#unit-tests)
- [Integration Tests](#integration-tests)
- [E2E Tests](#e2e-tests)
- [Load Testing](#load-testing)
- [Security Testing](#security-testing)
- [Code Coverage](#code-coverage)
- [CI/CD Integration](#cicd-integration)
- [Best Practices](#best-practices)

## Test Structure

```
__tests__/
├── unit/                     # Unit tests
│   ├── components/          # Component tests
│   ├── lib/                 # Library/utility tests
│   │   ├── security.test.ts
│   │   └── data-protection.test.ts
│   └── utils/               # Utility function tests
├── integration/             # Integration tests
│   └── api/                 # API endpoint tests
│       ├── customer-data-export.test.ts
│       └── customer-delete-account.test.ts
├── e2e/                     # End-to-end tests
│   ├── booking-wizard.spec.ts
│   ├── calendar.spec.ts
│   └── invoicing.spec.ts
├── load/                    # Load/performance tests
│   ├── api-load-test.js
│   └── spike-test.js
└── mocks/                   # Mock data and utilities
```

## Running Tests

### All Tests

```bash
npm test
```

### Unit Tests

```bash
# Run all unit tests
npm run test:unit

# Run specific test file
npm test __tests__/unit/lib/security.test.ts

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Integration Tests

```bash
# Run all integration tests
npm run test:integration

# Run specific API test
npm test __tests__/integration/api/customer-data-export.test.ts
```

### E2E Tests

```bash
# Run all E2E tests
npm run test:e2e

# Run E2E tests in UI mode (interactive)
npm run test:e2e:ui

# Run specific E2E test
npm run test:e2e -- booking-wizard

# Run E2E tests in specific browser
npm run test:e2e -- --project=chromium
npm run test:e2e -- --project=firefox
npm run test:e2e -- --project=webkit

# Run E2E tests in headed mode (see browser)
npm run test:e2e -- --headed

# Debug E2E tests
npm run test:e2e:debug
```

### Load Testing

```bash
# Run load tests
npm run test:load

# Run spike test
npm run test:spike

# Run with custom options
k6 run --vus 50 --duration 5m __tests__/load/api-load-test.js
```

### Security Testing

```bash
# Run security audit
npm run test:security

# Run specific security checks
npm audit
npm audit fix

# Check for outdated dependencies
npm outdated
```

## Unit Tests

### What to Test

- **Business Logic**: Core functions, calculations, transformations
- **Utilities**: Helper functions, formatters, validators
- **Data Processing**: Encryption, hashing, data manipulation
- **Edge Cases**: Null values, empty strings, boundary conditions

### Example: Security Module Tests

```typescript
// __tests__/unit/lib/security.test.ts
import { validatePasswordStrength } from '@/lib/security';

describe('Password Strength Validation', () => {
  test('should reject weak password', () => {
    const result = validatePasswordStrength('password');
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Password is too weak');
  });

  test('should accept strong password', () => {
    const result = validatePasswordStrength('MyStr0ng!Pass#2024');
    expect(result.valid).toBe(true);
    expect(result.strength).toBe('strong');
  });
});
```

### Coverage Requirements

- Minimum 70% code coverage
- Critical modules (security, data-protection) should have 90%+ coverage
- All exported functions must have tests

## Integration Tests

### What to Test

- **API Endpoints**: HTTP request/response handling
- **Database Operations**: CRUD operations, queries
- **Authentication/Authorization**: Login, permissions, tokens
- **Data Validation**: Input validation, error handling
- **Business Workflows**: Multi-step processes

### Example: API Integration Tests

```typescript
// __tests__/integration/api/customer-data-export.test.ts
import { POST } from '@/app/api/customer/export-data/route';

describe('GDPR Data Export API', () => {
  test('should export customer data as JSON', async () => {
    const request = new NextRequest('http://localhost:3000/api/customer/export-data', {
      method: 'POST',
      body: JSON.stringify({
        customerId: 'test-id',
        format: 'json',
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toHaveProperty('personalInfo');
    expect(data.gdprCompliance.article).toBe('15');
  });
});
```

### Mocking

```typescript
// Mock Supabase
jest.mock('@/lib/supabase-admin', () => ({
  getSupabaseAdmin: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(() => ({
            data: mockData,
            error: null,
          })),
        })),
      })),
    })),
  })),
}));
```

## E2E Tests

### What to Test

- **User Flows**: Complete workflows from start to finish
- **UI Interactions**: Clicks, form fills, navigation
- **Multi-Page Processes**: Booking wizard, checkout flows
- **Authentication**: Login, logout, session management
- **Error Handling**: Network errors, validation errors
- **Responsive Design**: Mobile, tablet, desktop viewports

### Example: Booking Wizard E2E Test

```typescript
// __tests__/e2e/booking-wizard.spec.ts
import { test, expect } from '@playwright/test';

test('should complete full booking flow', async ({ page }) => {
  await page.goto('/booking');

  // Step 1: Select service
  await page.click('[data-testid="service-type-maintenance"]');
  await page.click('[data-testid="button-next"]');

  // Step 2: Select date/time
  await page.click('[data-date="2025-10-15"]');
  await page.click('[data-testid="time-slot-09:00"]');
  await page.click('[data-testid="button-next"]');

  // Step 3: Fill customer info
  await page.fill('[name="firstName"]', 'John');
  await page.fill('[name="email"]', 'john@example.com');
  await page.click('[data-testid="button-next"]');

  // Step 4: Confirm booking
  await page.click('[data-testid="button-confirm"]');

  // Verify confirmation
  await expect(page.locator('[data-testid="booking-confirmation"]')).toBeVisible();
});
```

### Best Practices for E2E Tests

1. **Use data-testid Attributes**: Stable selectors that won't break with styling changes
2. **Wait for Network**: Use `waitForLoadState('networkidle')` before assertions
3. **Test in Multiple Browsers**: Run tests in Chromium, Firefox, and WebKit
4. **Test Mobile Responsiveness**: Include mobile viewport tests
5. **Keep Tests Independent**: Each test should be able to run alone
6. **Clean Up**: Reset state between tests

### Playwright Configuration

```typescript
// playwright.config.ts
export default defineConfig({
  testDir: './__tests__/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 12'] } },
  ],
});
```

## Load Testing

### When to Load Test

- Before major releases
- After performance optimizations
- When adding new API endpoints
- Monthly production health checks

### Load Test Scenarios

#### 1. Normal Load (api-load-test.js)

Simulates typical daily traffic patterns:
- Ramp up to 10 users (2 min)
- Maintain 10 users (5 min)
- Ramp up to 50 users (2 min)
- Maintain 50 users (5 min)
- Ramp up to 100 users (2 min)
- Maintain 100 users (5 min)

```bash
k6 run __tests__/load/api-load-test.js
```

#### 2. Spike Test (spike-test.js)

Tests system resilience under sudden traffic spikes:
- Normal load: 10 users
- Sudden spike: 500 users (30 seconds)
- Maintain spike: 500 users (1 minute)
- Return to normal: 10 users

```bash
k6 run __tests__/load/spike-test.js
```

### Performance Thresholds

```javascript
thresholds: {
  http_req_duration: ['p(95)<500'],  // 95% requests < 500ms
  http_req_failed: ['rate<0.05'],    // Error rate < 5%
}
```

### Analyzing Results

```bash
# Generate detailed report
k6 run --out json=results.json __tests__/load/api-load-test.js

# View results in k6 Cloud (optional)
k6 login cloud
k6 run --out cloud __tests__/load/api-load-test.js
```

## Security Testing

### Automated Security Checks

```bash
# Run comprehensive security audit
npm run test:security

# This runs:
# - npm audit (dependency vulnerabilities)
# - Secret scanning
# - Environment variable checks
# - File permission checks
# - Security misconfiguration checks
# - OWASP dependency check (if installed)
```

### Security Test Checklist

- [ ] No high/critical vulnerabilities in dependencies
- [ ] No secrets committed to git
- [ ] Environment variables properly configured
- [ ] Strong JWT_SECRET and DATA_ENCRYPTION_KEY
- [ ] HTTPS enforced in production
- [ ] Security headers configured (CSP, HSTS, X-Frame-Options)
- [ ] Rate limiting enabled
- [ ] Password requirements enforced
- [ ] 2FA available for sensitive roles
- [ ] Session timeouts configured
- [ ] GDPR compliance features working
- [ ] PCI DSS payment handling secure

### Manual Security Testing

1. **SQL Injection**: Test with `' OR '1'='1` in input fields
2. **XSS**: Test with `<script>alert('XSS')</script>`
3. **CSRF**: Test API endpoints without CSRF tokens
4. **Authentication Bypass**: Test accessing protected routes without login
5. **Rate Limiting**: Test with repeated rapid requests
6. **File Upload**: Test uploading malicious files

### OWASP Top 10 Coverage

- ✅ A01: Broken Access Control - Role-based permissions
- ✅ A02: Cryptographic Failures - AES-256-GCM encryption
- ✅ A03: Injection - Parameterized queries, input validation
- ✅ A04: Insecure Design - Security by design principles
- ✅ A05: Security Misconfiguration - Security headers, configs
- ✅ A06: Vulnerable Components - npm audit, dependency tracking
- ✅ A07: Authentication Failures - Strong passwords, 2FA, rate limiting
- ✅ A08: Software and Data Integrity - Hash verification, audit logs
- ✅ A09: Security Logging Failures - Comprehensive audit logging
- ✅ A10: Server-Side Request Forgery - Input validation, URL whitelisting

## Code Coverage

### Viewing Coverage Reports

```bash
# Generate coverage report
npm run test:coverage

# Open HTML coverage report
open coverage/lcov-report/index.html
```

### Coverage Thresholds

```javascript
// jest.config.ts
coverageThresholds: {
  global: {
    branches: 70,
    functions: 70,
    lines: 70,
    statements: 70,
  },
}
```

### Improving Coverage

1. **Identify Uncovered Code**: Check coverage report for red/yellow areas
2. **Write Missing Tests**: Add tests for uncovered functions
3. **Test Edge Cases**: Cover boundary conditions, error paths
4. **Remove Dead Code**: Delete unused functions
5. **Refactor Complex Code**: Break down complex functions for better testability

## CI/CD Integration

### GitHub Actions

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npm run test:unit
      - run: npm run test:coverage

  integration-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npm run test:integration

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npx playwright install --with-deps
      - run: npm run test:e2e

  security-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npm audit
      - run: npm run test:security
```

### Pre-Commit Hooks

```bash
# Install husky
npm install --save-dev husky

# Add pre-commit hook
npx husky add .husky/pre-commit "npm test"
```

## Best Practices

### General Testing Principles

1. **Write Tests First (TDD)**: Write failing tests before implementing features
2. **Keep Tests Simple**: One assertion per test when possible
3. **Use Descriptive Names**: Test names should describe what they test
4. **Arrange-Act-Assert**: Structure tests clearly (AAA pattern)
5. **Don't Test Implementation Details**: Test behavior, not internal code
6. **Keep Tests Fast**: Unit tests should run in milliseconds
7. **Avoid Test Interdependence**: Tests should not depend on each other
8. **Mock External Dependencies**: Don't make real API calls in tests
9. **Test Error Cases**: Test both success and failure paths
10. **Maintain Tests**: Update tests when requirements change

### Test Naming Conventions

```typescript
// Good: Descriptive, clear intent
test('should reject password shorter than 12 characters', () => {});
test('should export customer data in JSON format', () => {});
test('should show validation error for invalid email', () => {});

// Bad: Vague, unclear
test('password test', () => {});
test('it works', () => {});
test('test1', () => {});
```

### Test Organization

```typescript
describe('ModuleName', () => {
  describe('FeatureGroup', () => {
    beforeEach(() => {
      // Setup code
    });

    afterEach(() => {
      // Cleanup code
    });

    test('should do specific thing', () => {
      // Arrange
      const input = 'test';

      // Act
      const result = functionUnderTest(input);

      // Assert
      expect(result).toBe('expected');
    });
  });
});
```

### Debugging Tests

```bash
# Run tests in debug mode
node --inspect-brk node_modules/.bin/jest --runInBand

# Debug specific test
npm test -- --testNamePattern="should reject weak password"

# Show console.log output
npm test -- --verbose

# Run only failing tests
npm test -- --onlyFailures
```

## Continuous Improvement

### Monthly Testing Review

- [ ] Review test coverage and improve low-coverage areas
- [ ] Update tests for new features
- [ ] Remove tests for deprecated features
- [ ] Run load tests and analyze performance trends
- [ ] Review and fix flaky E2E tests
- [ ] Update security tests for new vulnerabilities
- [ ] Review test execution time and optimize slow tests

### Metrics to Track

- Test coverage percentage
- Test execution time
- Flaky test count
- Security vulnerabilities found
- Load test p95 response time
- E2E test pass rate

---

## Support

For questions or issues with testing:

1. Check this documentation
2. Review test examples in `__tests__/`
3. Consult framework documentation:
   - [Jest](https://jestjs.io/)
   - [Playwright](https://playwright.dev/)
   - [k6](https://k6.io/docs/)
4. Ask the team in #testing Slack channel

## Additional Resources

- [Testing Library Best Practices](https://testing-library.com/docs/guiding-principles)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [k6 Load Testing Guide](https://k6.io/docs/test-types/load-testing/)
- [OWASP Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)

---

**Last Updated**: October 2025
**Version**: 1.0
**Maintained By**: Development Team
