# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

An Angular 22 library, `@luizfbicalho/ngx-formly-kendo-extras` (v11.4.1, aligned with `@ngx-formly` 11.4.1), that adds Formly field types on top of `@ngx-formly/kendo` and Kendo UI for Angular 27:

| Type name     | Entry point     | Purpose                                                             |
| ------------- | --------------- | ------------------------------------------------------------------- |
| `grid`        | `./grid`        | Editable array-of-objects Kendo Grid (edit/add/save/cancel toolbar) |
| `treegrid`    | `./treegrid`    | Inline-editable Kendo TreeList with parent/child rows               |
| `combobox`    | `./combobox`    | Filterable combo box with server-side filter support                |
| `multiselect` | `./multiselect` | Filterable multi-select                                             |
| `htmleditor`  | `./htmleditor`  | Kendo Editor                                                        |

Consumers either import the aggregate `FormlyKendoExtrasModule` from the root entry point, or import a single secondary entry point such as `@luizfbicalho/ngx-formly-kendo-extras/grid`.

## Commands

```bash
npm install                 # install dependencies (Node 24.15+ required)

npm run lint                # ESLint 10 flat config over src/ (.ts and .html)
npm run lint:fix            # ESLint with --fix
npm run format              # Prettier 3 check (list differences)
npm run format:fix          # Prettier 3 write

npm run build               # tsx build/build.ts -> ng-packagr 22 production build
npm test                    # Jest 30 (jest-preset-angular 17, zoneless)
npm run test:watch          # Jest watch mode
npx jest src/ui/kendo/grid/src/grid.type.spec.ts  # run one spec

npm run publish             # publish every package in build/util.ts PACKAGES
npm run release             # standard-version (changelog + version bump)
```

### Toolchain and workspace caveats

- Node **24.15+** is required by the Angular 22 CLI (`^22.22.3 || ^24.15.0 || >=26`). `.node-version` records `24.15.0`. On an older Node, `npm run build` exits with code 3 before compiling; the Angular CLI check cannot be disabled.
- `angular.json` contains only the library project `@luizfbicalho/ngx-formly-kendo-extras`. The old `app` (`demo/`) and `ssr` (`integration/ssr/`) projects were removed because those directories do not exist in this checkout.
- The build uses the deprecated `@angular-devkit/build-angular:ng-packagr` builder. It still works in Angular 22.3.1; the future migration is `@angular/build:library`.
- Some dead files from the old demo/SSR/Cypress setup remain on disk and are **not referenced** by any script: `cypress/`, `cypress.config.ts`, `karma.conf.js`, root `index.ts`, `build/tsconfig.json`, `build/schematics.ts`, and the legacy `.eslintrc.json` files. ESLint 10 uses `eslint.config.js` and ignores the legacy configs. Do not add new references to these files.
- `jest.config.js` resolves `@ngx-formly/*` through `node_modules` (the stale monorepo `moduleNameMapper` entries were removed). `tsconfig.spec.json` forces `module: CommonJS` so ts-jest emits CJS for the Jest preset.
- Tests exist under `src/` (`*.spec.ts`); `npm test` lints nothing but runs the full suite.

## Build and publish pipeline

`npm run build` runs `tsx build/build.ts`, which:

1. Deletes and recreates `dist/@luizfbicalho`.
2. Runs `ng build --configuration production @luizfbicalho/ngx-formly-kendo-extras` (ng-packagr, partial compilation).
3. Copies the root `README.md` into the built package.
4. Overwrites `version`, `homepage`, `description`, `repository`, and `bugs` in `dist/@luizfbicalho/ngx-formly-kendo-extras/package.json` from the root `package.json`.

The root `package.json` version is the single source of truth for the published package; `src/ui/kendo/package.json` keeps the `0.0.0-FORMLY-VERSION` placeholder. `npm run publish` reads `PACKAGES` from `build/util.ts` and runs `npm publish --access public` inside each dist folder.

## Source layout and architecture

`src/ui/kendo` is one ng-packagr library with **secondary entry points**. Each feature directory has an `index.ts`, a `src/public_api.ts`, and an explicit `ng-package.json` (`lib.entryFile: "src/public_api.ts"`):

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

