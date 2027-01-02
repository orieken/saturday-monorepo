# DnD Magical Items Web App (demo)

A tiny Vue 3 + Vite app used as a demo storefront for testing the frontend/backend test runner.

Quick start:

1. `pnpm install` (at monorepo root)
2. `pnpm --filter @orieken/saturday-web-app run dev`

This runs the Vite dev server (port 8000) and the mock API (port 8001) concurrently.

## Running Tests

### End-to-End (Playwright)
Validates the app and generates k6 performance scripts via `@orieken/saturday-playwright-k6-exporter`.

```bash
pnpm --filter @orieken/saturday-web-app run test:e2e
```

### BDD (Cucumber)
Runs feature files using `@orieken/saturday-cucumber`.

```bash
pnpm --filter @orieken/saturday-web-app run test:bdd
```

## Linting

ESLint checks `tests/`, `features/`, and `lib/` with `eslint-plugin-playwright`. The check runs
`flat/recommended` on `tests/**`. It turns off the rules that assume a `test()` block on
`features/**` and `lib/**`, because Cucumber step definitions and Saturday Page Objects do not
call `test()`. `playwright/no-skipped-test` stays on everywhere: marking a test skipped needs
human approval (see `.claude/rules/approval-gates.md`, gate 9).

```bash
pnpm --filter @orieken/ye-olde-magic-shop run lint
```

The command exits with an error only on ESLint errors. Warnings stay visible but do not fail the
run or the CI lint step.

## 🤖 AI-Powered Code Generation

Use the Saturday MCP Server with Claude Desktop to generate test code:

```bash
# See docs/USING_SATURDAY_MCP.md for full setup guide
```

**Quick Example:**
> "Use Saturday MCP to generate a Site class for the Magic Shop with pages: home, products, cart, checkout"

[📖 Full MCP Guide](./docs/USING_SATURDAY_MCP.md)

