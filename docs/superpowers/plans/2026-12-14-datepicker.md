# Campos Formly `datepicker` e `datetimepicker` — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar dois tipos Formly que embrulham `kendo-datepicker` e `kendo-datetimepicker`, com `required`, formato, `minDate`/`maxDate` estáticos e vinculados a outro campo, e timezone opcional (model `Date` local ou string ISO UTC).

**Architecture:** Dois secondary entry points independentes (`datepicker`, `datetimepicker`), cada um com módulo, componente `FieldType`, props e uma cópia de `date-input.util.ts`. Cada componente mantém um `FormControl<Date | null>` interno (`viewControl`) ligado ao Kendo e o sincroniza com o `formControl` do Formly, convertendo entre parede do relógio e instante UTC quando `props.timezone` existe. Limites e validação vivem no espaço de exibição; `minDateField`/`maxDateField` assinam `valueChanges` do controle referenciado no form raiz.

**Tech Stack:** Angular 22.3.3, TypeScript 6.0.3, `@ngx-formly/core`/`@ngx-formly/kendo` 11.4.1, Kendo UI for Angular 27.0.0 (`@progress/kendo-angular-dateinputs`), RxJS 7.8.2, Jest 30 + jest-preset-angular 17 (zoneless).

**Spec:** `docs/superpowers/specs/2026-12-14-datepicker-design.md` — leia a spec junto com este plano; ela define os contratos e as decisões de produto.

## Global Constraints

- Node **24.15.0+**; o Angular 22 CLI recusa versões anteriores.
- Angular `22.3.3`, TypeScript `6.0.3`, Formly `11.4.1`, Kendo `27.0.0`.
- Declarar `"@progress/kendo-angular-dateinputs": "27.0.0"` em `dependencies` do `package.json` raiz e `"^27.0.0"` em `peerDependencies` de `src/ui/kendo/package.json`.
- Nenhuma outra dependência de runtime. Timezone usa apenas `Intl.DateTimeFormat`/`formatToParts`.
- Componentes `standalone: false`, declarados em `NgModule`, com seletor `formly-` kebab-case.
- Prettier: aspas simples, 2 espaços, 120 colunas, vírgula final em tudo.
- Commits: `type(kendo): subject` — o `commitlint` só aceita o escopo `kendo`.
- Testes não renderizam componentes Kendo; instanciam a classe com `field`/`formControl` falsos. A exceção é o teste de registro via `TestBed`.
- `strictTemplates` está ligado; `strictNullChecks` está desligado.
- Ao final de cada task, os comandos de verificação indicados passam antes do commit.

## Review Focus

1. **DST no fuso do campo**: `wallClockToUtc` precisa convergir sem loop infinito e sem instante errado em gap/overlap — coberto em Task 1.
2. **DST no fuso do navegador**: a parede do relógio é representada por um `Date` local; se o navegador tiver gap no mesmo horário, a exibição desloca. É limitação documentada; os testes usam datas não ambíguas e a Task 1 cobre o caso do fuso do campo.
3. **`disabledDates` errado**: o Kendo 27 trata `number[]` como dias da semana (`0..6`) e lança em dev para `{year,month,day}`; o tipo precisa ser `DisabledWeekday[]`, coberto em Tasks 2/5 e no build das Tasks 3/6.
4. **Campo referenciado nulo/inválido**: o limite e o erro de intervalo precisam sumir, não ficar obsoletos — coberto em Tasks 2/5.
5. **Timezone inválido e model inválido**: devem falhar com erro claro ou renderizar `null`, nunca quebrar o form — coberto em Tasks 1/2/5.

---

### Task 1: Utilitários puros de data/timezone (`datepicker`)

**Files:**
- Create: `src/ui/kendo/datepicker/src/date-input.util.ts`
- Test: `src/ui/kendo/datepicker/src/date-input.util.spec.ts`

**Interfaces:**
- Consumes: nada.
- Produces:
  ```ts
  export interface DateInputParts {
    year: number; month: number; day: number;
    hour: number; minute: number; second: number; millisecond: number;
  }
  export function assertValidTimeZone(timeZone: string): void;
  export function getZoneOffsetMinutes(timeZone: string, date: Date): number;
  export function getZonedParts(instant: Date, timeZone: string): DateInputParts;
  export function wallClockToUtc(parts: DateInputParts, timeZone: string): Date;
  export function toViewDate(instant: Date, timeZone: string): Date;
  export function coerceToDate(value: unknown): Date | null;
  export function normalizeDateOnly(date: Date): Date;
  export function toDisplayDate(value: unknown, timeZone: string | undefined, dateOnly: boolean): Date | null;
  ```
  `month` é 1–12.

