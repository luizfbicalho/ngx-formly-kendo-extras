# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### 11.4.2 (2026-12-14)

## 11.4.1

- Upgrade `@ngx-formly/core` and `@ngx-formly/kendo` to 11.4.1.
- Upgrade to Angular 22 and Kendo UI for Angular 27.
- Remove the duplicated `select-options.pipe.ts` from `combobox` and
  `multiselect`; use the core `formlySelectOptions` pipe (`mapProp` support
  landed upstream in ngx-formly#3628).
- Enable `props.trackByIndex` on `grid` and `treegrid` for Formly v11 array
  semantics.
- Migrate tooling to TypeScript 6, ESLint 10 flat config and Jest 30.