The `form-field` wrapper comes from `@ngx-formly/kendo/form-field`. Cross-entry imports inside the library use the package's own name (`@luizfbicalho/ngx-formly-kendo-extras/grid`), and `src/ui/kendo/tsconfig.lib.json` maps those self-references to the local entry sources with `./`-prefixed `paths` so standalone `tsc` resolves them.

All components and pipes are declared in NgModules and therefore carry `standalone: false` (Angular 19+ defaults to standalone).

### Field-array types (`grid`, `treegrid`)

Both extend `FieldArrayType`. The FieldArray's `fieldArray.fieldGroup` defines the columns, and each cell is rendered by indexing into the generated fields:

```html
<formly-field [field]="field.fieldGroup[rowIndex].fieldGroup[columnIndex]" />
```

- `props.trackByIndex: true` is set in each component's `defaultOptions.props`; Formly 11 needs it to keep positional array state aligned after indexed insertion/removal.
- `gridFieldGroup` / `treegridFieldGroup` pipes resolve `field.fieldArray`, which may be a `FormlyFieldConfig` **or a function returning one** (guarded by `isFormlyFieldConfig` in `form.array.util.ts`).
- `gridKey` / `treegridKey` pipes join array keys with commas, supporting composite keys.
- **Grid** toggles edit mode by enabling/disabling `formControl`. `onEdit` snapshots values; `onCancel` restores them; `onAdd` can await a `props.onAdd()` Observable before adding. Both `add()` and `remove()` overrides call `editAllRows()` after `super.add`/`super.remove` so Kendo's edit state is re-synced with Formly's rebuilt controls. Toolbar labels/icons/titles and `noRecordsMessage` come from `props` (`text*`, `icon*`, `title*`) with defaults in `defaultOptions`.
- **Grid** read-only cells honor `props.displayExpression` (a string key or an array path, resolved by the `gridDisplay` pipe); cells without it render their field control.
- **TreeGrid** assumes a flat row array with `props.idField` and `props.parentIdField`. `rootData` selects rows whose parent id is `0`, and `fetchChildren` filters children client-side; `hasChildren` drives expanders. It wires Kendo TreeList `add/edit/remove/save/cancel` events and keeps `editedItem` around to restore a row on cancel. The Kendo 27 command directive no longer accepts `[primary]`, so the Edit button is no longer primary-styled.
- Both types duplicate `form.array.util.ts`; keep the copies in sync.

### Select types (`combobox`, `multiselect`)

Both use the **core** pipe `formlySelectOptions` from `@ngx-formly/core/select` (`FormlySelectModule` is imported in each module). There is no local `select-options.pipe.ts` anymore; the duplicated implementation was removed when `mapProp` landed upstream in ngx-formly#3628.

- `FormlyFieldSelectProps` (with `mapProp`, `labelProp`, `valueProp`, `disabledProp`, `groupProp`) is imported from `@ngx-formly/core/select`.
- The core pipe maps options to `{ label, value, disabled, group }`, honors `mapProp` by pushing its return value as-is (extra runtime properties survive), and re-emits when `props.options` / `templateOptions.options` expressions change.
- The core type for `mapProp` is `(option: any) => FormlySelectOption`; returning extra properties such as `testId` works at runtime but may need a cast or a wider local annotation under strict type checking.
- Both components call `props.filter(label, filterOperator, value)` from `(filterChange)` once the input length reaches `minFilter`.

### `htmleditor`

A thin `FieldType` wrapping `<kendo-editor [formControl]="formControl">`.

## Conventions

- Prettier 3: single quotes, 2-space indent, 120 columns, trailing commas everywhere.
- ESLint 10 flat config (`eslint.config.js`): element selectors must be `formly-` kebab-case; attribute selectors use the `formly` prefix in camelCase. `@angular-eslint/prefer-standalone` and `@angular-eslint/template/prefer-control-flow` are intentionally off — the library is NgModule-based and the templates still use `*ngIf`/`*ngFor`.
- TypeScript 6 is `strict`, but `strictNullChecks` and `noPropertyAccessFromIndexSignature` are disabled; Angular compiles with `strictTemplates`.
- Jest 30 + `jest-preset-angular` 17 with the **zoneless** setup (`setupZonelessTestEnv()` in `jestSetup.ts`); `jest-environment-jsdom` is a direct devDependency.
- Commit messages use Angular conventional commits: `type(scope): subject`. `commitlint.config.js` restricts the scope to `kendo` and allows `build`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `release`, `revert`, `style`, `test`, `chore`.