- [ ] **Step 1: Write the failing test**

```ts
import {
  assertValidTimeZone, coerceToDate, getZoneOffsetMinutes,
  normalizeDateOnly, toDisplayDate, toViewDate, wallClockToUtc,
} from './date-input.util';

const parts = (year: number, month: number, day: number, hour = 0, minute = 0) => ({
  year, month, day, hour, minute, second: 0, millisecond: 0,
});

describe('date-input.util', () => {
  it('returns 0 offset for UTC', () => {
    expect(getZoneOffsetMinutes('UTC', new Date('2026-07-01T12:00:00Z'))).toBe(0);
  });

  it('returns -180 for America/Sao_Paulo', () => {
    expect(getZoneOffsetMinutes('America/Sao_Paulo', new Date('2026-07-01T12:00:00Z'))).toBe(-180);
  });

  it('converts a São Paulo wall clock to UTC', () => {
    expect(wallClockToUtc(parts(2026, 12, 14, 14, 30), 'America/Sao_Paulo').toISOString())
      .toBe('2026-12-14T17:30:00.000Z');
  });

  it('converts a Tokyo wall clock to UTC', () => {
    expect(wallClockToUtc(parts(2026, 12, 14, 14, 30), 'Asia/Tokyo').toISOString())
      .toBe('2026-12-14T05:30:00.000Z');
  });

  it('converts date-only midnight in São Paulo to UTC', () => {
    expect(wallClockToUtc(parts(2026, 12, 14), 'America/Sao_Paulo').toISOString())
      .toBe('2026-12-14T03:00:00.000Z');
  });

  it('renders a UTC instant as the zone wall clock', () => {
    const view = toViewDate(new Date('2026-12-14T17:30:00.000Z'), 'America/Sao_Paulo');
    expect([view.getFullYear(), view.getMonth() + 1, view.getDate(), view.getHours(), view.getMinutes()])
      .toEqual([2026, 12, 14, 14, 30]);
  });

  it('handles the DST spring-forward gap', () => {
    const view = toViewDate(wallClockToUtc(parts(2026, 3, 8, 2, 30), 'America/New_York'), 'America/New_York');
    expect([view.getHours(), view.getMinutes()]).toEqual([3, 30]);
  });

  it('picks one of the two DST overlap instants', () => {
    const iso = wallClockToUtc(parts(2026, 11, 1, 1, 30), 'America/New_York').toISOString();
    expect(['2026-11-01T05:30:00.000Z', '2026-11-01T06:30:00.000Z']).toContain(iso);
  });

  it('parses date-only strings as local midnight', () => {
    const value = coerceToDate('2026-12-14');
    expect([value.getFullYear(), value.getMonth() + 1, value.getDate(), value.getHours()])
      .toEqual([2026, 12, 14, 0]);
  });

  it('returns null for invalid input', () => {
    expect(coerceToDate('not-a-date')).toBeNull();
    expect(coerceToDate('')).toBeNull();
    expect(coerceToDate(undefined)).toBeNull();
  });

  it('normalizes to local midnight', () => {
    expect(normalizeDateOnly(new Date(2026, 11, 14, 15, 30)).getHours()).toBe(0);
  });

  it('converts to display date with timezone and date-only', () => {
    const view = toDisplayDate('2026-12-14T17:30:00.000Z', 'America/Sao_Paulo', true);
    expect([view.getFullYear(), view.getMonth() + 1, view.getDate(), view.getHours()])
      .toEqual([2026, 12, 14, 0]);
  });

  it('rejects an invalid IANA zone', () => {
    expect(() => assertValidTimeZone('Mars/Olympus')).toThrow(/Invalid timezone/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/ui/kendo/datepicker/src/date-input.util.spec.ts`
Expected: FAIL — `Cannot find module './date-input.util'`.

- [ ] **Step 3: Implement `date-input.util.ts`**

Algoritmo (a spec §8.1 fixa os passos):

