# Upgrade para ngx-formly v11 (Angular 22 / Kendo 27) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Atualizar a biblioteca para `@ngx-formly/core`/`@ngx-formly/kendo` 11.4.1, Angular 22 e Kendo UI para Angular 27, removendo o `select-options.pipe.ts` duplicado que passou a existir no core do Formly (PR #3628), e publicar uma nova versão do pacote.

**Architecture:** O repositório é uma biblioteca ng-packagr com cinco secondary entry points (`grid`, `treegrid`, `combobox`, `multiselect`, `htmleditor`) que registram tipos Formly sobre `@ngx-formly/kendo`. O upgrade mantém exatamente esses cinco entry points e nomes de tipo; troca o pipe local `formlySelectOptionsExtra` pelo `FormlySelectOptionsPipe` do core (`formlySelectOptions`), habilita `props.trackByIndex` nos tipos de array (mudança de comportamento do Formly v11) e moderniza o toolchain (TypeScript 6, ESLint flat config, Jest 30).

**Tech Stack:** Angular 22.3, TypeScript 6.0, ng-packagr 22.3, Kendo UI para Angular 27, RxJS 7.8, Jest 30 + jest-preset-angular 17, ESLint 10 + angular-eslint 22, Prettier 3.

**Spec:** Este documento, seção "Requisitos" (não foi fornecido um spec separado).

## Requisitos

