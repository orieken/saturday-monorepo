# @orieken/eslint-plugin-saturday

An ESLint flat-config plugin that reports Saturday test smells line by line, in the editor, file
by file. It does not read the whole suite or draw a graph — that is
[`@orieken/saturday-atlas`](../saturday-atlas/README.md)'s job. Use this plugin to see a smell the
moment you write it; use Atlas to see how a whole suite's files depend on each other.

This slice ships the package, its layer settings, all four presets, and two rules:
`test-bypasses-model` and `assertion-in-model`. A demo recording waits for slice 1b, which adds the
`raw-locator-in-page` and `god-page` rules.

## Install

```bash
pnpm add -D @orieken/eslint-plugin-saturday
```

This package is not yet published outside this monorepo. Inside it, `pnpm` resolves the package
from the workspace. `eslint` is a peer dependency; this plugin supports eslint `^9.24.0` or
`^10.0.0`. No rule needs type information, a network call, or a browser.

## Use

Add a preset to your flat config, in `eslint.config.js`:

```js
import saturday from '@orieken/eslint-plugin-saturday';

export default [saturday.configs.recommended];
```

Pick the preset that matches your test layout: `recommended`, `page-object`, `cypress`, or
`webdriverio`. Each preset sets its own default layer globs and turns on every `saturday/*` rule
this package ships, at the severity listed under each rule below.

## Presets

| Preset | Test files | Model files |
|---|---|---|
| `recommended` | `**/step_definitions/**`, `**/*.steps.*`, `tests/**/*.spec.*` | `lib/site/**` |
| `page-object` | `**/*.spec.*`, `**/*.test.*` | `**/pages/**`, `**/*Page.*`, `**/flows/**` |
| `cypress` | `cypress/e2e/**`, `**/*.cy.*` | `cypress/pages/**`, `cypress/support/commands.*` |
| `webdriverio` | `test/specs/**`, `**/*.e2e.*` | `test/pageobjects/**` |

Every preset lints `.js`, `.mjs`, `.cjs`, `.ts`, `.mts` and `.cts` files.

## Layer settings

A rule that only checks one Layer reads `settings.saturday.layers` to decide which Layer a file is
in. Override a preset's default globs in `eslint.config.js`:

```js
export default [
  {
    ...saturday.configs['page-object'],
    settings: {
      saturday: {
        layers: {
          test: ['**/*.spec.*'],
          model: ['**/pages/**'],
          ignore: ['tests/fixtures/**'],
        },
      },
    },
  },
];
```

`test`, `model` and `ignore` each take a list of glob patterns, matched against the file path
relative to your project root. A rule resolves a file's Layer in this order:

1. `ignore` — the file is exempt, even if it also matches a `test` or `model` glob.
2. `test` — wins over `model` when a file matches both.
3. `model`
4. `other` — the file matches none of the three globs; layer-aware rules skip it.

A **driver call** is a call whose receiver is `page`, `this.page`, `cy` or `browser`, or a bare `$`
or `$$` call. A call on `this.locator`, or on another element's locator, is not a driver call. Both
rules below use this same definition.

## Rules

### test-bypasses-model

Reports a driver call inside a `test`-layer file. A test should ask a page, flow or element to act;
it should not drive the browser itself.

Severity: `error`, in every preset.

```js
// ❌ tests/checkout.spec.ts — a test-layer file
test('pays for an order', async ({ page }) => {
  await page.getByRole('button', { name: 'Pay' }).click();
});
```

```js
// ✅ tests/checkout.spec.ts — a test-layer file
test('pays for an order', async ({ page }) => {
  await checkoutPage.pay();
});
```

This rule takes one option:

| Option | Type | Default | Effect |
|---|---|---|---|
| `allow` | `string[]` | `[]` | Driver call names to exempt, for example `page.waitForLoadState`. |

```js
rules: {
  'saturday/test-bypasses-model': ['error', { allow: ['page.waitForLoadState'] }],
}
```

### assertion-in-model

Reports an `expect(`, `.should(` or `assert.*` call, and an `expect` import from
`@playwright/test`, `chai` or `node:assert`, inside a `model`-layer file. A page, flow or element
should return state; the test should assert it.

Severity: `error`, in every preset. This rule takes no options.

```js
// ❌ lib/site/checkout.page.ts — a model-layer file
import { expect } from '@playwright/test';

export class CheckoutPage {
  async pay() {
    await this.payButton.click();
    await expect(this.confirmation).toBeVisible();
  }
}
```

```js
// ✅ lib/site/checkout.page.ts — a model-layer file
export class CheckoutPage {
  async pay() {
    await this.payButton.click();
  }

  confirmationIsVisible() {
    return this.confirmation.isVisible();
  }
}
```

## Benchmarks

```bash
pnpm --filter @orieken/eslint-plugin-saturday run benchmark
```

This command builds the package, then runs it — together with the matching public Playwright,
Cypress or WebdriverIO ESLint plugin — over each sample suite in
`packages/saturday-atlas/benchmarks/`. It writes the result to `benchmarks/RESULTS.md`: every
planted smell id, whether `test-bypasses-model` or `assertion-in-model` caught it, and any
unexpected `saturday/*` report. The command always exits `0`; it produces a report, not a gate.

## A note on the eslint version

This package's own `devDependencies` pin eslint `9.39.1`, the 9.x version this monorepo's lockfile
already resolved elsewhere. Its `peerDependencies` range is `^9.24.0 || ^10.0.0`, so install any
eslint version in that range in your own project.

## Demo

The recorded demo for this package waits for slice 1b, which adds the `raw-locator-in-page` and
`god-page` rules.