- `getZonedParts`: `Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year, month, day, hour, minute, second, fractionalSecondDigits: 3 })`; montar `DateInputParts` a partir de `formatToParts`; normalizar `hour === '24'` para `0`; `fractionalSecond` ausente → `0`.
- `getZoneOffsetMinutes`: `(Date.UTC(partes) - date.getTime()) / 60000`.
- `wallClockToUtc`: alvo `Date.UTC(partes)`; iterar no máximo 3 vezes ajustando pelo offset do palpite; retornar `new Date(chute)`.
- `toViewDate`: `getZonedParts(instant, tz)` → `new Date(ano, mês−1, dia, hora, minuto, segundo, ms)`.
- `assertValidTimeZone`: `new Intl.DateTimeFormat('en-US', { timeZone })` em `try/catch`; no catch, `throw new Error('[ngx-formly-kendo-extras] Invalid timezone "<tz>". Use an IANA name, e.g. "America/Sao_Paulo".')`.
- `coerceToDate`: `Date` → cópia; `number` → `new Date(n)`; `'yyyy-MM-dd'` (regex `^(\d{4})-(\d{2})-(\d{2})$`) → `new Date(ano, mês−1, dia)`; demais strings → `new Date(value)`; inválido/`null`/`''` → `null`.
- `normalizeDateOnly`: `new Date(y, m, d)` a partir dos getters locais.
- `toDisplayDate`: `coerceToDate`; se `timeZone`, `toViewDate`; senão cópia; se `dateOnly`, `normalizeDateOnly`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/ui/kendo/datepicker/src/date-input.util.spec.ts`
Expected: PASS (13 testes).

- [ ] **Step 5: Commit**

```bash
git add src/ui/kendo/datepicker/src/date-input.util.ts src/ui/kendo/datepicker/src/date-input.util.spec.ts
git commit -m "feat(kendo): add date input timezone utilities"
```

---

### Task 2: Componente `datepicker`

**Files:**
- Create: `src/ui/kendo/datepicker/src/datepicker.props.ts`
- Create: `src/ui/kendo/datepicker/src/datepicker.type.ts`
- Test: `src/ui/kendo/datepicker/src/datepicker.type.spec.ts`

**Interfaces:**
- Consumes: tudo de `./date-input.util` (Task 1).
- Produces:
  ```ts
  export interface FormlyDatePickerProps extends FormlyFieldProps {
    format?: string; minDate?: Date | null; maxDate?: Date | null;
    minDateField?: string; maxDateField?: string; timezone?: string;
    clearButton?: boolean;
    disabledDates?: ((date: Date) => boolean) | Date[] | DisabledWeekday[];
    size?: 'small' | 'medium' | 'large';
    rounded?: 'small' | 'medium' | 'large' | 'full' | 'none';
    fillMode?: 'solid' | 'flat' | 'outline';
  }
  export type DisabledWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
  export interface FormlyDatePickerFieldConfig extends FormlyFieldConfig<FormlyDatePickerProps> {
    type: 'datepicker' | Type<FormlyFieldDatePicker>;
  }
  export class FormlyFieldDatePicker extends FieldType<FieldTypeConfig<FormlyDatePickerProps>>
    implements OnInit, DoCheck, OnDestroy {
    viewControl: FormControl<Date | null>;
    minView: Date | null;
    maxView: Date | null;
    ngOnInit(): void;
    ngDoCheck(): void;
    ngOnDestroy(): void;
    onBlur(): void;
  }
  ```

- [ ] **Step 1: Write the failing test**

```ts
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { FormlyFieldDatePicker } from './datepicker.type';
import { FormlyDatePickerProps } from './datepicker.props';

function setup(props: Partial<FormlyDatePickerProps> = {}, model: any = null, root?: FormGroup) {
  const component = new FormlyFieldDatePicker();
  const form = root ?? new FormGroup({});
  const formControl = new FormControl(model);
  if (!root) form.addControl('value', formControl);
  component.field = {
    key: 'value', formControl, props: { format: 'dd/MM/yyyy', ...props },
    form, options: {},
  } as any;
  return { component, formControl, form };
}