1. Atualizar `@ngx-formly/core` e `@ngx-formly/kendo` para a última versão: **11.4.1**.
2. Atualizar as dependências necessárias para essa versão: **Angular 22**, **Kendo UI para Angular 27**, TypeScript **6.0** e o toolchain de build/test/lint.
3. Remover o código duplicado que o PR [ngx-formly#3628](https://github.com/ngx-formly/ngx-formly/pull/3628) levou para o Formly. O PR (`feat(core): enable map function on transform option`, merged em 2026-05-28, lançado no v8.0.0) adicionou `mapProp` a `FormlyFieldSelectProps`/`ITransformOption` em `src/core/select/src/select-options.pipe.ts`. Neste repositório, a mesma lógica está copiada em `combobox/src/select-options.pipe.ts` e `multiselect/src/select-options.pipe.ts`.
4. Manter os cinco entry points secundários e os nomes públicos dos tipos: `grid`, `treegrid`, `combobox`, `multiselect`, `htmleditor`.
5. Gerar um pacote construível, inspecionável e publicável como versão **11.4.1**.

**O que NÃO foi movido para o upstream:** `@ngx-formly/kendo@11.4.1` expõe apenas `checkbox`, `form-field`, `input`, `radio`, `select` e `textarea`. Grid, TreeGrid, ComboBox, MultiSelect e HtmlEditor continuam sendo responsabilidade deste pacote.

## Global Constraints

- Node.js: `^22.22.3 || ^24.15.0 || >=26.0.0` (exigência do Angular 22). Use **24.15.0** e atualize `.node-version`.
- Angular: `@angular/core|common|forms|compiler|compiler-cli|platform-browser|localize|language-service` = **22.3.3**; CLI/devkit = **22.3.1**.
- TypeScript: **6.0.3** (`>=6.0 <6.1`, exigência do Angular 22).
- Formly: `@ngx-formly/core` e `@ngx-formly/kendo` = **11.4.1**.
- Kendo: pacotes `@progress/kendo-angular-*` = **27.0.0**; tema `14.11.1`; `kendo-drawing ^1.25.8`; `kendo-licensing ^1.13.1`; `kendo-data-query ^1.7.4`.
- O `package.json` publicado é `src/ui/kendo/package.json`; o `version` dele é um placeholder (`0.0.0-FORMLY-VERSION`) sobrescrito por `build/build.ts` com a versão do `package.json` raiz.
- Não introduza `tseslint.configs.recommended` nem `templateAccessibility` nesta migração: o objetivo é preservar a superfície de lint atual, não criar centenas de erros de `no-explicit-any`.
- Nenhum `npm publish` real sem confirmação do usuário; sempre rode `--dry-run` primeiro.
- Ao final de cada task, os comandos de verificação indicados devem passar antes do commit.

## Review Focus

1. **Arrays posicionais no Formly v11:** a mudança "row fields/control state follow model values on indexed insertion/removal" exige `props.trackByIndex: true` em `grid` e `treegrid`; sem isso, `add`/`remove` podem desalinhar linhas e controles.
2. **`mapProp` após a deduplicação:** o pipe do core tipa `mapProp` como `(option) => FormlySelectOption`, mas preserva propriedades extras em runtime. Consumidores que retornam `{ label, value, testId }` continuam funcionando; valide com teste.
3. **Templates estritos com Angular 22 + Kendo 27:** `strictTemplates` pode revelar incompatibilidades de inputs Kendo (`icon`, `title`, `[data]`, `fetchChildren`, `hasChildren`). O build ng-packagr é o gate.
4. **Edição inline:** o grid mantém todas as linhas em edição via `grid.editRow`/`grid.closeRow`; confirme que os controles passados ao Kendo continuam sendo os controles corretos após inserção/remoção.
5. **Setup do Jest 17:** `jest-preset-angular/setup-jest` foi removido; é obrigatório chamar `setupZonelessTestEnv()` (ou `setupZoneTestEnv()`), senão o TestBed não inicializa.

---

## Version Matrix

| Pacote | Versão |
|---|---|
| `@angular/*` (core/common/forms/compiler/compiler-cli/platform-browser/localize/language-service) | `22.3.3` |
| `@angular/cli`, `@angular-devkit/build-angular` | `22.3.1` |
| `typescript` | `6.0.3` |
| `ng-packagr` | `22.3.0` |
| `@ngx-formly/core`, `@ngx-formly/kendo` | `11.4.1` |
| `@progress/kendo-angular-*` | `27.0.0` |
| `@progress/kendo-theme-default` | `14.11.1` |
| `@progress/kendo-drawing` | `^1.25.8` |
| `@progress/kendo-licensing` | `^1.13.1` |
| `@progress/kendo-data-query` | `^1.7.4` |
| `rxjs` | `7.8.2` |
| `tslib` | `^2.9.1` |
| `jest` | `30.5.2` |
| `jest-preset-angular` | `17.0.3` |
| `jest-extended` | `7.0.0` |
| `jsdom` | `31.3.0` |
| `@types/jest` | `30.0.0` |
| `@types/node` | `^24.19.5` |
| `eslint` | `10.17.0` |
| `angular-eslint` / `@angular-eslint/builder` | `22.8.0` |
| `prettier` | `3.10.2` |
| `tsx` (substitui `ts-node`) | `4.23.16` |
| `husky` / `lint-staged` | `9.1.7` / `17.7.0` |
| `@commitlint/cli` / `@commitlint/config-angular` | `21.3.0` |
| `commitizen` / `cz-conventional-changelog` | `6.1.0` / `6.1.3` |
| `standard-version` | `9.5.0` |
| Versão publicada do pacote | `11.4.1` |

## File Structure

**Modificar:**
- `package.json` — dependências, scripts, remoção de configuração morta (`bundlesize`).
- `src/ui/kendo/package.json` — `peerDependencies` do pacote publicado.
- `tsconfig.json`, `tsconfig.lib.json`, `tsconfig.spec.json` — TypeScript 6 / Angular 22.
- `angular.json` — manter apenas o projeto da biblioteca.
- `jest.config.js`, `jestSetup.ts` — Jest 30/preset 17.
- `src/ui/kendo/combobox/src/combobox.type.ts`, `combobox.module.ts`.
- `src/ui/kendo/multiselect/src/multiselect.type.ts`, `multiselect.module.ts`.
- `src/ui/kendo/grid/src/grid.type.ts`, `src/ui/kendo/treegrid/src/treegrid.type.ts`.
- `build/build.ts`, `build/util.ts`.
- `README.md`.
- `.node-version`.

**Criar:**
- `eslint.config.js` (flat config).
- `.husky/pre-commit`, `.husky/commit-msg`.
- `src/ui/kendo/grid/src/grid.key.pipe.spec.ts`.
- `src/ui/kendo/grid/src/grid.display.pipe.spec.ts`.
- `src/ui/kendo/grid/src/grid.fieldgroup.pipe.spec.ts`.
- `src/ui/kendo/grid/src/grid.type.spec.ts`.
- `src/ui/kendo/treegrid/src/treegrid.key.pipe.spec.ts`.
- `src/ui/kendo/treegrid/src/treegrid.type.spec.ts`.
- `src/ui/kendo/core-select-options.spec.ts`.
- `CHANGELOG.md`.

**Remover:**
- `src/ui/kendo/combobox/src/select-options.pipe.ts`.
- `src/ui/kendo/multiselect/src/select-options.pipe.ts`.
- `.eslintrc.json`, `src/ui/kendo/.eslintrc.json`.
- `build/tsconfig.json`, `build/schematics.ts`.
- `cypress/`, `cypress.config.ts`, `karma.conf.js`, `index.ts`.

---

### Task 1: Branch, Node e baseline

**Files:**
- Modify: `.node-version`

**Interfaces:**
- Produces: branch `chore/formly-v11-upgrade` e Node 24.15+ ativo para todas as tasks seguintes.

- [ ] **Step 1: Criar o branch de trabalho**

```bash
git switch -c chore/formly-v11-upgrade
```

- [ ] **Step 2: Garantir Node 24.15+**

Atualize o Node para `24.15.0` (ou `22.22.3`) e confirme:

```bash
node -v
```

Expected: `v24.15.0` ou superior (mas `< 25` não é exigido; `>=26` também é aceito).

- [ ] **Step 3: Atualizar `.node-version`**

Conteúdo do arquivo: `24.15.0`.

- [ ] **Step 4: Isolar a alteração local já existente no `package.json`**

O worktree já contém uma alteração não commitada em `package.json`. Commite-a antes do upgrade:

```bash
git add package.json
git commit -m "chore(kendo): sync local dependency versions

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

- [ ] **Step 5: Commitar a versão do Node**

```bash
git add .node-version
git commit -m "chore(kendo): require node 24.15 for angular 22

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 2: Atualizar manifests de dependências

**Files:**
- Modify: `package.json`
- Modify: `src/ui/kendo/package.json`
- Modify: `package-lock.json` (via `npm install`)

**Interfaces:**
- Produces: resolução única de `@angular/core@22.3.3`, `@ngx-formly/core@11.4.1`, `@progress/kendo-angular-grid@27.0.0`, `typescript@6.0.3`.
- Produces: o bloco `peerDependencies` do pacote publicado, consumido pela Task 9.

- [ ] **Step 1: Substituir `dependencies` do `package.json` raiz**

```json
"dependencies": {
  "@angular/common": "22.3.3",
  "@angular/core": "22.3.3",
  "@angular/forms": "22.3.3",
  "@angular/platform-browser": "22.3.3",
  "@ngx-formly/core": "11.4.1",
  "@ngx-formly/kendo": "11.4.1",
  "@progress/kendo-angular-common": "27.0.0",
  "@progress/kendo-angular-dropdowns": "27.0.0",
  "@progress/kendo-angular-editor": "27.0.0",
  "@progress/kendo-angular-grid": "27.0.0",
  "@progress/kendo-angular-inputs": "27.0.0",
  "@progress/kendo-angular-intl": "27.0.0",
  "@progress/kendo-angular-l10n": "27.0.0",
  "@progress/kendo-angular-label": "27.0.0",
  "@progress/kendo-angular-popup": "27.0.0",
  "@progress/kendo-angular-treelist": "27.0.0",
  "@progress/kendo-angular-treeview": "27.0.0",
  "@progress/kendo-data-query": "^1.7.4",
  "@progress/kendo-drawing": "^1.25.8",
  "@progress/kendo-licensing": "^1.13.1",
  "@progress/kendo-theme-default": "14.11.1",
  "rxjs": "7.8.2",
  "tslib": "^2.9.1"
}
```

Remova `@angular/animations`, `@angular/cdk`, `@angular/material`, `@angular/router`, `@angular/platform-server`, `@angular/platform-browser-dynamic`, `@angular/localize` e `zone.js` deste bloco (os dois últimos vão para `devDependencies` / são desnecessários).

- [ ] **Step 2: Substituir `devDependencies` do `package.json` raiz**

```json
"devDependencies": {
  "@angular/cli": "22.3.1",
  "@angular/compiler": "22.3.3",
  "@angular/compiler-cli": "22.3.3",
  "@angular-devkit/build-angular": "22.3.1",
  "@angular-eslint/builder": "22.8.0",
  "@angular-eslint/schematics": "22.8.0",
  "@angular/language-service": "22.3.3",
  "@angular/localize": "22.3.3",
  "@commitlint/cli": "21.3.0",
  "@commitlint/config-angular": "21.3.0",
  "@types/jest": "30.0.0",
  "@types/node": "^24.19.5",
  "angular-eslint": "22.8.0",
  "commitizen": "6.1.0",
  "cz-conventional-changelog": "6.1.3",
  "eslint": "10.17.0",
  "husky": "9.1.7",
  "jest": "30.5.2",
  "jest-extended": "7.0.0",
  "jest-preset-angular": "17.0.3",
  "jsdom": "31.3.0",
  "lint-staged": "17.7.0",
  "ng-packagr": "22.3.0",
  "prettier": "3.10.2",
  "standard-version": "9.5.0",
  "tsx": "4.23.16",
  "typescript": "6.0.3",
  "typescript-eslint": "8.75.0"
}
```

Remova: `@angular-eslint/eslint-plugin`, `@angular-eslint/eslint-plugin-template`, `@angular-eslint/template-parser`, `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`, `@types/express`, `@types/json-schema`, `@schematics/angular`, `@angular-devkit/core`, `@angular-devkit/schematics`, `codecov`, `conventional-github-releaser`, `cypress`, `github-contributors-list`, `highlight-loader`, `highlight.js`, `html-loader`, `json-formatter-js`, `markdown-loader`, `raw-loader`, `ts-jest`, `ts-loader`, `ts-node`, `webpack`.

- [ ] **Step 3: Atualizar scripts do `package.json` raiz**

```json
"scripts": {
  "lint": "eslint \"src/**/*.ts\" \"src/**/*.html\"",
  "lint:fix": "eslint \"src/**/*.ts\" \"src/**/*.html\" --fix",
  "format": "prettier --check \"**/*.{ts,json,css,scss,html}\" --cache",
  "format:fix": "prettier --write \"**/*.{ts,json,css,scss,html}\" --cache",
  "commit": "git-cz",
  "build": "tsx build/build.ts",
  "release": "standard-version",
  "publish": "tsx build/publish.ts",
  "test": "jest",
  "test:watch": "jest --watch",
  "prepare": "husky"
}
```

Remova `contrib:generate`, `github-release`, `start`, `demo`, `e2e:ssr`, `dev:ssr`, `serve:ssr`, `build:ssr` e `prerender` (referenciam `demo/`, `integration/` e Cypress que não existem no repositório). Remova também o bloco `bundlesize` (aponta para `fesm2020`, que o ng-packagr 22 não gera).

- [ ] **Step 4: Atualizar `src/ui/kendo/package.json`**

```json
{
  "name": "@luizfbicalho/ngx-formly-kendo-extras",
  "version": "0.0.0-FORMLY-VERSION",
  "license": "MIT",
  "dependencies": {
    "tslib": "^2.9.1"
  },
  "peerDependencies": {
    "@angular/common": "^22.0.0",
    "@angular/core": "^22.0.0",
    "@angular/forms": "^22.0.0",
    "@ngx-formly/core": "^11.4.1",
    "@ngx-formly/kendo": "^11.4.1",
    "@progress/kendo-angular-dropdowns": "^27.0.0",
    "@progress/kendo-angular-editor": "^27.0.0",
    "@progress/kendo-angular-grid": "^27.0.0",
    "@progress/kendo-angular-inputs": "^27.0.0",
    "@progress/kendo-angular-label": "^27.0.0",
    "@progress/kendo-angular-treelist": "^27.0.0",
    "rxjs": "^7.8.0"
  }
}
```

- [ ] **Step 5: Reinstalar e verificar a resolução**

```bash
npm install
npm ls @angular/core @ngx-formly/core @ngx-formly/kendo @progress/kendo-angular-grid typescript jest
```

Expected: uma única versão de cada pacote; nenhum `UNMET DEPENDENCY`, `invalid` ou `ERESOLVE`. Se o lock antigo impedir a atualização, remova `node_modules` e `package-lock.json` e rode `npm install` novamente.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/ui/kendo/package.json
git commit -m "build(kendo): upgrade to angular 22, kendo 27 and formly 11.4.1

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 3: Configuração TypeScript e workspace

**Files:**
- Modify: `tsconfig.json`
- Modify: `src/ui/kendo/tsconfig.lib.json`
- Modify: `tsconfig.spec.json`
- Modify: `angular.json`
- Modify: `build/build.ts`
- Modify: `build/util.ts`
- Delete: `build/tsconfig.json`, `build/schematics.ts`, `index.ts`, `karma.conf.js`, `cypress.config.ts`, `cypress/`

**Interfaces:**
- Produces: `target ES2022`, `module preserve`; resolução de `@ngx-formly/*` via `node_modules` (sem `paths` mortos).
- Produces: `angular.json` com apenas o projeto `@luizfbicalho/ngx-formly-kendo-extras`.

- [ ] **Step 1: Substituir o conteúdo relevante de `tsconfig.json`**

```json
{
  "compileOnSave": false,
  "compilerOptions": {
    "strict": true,
    "strictNullChecks": false,
    "noPropertyAccessFromIndexSignature": false,
    "noImplicitOverride": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "isolatedModules": true,
    "experimentalDecorators": true,
    "importHelpers": true,
    "sourceMap": true,
    "declaration": false,
    "downlevelIteration": true,
    "resolveJsonModule": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2022",
    "module": "preserve",
    "lib": ["ES2022", "DOM"]
  },
  "exclude": ["dist/**/*"],
  "angularCompilerOptions": {
    "enableI18nLegacyMessageIdFormat": false,
    "strictInjectionParameters": true,
    "strictInputAccessModifiers": true,
    "strictTemplates": true
  }
}
```

Remova `baseUrl` e todo o bloco `paths` (`@ngx-formly/*` e `@assets/*` apontam para um monorepo que não existe neste checkout).

- [ ] **Step 2: Remover o `paths` obsoleto de `src/ui/kendo/tsconfig.lib.json`**

O arquivo deve continuar estendendo `../../../tsconfig.json` e mantendo `outDir`, `declaration`, `declarationMap`, `inlineSources`, `types: []` e `exclude`, mas **sem** o bloco `paths` que aponta para `dist/@ngx-formly/core`.

Além disso, torne explícito o entry point de cada secondary entry point em `src/ui/kendo/{grid,treegrid,combobox,multiselect,htmleditor}/ng-package.json`:

```json
{
  "lib": {
    "entryFile": "src/public_api.ts"
  }
}
```

Isso remove a dependência do default implícito do ng-packagr 22.

- [ ] **Step 3: Forçar CommonJS no `tsconfig.spec.json`**

Adicione `"module": "CommonJS"` em `compilerOptions` (o `module: preserve` do Angular 22 faria o ts-jest emitir ESM e quebraria o preset CJS do Jest):

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "module": "CommonJS",
    "types": ["jest", "node"],
    "noImplicitAny": false,
    "esModuleInterop": true
  }
}
```

- [ ] **Step 4: Enxugar `angular.json`**

Mantenha apenas o projeto `@luizfbicalho/ngx-formly-kendo-extras` (remova os projetos `app` e `ssr`, cujos diretórios `demo/` e `integration/` não existem) e preserve os blocos `$schema`, `version`, `newProjectRoot`, `cli` e `schematics`:

```json
"projects": {
  "@luizfbicalho/ngx-formly-kendo-extras": {
    "root": "src/ui/kendo",
    "sourceRoot": "src/ui/kendo/src",
    "projectType": "library",
    "prefix": "lib",
    "architect": {
      "build": {
        "builder": "@angular-devkit/build-angular:ng-packagr",
        "options": {
          "tsConfig": "src/ui/kendo/tsconfig.lib.json",
          "project": "src/ui/kendo/ng-package.json"
        },
        "configurations": {
          "production": {
            "tsConfig": "src/ui/kendo/tsconfig.lib.prod.json"
          }
        }
      },
      "lint": {
        "builder": "@angular-eslint/builder:lint",
        "options": {
          "lintFilePatterns": [
            "src/ui/kendo/**/*.ts",
            "src/ui/kendo/**/*.html"
          ]
        }
      }
    }
  }
}
```

- [ ] **Step 5: Remover arquivos mortos**

```bash
git rm -r cypress cypress.config.ts karma.conf.js index.ts build/tsconfig.json build/schematics.ts
```

- [ ] **Step 6: Simplificar `build/build.ts` e `build/util.ts`**

Em `build/util.ts`, remova `copyDirSync` (usado só pelo `schematics.ts`). Em `build/build.ts`, remova o branch `name === 'schematics'`, troque `PACKAGES.map(...)` por um `for (const name of PACKAGES)`, e troque o `fs.copyFile(..., callback)` por `fs.copyFileSync('README.md', \`${pkgDir}/README.md\`)` para evitar corrida no fim do processo.

- [ ] **Step 7: Verificar a configuração da biblioteca**

```bash
npx tsc -p src/ui/kendo/tsconfig.lib.json --noEmit
```

Expected: exit code 0. Não use o `tsconfig.json` raiz neste momento: ele também compila `jestSetup.ts`, que só será migrado na Task 5.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "refactor(kendo): modernize typescript and workspace configuration

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 4: Migrar ESLint para flat config

**Files:**
- Create: `eslint.config.js`
- Delete: `.eslintrc.json`, `src/ui/kendo/.eslintrc.json`
- Create: `.husky/pre-commit`, `.husky/commit-msg`

**Interfaces:**
- Produces: `npm run lint` executável com ESLint 10, preservando as regras atuais.
- Produces: hooks Husky 9 para lint-staged e commitlint.

- [ ] **Step 1: Criar `eslint.config.js`**

```js
// @ts-check
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = defineConfig([
  {
    ignores: ['dist/**', 'node_modules/**', '.angular/**', 'coverage/**'],
  },
  {
    files: ['**/*.ts'],
    extends: [angular.configs.tsRecommended],
    plugins: { '@typescript-eslint': tseslint.plugin },
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'formly', style: 'kebab-case' },
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'formly', style: 'camelCase' },
      ],
      '@angular-eslint/no-conflicting-lifecycle': 'off',
      '@angular-eslint/no-host-metadata-property': 'warn',
      '@angular-eslint/directive-class-suffix': 'off',
      '@angular-eslint/component-class-suffix': 'off',
      '@angular-eslint/prefer-standalone': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended],
    rules: {
      '@angular-eslint/template/eqeqeq': [
        'warn',
        { allowNullOrUndefined: true },
      ],
      '@angular-eslint/template/prefer-control-flow': 'off',
    },
  },
]);
```

As duas regras desligadas preservam a superfície atual: `prefer-standalone` (os cinco tipos são NgModule-based) e `prefer-control-flow` (os templates usam `*ngIf`/`*ngFor`). Migrar para `@if`/`@for` e standalone fica como follow-up separado.

- [ ] **Step 2: Remover as configs antigas**

```bash
git rm .eslintrc.json src/ui/kendo/.eslintrc.json
```

- [ ] **Step 3: Criar os hooks Husky 9**

`.husky/pre-commit`:

```sh
npx lint-staged
```

`.husky/commit-msg`:

```sh
npx --no -- commitlint --edit "$1"
```

Garanta que os arquivos sejam executáveis (`git update-index --chmod=+x .husky/pre-commit .husky/commit-msg`).

- [ ] **Step 4: Rodar o lint**

```bash
npm run lint
```

Expected: exit code 0. Se surgirem erros de regras que não existiam na config antiga, ajuste o código ou desligue a regra específica em `eslint.config.js`; não adicione `tseslint.configs.recommended`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "refactor(kendo): migrate eslint to flat config

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 5: Migrar o setup do Jest

**Files:**
- Modify: `jest.config.js`
- Modify: `jestSetup.ts`

**Interfaces:**
- Produces: TestBed inicializado sem `setup-jest`; resolução de `@ngx-formly/*` via `node_modules`.

- [ ] **Step 1: Simplificar `jest.config.js`**

Remova o `require('ts-jest')`, o `pathsToModuleNameMapper(...)` e todo o `moduleNameMapper` (os caminhos `src/core` e `src/ui/*` não existem), e remova `globalSetup: 'jest-preset-angular/global-setup'` (não existe mais no preset 17).

```js
/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-preset-angular',
  roots: ['<rootDir>/src/'],
  testMatch: ['**/?(*.)+(spec|test).ts'],
  setupFilesAfterEnv: ['jest-extended/all', '<rootDir>/jestSetup.ts'],
  coverageReporters: ['html'],
  testPathIgnorePatterns: ['/node_modules/'],
};
```

- [ ] **Step 2: Migrar `jestSetup.ts` para `setup-env/zoneless`**

Substitua `import 'jest-preset-angular/setup-jest';` por:

```ts
import '@angular/localize/init';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';

setupZonelessTestEnv();
```

Mantenha o restante do arquivo (polyfills de `scrollIntoView`, `CSS`, `matchMedia`, etc.).

- [ ] **Step 3: Validar a configuração sem testes**

```bash
npm test -- --passWithNoTests
```

Expected: exit code 0 com "No tests found, exiting with code 0" (ou equivalente).

- [ ] **Step 4: Commit**

```bash
git add jest.config.js jestSetup.ts
git commit -m "test(kendo): migrate jest to preset-angular 17

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 6: Testes de caracterização dos pipes

**Files:**
- Create: `src/ui/kendo/grid/src/grid.key.pipe.spec.ts`
- Create: `src/ui/kendo/grid/src/grid.display.pipe.spec.ts`
- Create: `src/ui/kendo/grid/src/grid.fieldgroup.pipe.spec.ts`
- Create: `src/ui/kendo/treegrid/src/treegrid.key.pipe.spec.ts`

**Interfaces:**
- Produces: suíte Jest verde que valida o novo setup antes de qualquer mudança de código-fonte.

- [ ] **Step 1: Testar `GridKeyPipe`**

```ts
import { GridKeyPipe } from './grid.key.pipe';

describe('GridKeyPipe', () => {
  const pipe = new GridKeyPipe();

  it('joins composite keys with commas', () => {
    expect(pipe.transform(['a', 'b'])).toBe('a,b');
  });

  it('stringifies scalar keys', () => {
    expect(pipe.transform(3)).toBe('3');
  });
});
```

- [ ] **Step 2: Testar `GridDisplayPipe`**

```ts
import { GridDisplayPipe } from './grid.display.pipe';
import { FormlyFieldConfig } from '@ngx-formly/core';

const field = (displayExpression: string | string[]) =>
  ({ props: { displayExpression } }) as FormlyFieldConfig;

describe('GridDisplayPipe', () => {
  const pipe = new GridDisplayPipe();

  it('reads a top-level property', () => {
    expect(pipe.transform({ name: 'x' }, field('name'))).toBe('x');
  });

  it('reads a nested path', () => {
    expect(pipe.transform({ a: { b: 'y' } }, field(['a', 'b']))).toBe('y');
  });

  it('returns an empty string when the path is missing', () => {
    expect(pipe.transform({ a: {} }, field(['a', 'b']))).toBe('');
  });
});
```

- [ ] **Step 3: Testar `GridFieldGroupPipe`**

```ts
import { GridFieldGroupPipe } from './grid.fieldgroup.pipe';
import { FormlyFieldConfig } from '@ngx-formly/core';

describe('GridFieldGroupPipe', () => {
  const pipe = new GridFieldGroupPipe();

  it('returns fieldGroup from an object fieldArray', () => {
    const field = {
      fieldArray: { fieldGroup: [{ key: 'a' }] },
    } as FormlyFieldConfig;
    expect(pipe.transform(field)).toEqual([{ key: 'a' }]);
  });

  it('calls a function fieldArray', () => {
    const fieldArray = jest.fn().mockReturnValue({ fieldGroup: [{ key: 'b' }] });
    const field = { fieldArray } as unknown as FormlyFieldConfig;
    expect(pipe.transform(field)).toEqual([{ key: 'b' }]);
    expect(fieldArray).toHaveBeenCalledWith(field);
  });

  it('returns an empty array when fieldArray is absent', () => {
    expect(pipe.transform({} as FormlyFieldConfig)).toEqual([]);
  });
});
```

- [ ] **Step 4: Testar `TreeGridKeyPipe`**

```ts
import { TreeGridKeyPipe } from './treegrid.key.pipe';

describe('TreeGridKeyPipe', () => {
  const pipe = new TreeGridKeyPipe();

  it('joins composite keys with commas', () => {
    expect(pipe.transform(['id', 'tenant'])).toBe('id,tenant');
  });

  it('stringifies scalar keys', () => {
    expect(pipe.transform('id')).toBe('id');
  });
});
```

- [ ] **Step 5: Rodar a suíte**

```bash
npm test -- --ci
```

Expected: 4 suites, 10 testes, todos passando.

- [ ] **Step 6: Commit**

```bash
git add src/ui/kendo
git commit -m "test(kendo): add characterization tests for grid pipes

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 7: Remover o `select-options.pipe.ts` duplicado

**Files:**
- Delete: `src/ui/kendo/combobox/src/select-options.pipe.ts`
- Delete: `src/ui/kendo/multiselect/src/select-options.pipe.ts`
- Modify: `src/ui/kendo/combobox/src/combobox.type.ts`
- Modify: `src/ui/kendo/combobox/src/combobox.module.ts`
- Modify: `src/ui/kendo/multiselect/src/multiselect.type.ts`
- Modify: `src/ui/kendo/multiselect/src/multiselect.module.ts`
- Create: `src/ui/kendo/core-select-options.spec.ts`

**Interfaces:**
- Consumes: `FormlySelectOptionsPipe` e `FormlyFieldSelectProps` de `@ngx-formly/core/select` (Formly 11.4.1).
- Produces: templates usando o pipe `formlySelectOptions`; nenhum símbolo `formlySelectOptionsExtra` restante.

- [ ] **Step 1: Atualizar `combobox.type.ts`**

Troque o import local por:

```ts
import { FormlyFieldSelectProps } from '@ngx-formly/core/select';
```

Remova `import { FormlySelectOption } from './select-options.pipe';` e remova `mapProp` da interface `ComboBoxProps` (ele já vem de `FormlyFieldSelectProps`). No template, troque:

```html
[data]="props.options | formlySelectOptionsExtra : field | async"
```

por:

```html
[data]="props.options | formlySelectOptions : field | async"
```

Mantenha `primitive`, `filterable`, `minFilter`, `filterOperator` e `filter` na interface local.

- [ ] **Step 2: Atualizar `multiselect.type.ts`**

Faça exatamente as mesmas mudanças do Step 1: importe `FormlyFieldSelectProps` de `@ngx-formly/core/select`, remova o import de `./select-options.pipe` e o `mapProp` local, e troque o pipe no template para `formlySelectOptions`.

- [ ] **Step 3: Atualizar os módulos**

Em `combobox.module.ts` e `multiselect.module.ts`, remova `import { FormlySelectOptionsPipe } from './select-options.pipe';` e remova `FormlySelectOptionsPipe` do array `declarations`. Mantenha `FormlySelectModule as FormlyCoreSelectModule` em `imports` (ele exporta `LegacyFormlySelectOptionsPipe` com o nome `formlySelectOptions`).

- [ ] **Step 4: Remover os arquivos duplicados**

```bash
git rm src/ui/kendo/combobox/src/select-options.pipe.ts src/ui/kendo/multiselect/src/select-options.pipe.ts
```

- [ ] **Step 5: Adicionar o teste de contrato do `mapProp`**

`src/ui/kendo/core-select-options.spec.ts`:

```ts
import { firstValueFrom } from 'rxjs';
import { FormlySelectOptionsPipe } from '@ngx-formly/core/select';

describe('core FormlySelectOptionsPipe mapProp (PR #3628)', () => {
  it('keeps extra properties produced by mapProp', async () => {
    const pipe = new FormlySelectOptionsPipe();
    const field = {
      props: {
        options: [{ name: 'A', id: 1 }],
        mapProp: (option: any) => ({
          label: option.name,
          value: option.id,
          testId: option.id,
        }),
      },
    } as any;

    const result = await firstValueFrom(
      pipe.transform(field.props.options, field),
    );

    expect(result).toEqual([{ label: 'A', value: 1, testId: 1 }]);
  });
});
```

- [ ] **Step 6: Verificar que não sobrou referência**

```bash
grep -R "formlySelectOptionsExtra\|select-options\.pipe" src/ || echo "no duplicates"
```

Expected: `no duplicates`.

- [ ] **Step 7: Rodar testes e build**

```bash
npm test -- --ci
npm run build
```

Expected: todos os testes passam; o build ng-packagr conclui sem erros.

> Nota de deduplicação: o pipe do core também adiciona reuso de identidade e `ɵgetOptionSources`; a troca não é apenas cosmética, é a implementação upstream que substitui a cópia local.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "refactor(kendo): use core select options pipe

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 8: Migrar os tipos de array para o Formly v11

**Files:**
- Modify: `src/ui/kendo/grid/src/grid.type.ts`
- Modify: `src/ui/kendo/treegrid/src/treegrid.type.ts`
- Create: `src/ui/kendo/grid/src/grid.type.spec.ts`
- Create: `src/ui/kendo/treegrid/src/treegrid.type.spec.ts`

**Interfaces:**
- Produces: `defaultOptions.props.trackByIndex === true` em `KendoGridComponent` e `KendoTreeGridComponent`.
- Consumes: `FieldArrayType` de `@ngx-formly/core@11.4.1`.

- [ ] **Step 1: Adicionar `trackByIndex` ao grid**

Em `grid.type.ts`, adicione `trackByIndex: true` ao objeto `props` de `defaultOptions`:

```ts
override defaultOptions = {
  props: {
    trackByIndex: true,
    textRemove: 'Remove',
    // ...demais defaults existentes
  },
};
```

- [ ] **Step 2: Adicionar `defaultOptions` ao treegrid**

Em `treegrid.type.ts`, adicione antes dos métodos:

```ts
override defaultOptions = {
  props: {
    trackByIndex: true,
  },
};
```

- [ ] **Step 3: Testar os defaults e a integração de edição do grid**

`grid.type.spec.ts`:

```ts
import { FormArray, FormGroup } from '@angular/forms';
import { KendoGridComponent } from './grid.type';

function createGrid() {
  const component = new KendoGridComponent();
  const formControl = new FormArray([new FormGroup({})]);
  component.field = {
    formControl,
    model: [{ a: 1 }],
    props: {},
  } as any;
  component.grid = {
    editRow: jest.fn(),
    closeRow: jest.fn(),
  } as any;
  return { component, formControl };
}

describe('KendoGridComponent', () => {
  it('keeps array fields at fixed indices for Formly v11', () => {
    expect(new KendoGridComponent().defaultOptions.props.trackByIndex).toBe(
      true,
    );
  });

  it('enters edit mode and puts every row in edit state', () => {
    const { component, formControl } = createGrid();

    component.onEdit();

    expect(component.grid.editRow).toHaveBeenCalledWith(
      0,
      formControl.controls[0],
    );
    expect(formControl.enabled).toBe(true);
  });

  it('saves by closing rows and disabling the control', () => {
    const { component, formControl } = createGrid();

    component.onSave();

    expect(component.grid.closeRow).toHaveBeenCalledWith(0);
    expect(formControl.enabled).toBe(false);
  });
});
```

`treegrid.type.spec.ts`:

```ts
import { KendoTreeGridComponent } from './treegrid.type';

describe('KendoTreeGridComponent', () => {
  it('keeps array fields at fixed indices for Formly v11', () => {
    expect(
      new KendoTreeGridComponent().defaultOptions.props.trackByIndex,
    ).toBe(true);
  });
});
```

- [ ] **Step 4: Rodar os testes**

```bash
npm test -- --ci
```

Expected: todas as suítes passam, incluindo os 4 novos testes.

- [ ] **Step 5: Rodar o build**

```bash
npm run build
```

Expected: sucesso. Se o compilador apontar erros de tipo em templates Kendo, ajuste o template/input mantendo o comportamento visual; não relaxe `strictTemplates`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "fix(kendo): enable trackByIndex for array field types

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 9: Verificação completa do pacote

**Files:**
- No source changes expected.

**Interfaces:**
- Consumes: todos os artefatos anteriores.
- Produces: confirmação de que `dist/@luizfbicalho/ngx-formly-kendo-extras` está pronto para publicação.

- [ ] **Step 1: Rodar lint, testes e build em sequência**

```bash
npm run lint
npm test -- --ci
npm run build
```

Expected: três comandos com exit code 0.

- [ ] **Step 2: Inspecionar o manifest publicado**

```bash
node -e "const p=require('./dist/@luizfbicalho/ngx-formly-kendo-extras/package.json'); console.log(p.version, Object.keys(p.exports))"
```

Expected: `11.4.1` e as chaves `.`, `./grid`, `./treegrid`, `./combobox`, `./multiselect`, `./htmleditor` (além de `./package.json`).

- [ ] **Step 3: Confirmar que o duplicado sumiu do artefato**

```bash
grep -R "formlySelectOptionsExtra" dist/@luizfbicalho/ngx-formly-kendo-extras || echo "no duplicates"
```

Expected: `no duplicates`.

- [ ] **Step 4: Fazer o dry-run do pacote**

```bash
cd dist/@luizfbicalho/ngx-formly-kendo-extras
npm pack --dry-run
```

Expected: a lista de arquivos contém os bundles e `.d.ts` dos cinco entry points, `README.md` e `package.json`; nenhum `select-options.pipe` local.

- [ ] **Step 5: Commit (se houver ajustes)**

```bash
git status
```

Se houver alterações, commite com `chore(kendo): prepare v11.4.1 package`. O diretório `dist` é ignorado pelo git.

---

### Task 10: Metadados de release e publicação

**Files:**
- Modify: `package.json` (version, description)
- Modify: `README.md`
- Create: `CHANGELOG.md`

**Interfaces:**
- Produces: versão `11.4.1`, documentação de compatibilidade e pacote publicado (somente após confirmação do usuário).

- [ ] **Step 1: Definir a versão**

```bash
npm version 11.4.1 --no-git-tag-version
```

Confirme que `package.json` raiz está em `11.4.1`. Não altere o placeholder em `src/ui/kendo/package.json`; o `build.ts` o sobrescreve.

- [ ] **Step 2: Atualizar a descrição do `package.json`**

Substitua a descrição genérica do Formly por:

```json
"description": "Additional Formly field types for Kendo UI for Angular: grid, treegrid, combobox, multiselect and htmleditor."
```

- [ ] **Step 3: Atualizar o `README.md`**

```md
# ngx-formly-kendo-extras

Additional Formly field types for Kendo UI for Angular.

## Compatibility

| Package | Version |
| --- | --- |
| `@luizfbicalho/ngx-formly-kendo-extras` | `11.4.1` |
| `@ngx-formly/core` / `@ngx-formly/kendo` | `^11.4.1` |
| `@angular/core` | `^22.0.0` |
| `@progress/kendo-angular-*` | `^27.0.0` |

## Included types

- `grid` — editable array-of-objects Kendo Grid
- `treegrid` — inline-editable Kendo TreeList
- `combobox` — filterable combo box
- `multiselect` — filterable multi-select
- `htmleditor` — Kendo Editor

Import `FormlyKendoExtrasModule` from the package root, or an individual
secondary entry point such as `@luizfbicalho/ngx-formly-kendo-extras/grid`.
```

- [ ] **Step 4: Criar o `CHANGELOG.md`**

```md
# Changelog

## 11.4.1

- Upgrade `@ngx-formly/core` and `@ngx-formly/kendo` to 11.4.1.
- Upgrade to Angular 22 and Kendo UI for Angular 27.
- Remove the duplicated `select-options.pipe.ts` from `combobox` and
  `multiselect`; use the core `formlySelectOptions` pipe (`mapProp` support
  landed upstream in ngx-formly#3628).
- Enable `props.trackByIndex` on `grid` and `treegrid` for Formly v11 array
  semantics.
- Migrate tooling to TypeScript 6, ESLint 10 flat config and Jest 30.
```

- [ ] **Step 5: Rebuild e dry-run de publicação**

```bash
npm run build
cd dist/@luizfbicalho/ngx-formly-kendo-extras
npm publish --dry-run --access public
```

Expected: o dry-run lista o tarball, versão `11.4.1`, peerDependencies corretas e nenhum erro.

- [ ] **Step 6: Commit e tag**

```bash
git add package.json README.md CHANGELOG.md
git commit -m "release(kendo): v11.4.1

Co-Authored-By: Claude Code <noreply@anthropic.com>"
git tag v11.4.1
```

- [ ] **Step 7: Publicar (somente após confirmação do usuário)**

```bash
npm whoami
npm run publish
```

`npm run publish` publica cada pacote de `PACKAGES` com `--access public`. **Não execute este passo sem confirmação explícita do usuário**, pois é uma ação externa e irreversível.

---

## Self-Review

- **Cobertura do spec:** upgrade do Formly (Task 2), Angular/Kendo/toolchain (Tasks 2–5), remoção do duplicado (Task 7), `trackByIndex` (Task 8), nova versão publicável (Tasks 9–10). Todos os requisitos têm task.
- **Consistência de nomes:** `formlySelectOptions` é o único nome de pipe usado; `trackByIndex` é a única flag de array; `KendoGridComponent`/`KendoTreeGridComponent` mantêm os nomes existentes.
- **Review Focus coberto:** itens 1 e 4 têm testes em `grid.type.spec.ts`/`treegrid.type.spec.ts`; item 2 tem teste em `core-select-options.spec.ts`; item 3 é o gate de build; item 5 é o `npm test` da Task 6.
- **Suposição verificada:** `@ngx-formly/kendo@11.4.1` não expõe grid/treegrid/combobox/multiselect/htmleditor; os cinco entry points continuam necessários. As APIs Kendo usadas (`editRow`, `closeRow`, `reload`, `expand`, diretivas `kendoGrid*`/`kendoTreeList*`) existem no Kendo 27.
