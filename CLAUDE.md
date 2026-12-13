# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

An Angular 18 library, `@luizfbicalho/ngx-formly-kendo-extras` (currently v7.0.1, aligned with `@ngx-formly` 7.x), that adds Formly field types on top of `@ngx-formly/kendo` and Kendo UI for Angular:

| Type name     | Entry point  | Purpose                                                          |
| ------------- | ------------ | ---------------------------------------------------------------- |
| `grid`        | `./grid`     | Editable array-of-objects Kendo Grid (edit/add/save/cancel toolbar) |
| `treegrid`    | `./treegrid` | Inline-editable Kendo TreeList with parent/child rows            |
| `combobox`    | `./combobox` | Filterable combo box with server-side filter support             |
| `multiselect` | `./multiselect` | Filterable multi-select                                       |
| `htmleditor`  | `./htmleditor` | Kendo Editor                                                   |

Consumers either import the aggregate `FormlyKendoExtrasModule` from the root entry point, or import a single secondary entry point such as `@luizfbicalho/ngx-formly-kendo-extras/grid`.

## Commands

```bash
npm install                 # install dependencies

npm run lint                # ESLint over src/ (.ts and .html)
npm run lint:fix            # ESLint with --fix
npm run format              # Prettier check (list differences)
npm run format:fix          # Prettier write

npm run build               # production ng-packagr build + dist metadata stamping
npm test                    # Jest (jest-preset-angular)
npm run test:watch          # Jest watch mode
npx jest src/ui/kendo/grid  # run tests under a path (no spec files exist yet)

npm run publish             # publish every package in build/util.ts PACKAGES
npm run release             # standard-version (changelog + version bump)
```

### Workspace caveats

- `angular.json` declares an `app` project rooted at `demo/` and an `ssr` project rooted at `integration/ssr/`, but **neither directory exists in this checkout**. `npm start` / `npm run demo` (which runs `ng serve app`), the SSR scripts, and the Cypress specs therefore cannot run here. The only real project is the library `@luizfbicalho/ngx-formly-kendo-extras`.
- Jest is configured with `roots: ['<rootDir>/src']`, but there are currently no `*.spec.ts` files, so `npm test` exits with "No tests found".
- `jest.config.js` maps `@ngx-formly/core` to `src/core/src/public_api` and `@ngx-formly/*` to `src/ui/*/src/public_api` — paths from a full Formly monorepo that do not exist here. When adding tests that import Formly core, verify/adjust these mappings.
- The same applies to the `paths` block in `tsconfig.json`; unresolved mappings fall through to the installed `node_modules` packages for normal builds.
- `.node-version` pins `16.16.0`, which is too old for Angular 18. Use a Node version supported by Angular 18 (18.19+/20.11+/22+).
- `build/schematics.ts` and `src/schematics` are stale references: `src/schematics` is absent, and `schematics` is not in `PACKAGES`.

## Build and publish pipeline

`npm run build` runs `ts-node --dir build build.ts`, which:

1. Deletes and recreates `dist/@luizfbicalho`.
2. Runs `ng build --configuration production @luizfbicalho/ngx-formly-kendo-extras` (ng-packagr, using `tsconfig.lib.prod.json` / partial compilation).
3. Copies the root `README.md` into the built package.
4. Overwrites `version`, `homepage`, `description`, `repository`, and `bugs` in `dist/@luizfbicalho/ngx-formly-kendo-extras/package.json` from the root `package.json`.

The root `package.json` version is the single source of truth for the published package. `npm run publish` reads `PACKAGES` from `build/util.ts` and runs `npm publish --access public` inside each dist folder.

## Source layout and architecture

`src/ui/kendo` is one ng-packagr library with **secondary entry points**. Each feature directory is detected as an entry point because it contains an `index.ts`, a `src/public_api.ts`, and an (empty, default-valued) `ng-package.json`:

```
src/ui/kendo/
  ng-package.json                 # main entry -> src/public_api.ts
  src/public_api.ts               # exports only FormlyKendoExtrasModule
  src/lib/ui-kendo.module.ts      # imports all five feature modules
  grid/  treegrid/  combobox/  multiselect/  htmleditor/
```

Each feature module registers its type with:

```ts
FormlyModule.forChild({
  types: [{ name: '<type>', component, wrappers: ['form-field'] }],
});
```

The `form-field` wrapper comes from `@ngx-formly/kendo/form-field`. Because these are separate entry points, cross-entry imports inside the library use the package's own name (`@luizfbicalho/ngx-formly-kendo-extras/grid`), not relative paths — `src/lib/ui-kendo.module.ts` does exactly this.

### Field-array types (`grid`, `treegrid`)

Both extend `FieldArrayType`. The FieldArray's `fieldArray.fieldGroup` defines the columns, and each cell is rendered by indexing into the generated fields:

```html
<formly-field [field]="field.fieldGroup[rowIndex].fieldGroup[columnIndex]" />
```

- `gridFieldGroup` / `treegridFieldGroup` pipes resolve `field.fieldArray`, which may be a `FormlyFieldConfig` **or a function returning one** (guarded by `isFormlyFieldConfig` in `form.array.util.ts`).
- `gridKey` / `treegridKey` pipes join array keys with commas, supporting composite keys.
- **Grid** toggles edit mode by enabling/disabling `formControl`. `onEdit` snapshots values; `onCancel` restores them; `onAdd` can await a `props.onAdd()` Observable before adding. Toolbar labels/icons/titles and `noRecordsMessage` are read from `props` (`text*`, `icon*`, `title*`) with defaults defined in the component's `defaultOptions`.
- **Grid** read-only cells honor `props.displayExpression` (a string key or an array path, resolved by the `gridDisplay` pipe); cells without it render their field control.
- **TreeGrid** assumes a flat row array with `props.idField` and `props.parentIdField`. `rootData` selects rows whose parent id is `0`, and `fetchChildren` filters children client-side; `hasChildren` drives expanders. It wires Kendo TreeList `add/edit/remove/save/cancel` events and keeps `editedItem` around to restore a row on cancel.
- Both types duplicate `form.array.util.ts`; keep the copies in sync.

### Select types (`combobox`, `multiselect`)

Both use their own `formlySelectOptionsExtra` pipe instead of Formly's stock options pipe. It normalizes options into `{ label, value, disabled, group }`, supports `labelProp` / `valueProp` / `disabledProp` / `groupProp` (each a property name or a function) plus `mapProp`, and subscribes to `field.options.fieldChanges` to re-emit when a `props.options` or `templateOptions.options` expression changes. The two `select-options.pipe.ts` files are identical copies — change both together.

Both components call `props.filter(label, filterOperator, value)` from `(filterChange)` once the input length reaches `minFilter`.

### `htmleditor`

A thin `FieldType` wrapping `<kendo-editor [formControl]="formControl">`.

## Conventions

- Prettier: single quotes, 2-space indent, 120 columns, trailing commas everywhere.
- ESLint: element selectors must be `formly-` kebab-case; attribute selectors must be `formly` camelCase-style. Template `eqeqeq` warnings allow `null`/`undefined` comparisons.
- TypeScript is `strict`, but `strictNullChecks` and `noPropertyAccessFromIndexSignature` are disabled; Angular compiles with `strictTemplates`.
- Commit messages use Angular conventional commits: `type(scope): subject`. `commitlint.config.js` restricts the scope to `kendo` and allows `build`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `release`, `revert`, `style`, `test`, `chore`.