describe('FormlyFieldDatePicker', () => {
  it('defaults to the dd/MM/yyyy format', () => {
    expect(new FormlyFieldDatePicker().defaultOptions.props.format).toBe('dd/MM/yyyy');
  });

  it('writes a local Date unchanged without timezone', () => {
    const { component, formControl } = setup();
    component.ngOnInit();
    const picked = new Date(2026, 11, 14);
    component.viewControl.setValue(picked);
    expect(formControl.value).toEqual(picked);
  });

  it('shows an ISO UTC model as the zone wall clock', () => {
    const { component } = setup({ timezone: 'America/Sao_Paulo' }, '2026-12-14T17:30:00.000Z');
    component.ngOnInit();
    const view = component.viewControl.value;
    expect([view.getFullYear(), view.getMonth() + 1, view.getDate(), view.getHours()])
      .toEqual([2026, 12, 14, 0]);
  });

  it('writes ISO UTC for a picked date with timezone', () => {
    const { component, formControl } = setup({ timezone: 'America/Sao_Paulo' });
    component.ngOnInit();
    component.viewControl.setValue(new Date(2026, 11, 14));
    expect(formControl.value).toBe('2026-12-14T03:00:00.000Z');
  });

  it('does not rewrite the initial model', () => {
    const initial = new Date('2026-12-14T17:30:00.000Z');
    const { component, formControl } = setup({ timezone: 'America/Sao_Paulo' }, initial);
    component.ngOnInit();
    expect(formControl.value).toBe(initial);
  });

  it('updates the bound when the referenced field changes and flags out-of-range values', () => {
    const form = new FormGroup({ start: new FormControl(new Date(2026, 11, 10)) });
    const { component, formControl } = setup({ minDateField: 'start' }, new Date(2026, 11, 9), form);
    component.ngOnInit();
    expect(formControl.hasError('minDate')).toBe(true);

    form.get('start').setValue(new Date(2026, 11, 8));
    expect(component.minView).toEqual(new Date(2026, 11, 8));
    expect(formControl.hasError('minDate')).toBe(false);
  });

  it('resolves dotted paths from the root form of a nested field', () => {
    const rootForm = new FormGroup({ order: new FormGroup({ createdAt: new FormControl(new Date(2026, 11, 1)) }) });
    const rootField: any = { form: rootForm };
    const groupField: any = { parent: rootField, formControl: rootForm.get('order') };
    const component = new FormlyFieldDatePicker();
    component.field = {
      key: 'delivery', parent: groupField, formControl: new FormControl(new Date(2026, 11, 2)),
      props: { format: 'dd/MM/yyyy', minDateField: 'order.createdAt' }, options: {},
    } as any;
    component.ngOnInit();
    expect(component.minView).toEqual(new Date(2026, 11, 1));
  });

  it('accepts a FormArray index in the referenced path', () => {
    const form = new FormGroup({ items: new FormArray([new FormGroup({ start: new FormControl(new Date(2026, 11, 5)) })]) });
    const { component } = setup({ minDateField: 'items.0.start' }, null, form);
    component.ngOnInit();
    expect(component.minView).toEqual(new Date(2026, 11, 5));
  });

  it('clears the bound and the error when the referenced value becomes null', () => {
    const form = new FormGroup({ start: new FormControl(new Date(2026, 11, 10)) });
    const { component, formControl } = setup({ minDateField: 'start' }, new Date(2026, 11, 9), form);
    component.ngOnInit();
    expect(formControl.hasError('minDate')).toBe(true);
    form.get('start').setValue(null);
    expect(component.minView).toBeNull();
    expect(formControl.hasError('minDate')).toBe(false);
  });

  it('mirrors required onto the view control', () => {
    const { component } = setup({ required: true });
    component.ngOnInit();
    expect(component.viewControl.hasError('required')).toBe(true);
  });

  it('mirrors the disabled state', () => {
    const { component, formControl } = setup();
    component.ngOnInit();
    formControl.disable();
    expect(component.viewControl.disabled).toBe(true);
    formControl.enable();
    expect(component.viewControl.disabled).toBe(false);
  });

  it('stops reacting and removes validators on destroy', () => {
    const form = new FormGroup({ start: new FormControl(new Date(2026, 11, 10)) });
    const { component, formControl } = setup({ minDateField: 'start' }, new Date(2026, 11, 9), form);
    component.ngOnInit();
    component.ngOnDestroy();
    form.get('start').setValue(new Date(2026, 11, 20));
    expect(component.minView).toEqual(new Date(2026, 11, 10));
    formControl.setValue(new Date(2026, 11, 1));
    expect(formControl.hasError('minDate')).toBe(false);
  });

  it('does not override a consumer minDate validator', () => {
    const { component, formControl } = setup({ minDate: new Date(2026, 11, 10) });
    (component.field as any).validators = { minDate: () => null };
    component.ngOnInit();
    formControl.setValue(new Date(2026, 11, 1));
    expect(formControl.hasError('minDate')).toBe(false);
  });

  it('throws for an invalid timezone', () => {
    const { component } = setup({ timezone: 'Mars/Olympus' });
    expect(() => component.ngOnInit()).toThrow(/Invalid timezone/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/ui/kendo/datepicker/src/datepicker.type.spec.ts`
Expected: FAIL — `Cannot find module './datepicker.type'`.

- [ ] **Step 3: Implement props and component**

`datepicker.props.ts`: interfaces exatamente como no bloco **Produces**, importando `FormlyFieldProps` de `@ngx-formly/kendo/form-field`.

`datepicker.type.ts`:

- `defaultOptions` com `props.format = 'dd/MM/yyyy'`, `clearButton: false` e `validation.messages.minDate/maxDate` usando `toLocaleDateString()` (spec §6.3).
- Template inline:
  ```html
  <kendo-datepicker
    [formControl]="viewControl"
    [formlyAttributes]="field"
    [focusableId]="id"
    [id]="id + '-container'"
    [format]="props.format"
    [min]="minView"
    [max]="maxView"
    [clearButton]="props.clearButton"
    [placeholder]="props.placeholder"
    [size]="props.size"
    [rounded]="props.rounded"
    [fillMode]="props.fillMode"
    [readonly]="!!props.readonly"
    [disabledDates]="props.disabledDates"
    (blur)="onBlur()"
  />
  ```
  Sem `(valueChange)`.
- `ngOnInit` na ordem da spec §11.2: validar timezone; inicializar `viewControl` com `toView(formControl.value)` e `emitEvent: false`; assinar `viewControl.valueChanges` (único caminho view → model) e `formControl.valueChanges`; resolver/assinar `minDateField`/`maxDateField`; adicionar validadores; espelhar `required`; assinar `statusChanges` para `disabled`; calcular limites; gravar `lastRequired/lastMinDate/lastMaxDate`.
- `toView(value)` = `toDisplayDate(value, props.timezone, true)`.
- `toModel(view)` = `null` ou cópia do `Date` sem timezone; com timezone, `wallClockToUtc({ ...componentes locais, hora/minuto/segundo/ms = 0 }, tz).toISOString()`.
- Resolver do form raiz: subir por `field.parent` até o topo e usar `root.form ?? root.formControl`; `get(path)`.
- Validadores: `minRangeValidator`/`maxRangeValidator` no `formControl` (pulando o que já existir em `field.validators`); `viewRangeValidator` + `Validators.required` no `viewControl`. Payloads `{ minDate: { min } }` / `{ maxDate: { max } }`.
- `recomputeBounds`: `minView = maior(staticMin, referencedMin)`, `maxView = menor(staticMax, referencedMax)`; estáticos passam por `normalizeDateOnly`; `updateValueAndValidity` nos dois controles; `console.warn` em `isDevMode()` se `minView > maxView`.
- `ngDoCheck`: recalcular limites quando `props.minDate`/`props.maxDate` mudarem; refazer validadores do `viewControl` quando `props.required` mudar.
- `ngOnDestroy`: desinscrever; remover os validadores adicionados; `updateValueAndValidity({ emitEvent: false })`.
- `onBlur()`: `formControl.markAsTouched()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/ui/kendo/datepicker/src/datepicker.type.spec.ts`
Expected: PASS (14 testes).

- [ ] **Step 5: Commit**

```bash
git add src/ui/kendo/datepicker/src/datepicker.props.ts src/ui/kendo/datepicker/src/datepicker.type.ts src/ui/kendo/datepicker/src/datepicker.type.spec.ts
git commit -m "feat(kendo): add datepicker formly type"
```

---

### Task 3: Entry point e registro do `datepicker`

**Files:**
- Create: `src/ui/kendo/datepicker/src/datepicker.module.ts`
- Create: `src/ui/kendo/datepicker/src/public_api.ts`
- Create: `src/ui/kendo/datepicker/index.ts`
- Create: `src/ui/kendo/datepicker/ng-package.json`
- Create: `src/ui/kendo/datepicker/src/datepicker.module.spec.ts`
- Modify: `src/ui/kendo/tsconfig.lib.json` (paths)
- Modify: `src/ui/kendo/src/lib/ui-kendo.module.ts`
- Modify: `package.json` (dependência)
- Modify: `src/ui/kendo/package.json` (peer dependency)

**Interfaces:**
- Consumes: `FormlyFieldDatePicker`, `FormlyDatePickerProps`, `FormlyDatePickerFieldConfig`.
- Produces: `FormlyDatePickerModule`; entrada `@luizfbicalho/ngx-formly-kendo-extras/datepicker`.

- [ ] **Step 1: Write the failing test**

```ts
import { TestBed } from '@angular/core/testing';
import { FormlyConfig, FormlyModule } from '@ngx-formly/core';
import { FormlyDatePickerModule } from './datepicker.module';
import { FormlyFieldDatePicker } from './datepicker.type';

describe('FormlyDatePickerModule', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ imports: [FormlyModule.forRoot(), FormlyDatePickerModule] }),
  );

  it('registers datepicker with the form-field wrapper', () => {
    const type = TestBed.inject(FormlyConfig).getType('datepicker');
    expect(type.component).toBe(FormlyFieldDatePicker);
    expect(type.wrappers).toEqual(['form-field']);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/ui/kendo/datepicker/src/datepicker.module.spec.ts`
Expected: FAIL — `Cannot find module './datepicker.module'`.

- [ ] **Step 3: Implement module, entry point and wiring**

- `datepicker.module.ts` exatamente como a spec §5.2, importando `DatePickerModule` de `@progress/kendo-angular-dateinputs`, `ReactiveFormsModule`, `CommonModule`, `FormlyFormFieldModule` e `FormlyModule.forChild({ types: [{ name: 'datepicker', component: FormlyFieldDatePicker, wrappers: ['form-field'] }] })`.
- `public_api.ts`: exportar módulo, componente e as interfaces de props/config.
- `index.ts`: `export * from './src/public_api';`
- `ng-package.json`: `{ "lib": { "entryFile": "src/public_api.ts" } }`
- `tsconfig.lib.json`: adicionar o path `"@luizfbicalho/ngx-formly-kendo-extras/datepicker": ["./datepicker/src/public_api.ts"]`.
- `ui-kendo.module.ts`: importar `FormlyDatePickerModule` de `@luizfbicalho/ngx-formly-kendo-extras/datepicker` e adicionar ao `imports`.
- `package.json` raiz: adicionar `"@progress/kendo-angular-dateinputs": "27.0.0"` em `dependencies`.
- `src/ui/kendo/package.json`: adicionar `"@progress/kendo-angular-dateinputs": "^27.0.0"` em `peerDependencies`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/ui/kendo/datepicker/src/datepicker.module.spec.ts`
Expected: PASS.

- [ ] **Step 5: Verify the entry point builds**

Run: `npm run build`
Expected: build conclui e gera `dist/@luizfbicalho/ngx-formly-kendo-extras/datepicker/package.json`.

- [ ] **Step 6: Commit**

```bash
git add src/ui/kendo/datepicker src/ui/kendo/tsconfig.lib.json src/ui/kendo/src/lib/ui-kendo.module.ts package.json src/ui/kendo/package.json
git commit -m "feat(kendo): add datepicker entry point"
```

---

### Task 4: Utilitários do `datetimepicker` (cópia sincronizada)

**Files:**
- Create: `src/ui/kendo/datetimepicker/src/date-input.util.ts` (cópia de `datepicker/src/date-input.util.ts`)
- Create: `src/ui/kendo/datetimepicker/src/date-input.util.spec.ts` (cópia do spec da Task 1)

**Interfaces:**
- Consumes: nada.
- Produces: as mesmas funções exportadas da Task 1, no diretório do `datetimepicker`.

- [ ] **Step 1: Copiar os dois arquivos**

```bash
cp src/ui/kendo/datepicker/src/date-input.util.ts src/ui/kendo/datetimepicker/src/date-input.util.ts
cp src/ui/kendo/datepicker/src/date-input.util.spec.ts src/ui/kendo/datetimepicker/src/date-input.util.spec.ts
```

- [ ] **Step 2: Run the copied tests**

Run: `npx jest src/ui/kendo/datetimepicker/src/date-input.util.spec.ts`
Expected: PASS (13 testes).

- [ ] **Step 3: Commit**

```bash
git add src/ui/kendo/datetimepicker/src/date-input.util.ts src/ui/kendo/datetimepicker/src/date-input.util.spec.ts
git commit -m "feat(kendo): add datetimepicker date utilities"
```

---

### Task 5: Componente `datetimepicker`

**Files:**
- Create: `src/ui/kendo/datetimepicker/src/datetimepicker.props.ts`
- Create: `src/ui/kendo/datetimepicker/src/datetimepicker.type.ts`
- Test: `src/ui/kendo/datetimepicker/src/datetimepicker.type.spec.ts`

**Interfaces:**
- Consumes: `./date-input.util` (Task 4).
- Produces:
  ```ts
  export interface FormlyDateTimePickerProps extends FormlyFieldProps {
    format?: string; minDate?: Date | null; maxDate?: Date | null;
    minDateField?: string; maxDateField?: string; timezone?: string;
    clearButton?: boolean;
    disabledDates?: ((date: Date) => boolean) | Date[] | DisabledWeekday[];
    size?: 'small' | 'medium' | 'large';
    rounded?: 'small' | 'medium' | 'large' | 'full' | 'none';
    fillMode?: 'solid' | 'flat' | 'outline';
    steps?: { hour?: number; minute?: number; second?: number };
  }
  export class FormlyFieldDateTimePicker extends FieldType<FieldTypeConfig<FormlyDateTimePickerProps>>
    implements OnInit, DoCheck, OnDestroy { /* mesma superfície do datepicker */ }
  ```

- [ ] **Step 1: Write the failing test**

Mesmo helper e estrutura da Task 2, com estes casos específicos:

```ts
it('defaults to the dd/MM/yyyy HH:mm format', () => {
  expect(new FormlyFieldDateTimePicker().defaultOptions.props.format).toBe('dd/MM/yyyy HH:mm');
});

it('writes the full instant with timezone', () => {
  const { component, formControl } = setup({ timezone: 'America/Sao_Paulo' });
  component.ngOnInit();
  component.viewControl.setValue(new Date(2026, 11, 14, 14, 30));
  expect(formControl.value).toBe('2026-12-14T17:30:00.000Z');
});

it('shows the zone wall clock including hours', () => {
  const { component } = setup({ timezone: 'America/Sao_Paulo' }, '2026-12-14T17:30:00.000Z');
  component.ngOnInit();
  const view = component.viewControl.value;
  expect([view.getFullYear(), view.getMonth() + 1, view.getDate(), view.getHours(), view.getMinutes()])
    .toEqual([2026, 12, 14, 14, 30]);
});

it('compares bounds by instant for datetime', () => {
  const form = new FormGroup({ start: new FormControl('2026-12-14T12:00:00.000Z') });
  const { component, formControl } = setup({ minDateField: 'start', timezone: 'America/Sao_Paulo' },
    '2026-12-14T11:00:00.000Z', form);
  component.ngOnInit();
  expect(formControl.hasError('minDate')).toBe(true);
});
```

Incluir também: sem timezone grava `Date`; não reescreve o model inicial; referenciado `null` limpa o limite/erro; `required` espelhado; `disabled` espelhado; `ngOnDestroy` limpa; timezone inválido lança; caminho aninhado resolve a partir do raiz.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/ui/kendo/datetimepicker/src/datetimepicker.type.spec.ts`
Expected: FAIL — `Cannot find module './datetimepicker.type'`.

- [ ] **Step 3: Implement props and component**

Cópia da Task 2 com as diferenças:

- `defaultOptions.props.format = 'dd/MM/yyyy HH:mm'`; mensagens mencionam data e hora (`toLocaleString()`).
- Template `<kendo-datetimepicker>` com `[steps]="props.steps"` além dos demais bindings.
- `toView(value)` = `toDisplayDate(value, props.timezone, false)`.
- `toModel(view)` usa `getHours()`, `getMinutes()`, `getSeconds()`, `getMilliseconds()` no `wallClockToUtc`.
- Comparação de limites por instante/milissegundo, sem `normalizeDateOnly`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/ui/kendo/datetimepicker/src/datetimepicker.type.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/kendo/datetimepicker/src/datetimepicker.props.ts src/ui/kendo/datetimepicker/src/datetimepicker.type.ts src/ui/kendo/datetimepicker/src/datetimepicker.type.spec.ts
git commit -m "feat(kendo): add datetimepicker formly type"
```

---

### Task 6: Entry point e registro do `datetimepicker`

**Files:**
- Create: `src/ui/kendo/datetimepicker/src/datetimepicker.module.ts`
- Create: `src/ui/kendo/datetimepicker/src/public_api.ts`
- Create: `src/ui/kendo/datetimepicker/index.ts`
- Create: `src/ui/kendo/datetimepicker/ng-package.json`
- Create: `src/ui/kendo/datetimepicker/src/datetimepicker.module.spec.ts`
- Modify: `src/ui/kendo/tsconfig.lib.json`
- Modify: `src/ui/kendo/src/lib/ui-kendo.module.ts`

**Interfaces:**
- Consumes: `FormlyFieldDateTimePicker`, props e config da Task 5.
- Produces: `FormlyDateTimePickerModule`; entrada `@luizfbicalho/ngx-formly-kendo-extras/datetimepicker`.

- [ ] **Step 1: Write the failing test**

```ts
import { TestBed } from '@angular/core/testing';
import { FormlyConfig, FormlyModule } from '@ngx-formly/core';
import { FormlyDateTimePickerModule } from './datetimepicker.module';
import { FormlyFieldDateTimePicker } from './datetimepicker.type';

describe('FormlyDateTimePickerModule', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ imports: [FormlyModule.forRoot(), FormlyDateTimePickerModule] }),
  );

  it('registers datetimepicker with the form-field wrapper', () => {
    const type = TestBed.inject(FormlyConfig).getType('datetimepicker');
    expect(type.component).toBe(FormlyFieldDateTimePicker);
    expect(type.wrappers).toEqual(['form-field']);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/ui/kendo/datetimepicker/src/datetimepicker.module.spec.ts`
Expected: FAIL — `Cannot find module './datetimepicker.module'`.

- [ ] **Step 3: Implement module, entry point and wiring**

- `datetimepicker.module.ts` como a spec §5.2, com `DateTimePickerModule` de `@progress/kendo-angular-dateinputs` e tipo `datetimepicker`.
- `public_api.ts`, `index.ts`, `ng-package.json` iguais aos do `datepicker`, com os nomes próprios.
- `tsconfig.lib.json`: adicionar `"@luizfbicalho/ngx-formly-kendo-extras/datetimepicker": ["./datetimepicker/src/public_api.ts"]`.
- `ui-kendo.module.ts`: importar `FormlyDateTimePickerModule` e adicionar ao `imports`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/ui/kendo/datetimepicker/src/datetimepicker.module.spec.ts`
Expected: PASS.

- [ ] **Step 5: Verify both entry points build**

Run: `npm run build`
Expected: build conclui e gera `dist/@luizfbicalho/ngx-formly-kendo-extras/datepicker` e `.../datetimepicker`.

- [ ] **Step 6: Commit**

```bash
git add src/ui/kendo/datetimepicker src/ui/kendo/tsconfig.lib.json src/ui/kendo/src/lib/ui-kendo.module.ts
git commit -m "feat(kendo): add datetimepicker entry point"
```

---

### Task 7: Documentação e verificação final

**Files:**
- Modify: `README.md`
- Modify: `docs/superpowers/specs/2026-12-14-datepicker-design.md` (somente se a implementação revelar divergência; caso contrário, não tocar)

**Interfaces:**
- Consumes: API pública das Tasks 1–6.
- Produces: documentação publicada junto ao pacote.

- [ ] **Step 1: Atualizar o README**

- Adicionar `datepicker` e `datetimepicker` em "Included types".
- Adicionar uma seção com os exemplos da spec §6.4 (data vinculada a outro campo, timezone, mensagem em português).
- Tabela de props de cada tipo: `format`, `required`, `minDate`, `maxDate`, `minDateField`, `maxDateField`, `timezone`, `clearButton`, `disabledDates`, `size`, `rounded`, `fillMode`, `steps` (só datetimepicker).
- Nota sobre `@progress/kendo-angular-dateinputs` como peer dependency.
- Nota sobre o contrato de valor: sem `timezone` → `Date` local; com `timezone` → ISO UTC; o valor inicial não é reescrito.

- [ ] **Step 2: Run lint and format**

```bash
npm run lint
npm run format
```
Expected: sem erros.

- [ ] **Step 3: Run the full test suite**

Run: `npm test`
Expected: PASS, incluindo os specs novos.

- [ ] **Step 4: Run the production build**

Run: `npm run build`
Expected: PASS; os dois entry points presentes em `dist/@luizfbicalho/ngx-formly-kendo-extras/`.

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs(kendo): document datepicker and datetimepicker"
```

---

## Self-Review Notes

- **Spec coverage:** §5 (estrutura/módulos/dependências) → Tasks 3/6; §6 (props/defaults/exemplos) → Tasks 2/5/7; §7 (contrato de valor) → Tasks 1/2/5; §8 (timezone/DST) → Task 1; §9 (min/max referenciados) → Tasks 2/5; §10 (validação) → Tasks 2/5; §11 (template/sincronização) → Tasks 2/5; §12 (formato) → Tasks 2/5; §13 (testes) → todas; §14 (docs/publicação) → Task 7; §15 (riscos) → testes das Tasks 1/2/5 e README; §16 (aceite) → Tasks 3/6/7 e suíte completa.
- **Decisões deixadas ao implementador:** nomes internos de métodos privados; texto exato das mensagens em inglês; helper de teste; formatação de datas nas mensagens default (`toLocaleDateString`/`toLocaleString`).
- **Risco conhecido:** o teste de registro via `TestBed` compila `DatePickerModule`/`DateTimePickerModule`; se o jsdom reclamar de provider do Kendo, adicione o provider mínimo ao `configureTestingModule` (não altere a lib).
