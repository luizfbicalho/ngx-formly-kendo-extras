# Especificação — campos Formly `datepicker` e `datetimepicker` (Kendo)

- **Data:** 2026-12-14
- **Status:** proposta para aprovação
- **Pacote:** `@luizfbicalho/ngx-formly-kendo-extras`
- **Bibliotecas:** Angular 22, `@ngx-formly/core` / `@ngx-formly/kendo` 11.4.1, Kendo UI for Angular 27

## 1. Contexto e objetivo

O pacote já oferece tipos Formly para grid, treegrid, combobox, multiselect e htmleditor, mas **não** oferece campo de data. O `@ngx-formly/kendo` 11.4.1 também não registra `datepicker`.

Esta especificação define dois novos tipos Formly que embrulham os componentes do Kendo:

- `datepicker` → `kendo-datepicker` (`DatePickerComponent`)
- `datetimepicker` → `kendo-datetimepicker` (`DateTimePickerComponent`)

Ambos expostos em **entry points secundários separados**:

- `@luizfbicalho/ngx-formly-kendo-extras/datepicker`
- `@luizfbicalho/ngx-formly-kendo-extras/datetimepicker`

O objetivo é permitir, apenas por configuração Formly:

1. escolher data ou data/hora;
2. limitar a data mínima e a máxima, inclusive **apontando para o valor de outro campo do mesmo formulário**;
3. marcar o campo como obrigatório;
4. configurar o formato de exibição;
5. escolher entre **sem timezone** (model guarda `Date` local) e **com timezone** (model guarda ISO 8601 em UTC, exibição/edição no fuso IANA configurado).

## 2. Escopo

### 2.1 Objetivos

- Registrar os tipos `datepicker` e `datetimepicker` com o wrapper `form-field` do `@ngx-formly/kendo`.
- Suportar `props.required`, herdado do Formly, com o marcador visual do wrapper.
- Suportar `props.format` (formato de exibição Kendo/CLDR).
- Suportar `props.minDate` / `props.maxDate` estáticos.
- Suportar `props.minDateField` / `props.maxDateField` por **chave (ou caminho com pontos) de outro campo do form raiz**, de forma reativa.
- Suportar `props.timezone` com nome IANA. Sem a prop, o model usa `Date` local; com a prop, o model usa string ISO UTC.
- Encaminhar opções visuais do Kendo: `clearButton`, `placeholder`, `size`, `rounded`, `fillMode`, `readonly`, `disabledDates` e, no datetimepicker, `steps`.
- Validar intervalo (`minDate` / `maxDate`) no `formControl` do Formly, com mensagens padrão sobrescrevíveis.
- Cobrir a lógica com testes unitários (Jest 30, zoneless).
- Documentar uso e props no `README.md`.

### 2.2 Não objetivos

- Date range picker, time picker isolado, month picker ou year picker.
- Seletor de timezone na UI.
- Conversão automática do model para string em modo sem timezone.
- Múltiplos fusos por campo.
- Validação no servidor.
- Máscara de digitação própria (o Kendo já cuida do `DateInput` interno).
- Suporte a `templateOptions` (API legada do Formly).
- Signals forms; o pacote é baseado em Reactive Forms/NgModules.

### 2.3 Anti-objetivos

- **Não** inferir o tipo do valor de saída em runtime. O contrato é definido apenas por `props.timezone`.
- **Não** adicionar dependência de terceiros para datas (`luxon`, `date-fns-tz`, `moment`).
- **Não** depender do fuso do navegador quando `props.timezone` está definido.
- **Não** limpar silenciosamente o valor do campo quando o `min`/`max` mudar; o valor permanece e fica inválido com mensagem.
- **Não** alterar `props.min` / `props.max` numéricos herdados do Formly; os nomes novos são `minDate` / `maxDate`.

## 3. Restrições técnicas

- Angular 22, TypeScript 6 `strict`, `strictTemplates`, `strictNullChecks: false`.
- Componentes declarados em `NgModule` com `standalone: false`.
- Os pickers do Kendo 27 usam `Date | null` no `ControlValueAccessor`.
- **O Kendo 27 não tem suporte nativo a timezone**: nem `DatePickerComponent`/`DateTimePickerComponent` têm input de fuso, nem o `IntlService` desta versão expõe `timeZone`. A conversão é responsabilidade do wrapper.
- `@progress/kendo-angular-dateinputs` **não está declarado** hoje no `package.json` raiz nem nos `peerDependencies` da lib; aparece apenas transitivamente via `@progress/kendo-angular-grid`. Precisa ser declarado (ver §5.3).
- O `Formly 11` não tem mais `formatters` (model → controle). Só existe `parsers` (controle → model), aplicado dentro do pipeline de `valueChanges` do `formControl`.
- O `formlyAttributes` aplica `id`, `required`, `tabindex` etc. no **host** do componente Kendo; o input focável fica dentro do componente. O padrão do `@ngx-formly/kendo` (numerictextbox) é `[focusableId]="id"` + `[id]="id + '-container'"`.
- O evento DOM `blur` não borbulha; por isso o `formlyAttributes` no host não recebe o blur do input interno. O componente deve marcar `touched` pelo output `(blur)` do Kendo.
- Testes rodam em jsdom, sem layout real. A estratégia é testar a lógica do componente e os utilitários sem renderizar o Kendo (ver §13).
- O CVA do Kendo recebe `Date` e exibe os componentes **locais do navegador**. Representar a parede do relógio de outro fuso como `Date` local é inerente ao Kendo; em casos raros de DST do fuso do navegador, a parede pode deslocar (ver §15).

## 4. Decisões de projeto e alternativas

### 4.1 Exposição: dois entry points separados (decidido)

| Opção | Prós | Contras | Decisão |
| --- | --- | --- | --- |
| **Dois entry points** (`/datepicker`, `/datetimepicker`) | Isolamento; cada consumidor importa só o que usa; espelha os dois componentes do Kendo; segue grid/treegrid | Duplica módulo e utilitários | **Escolhida** |
| Um entry point com dois tipos | Menos duplicação | Um import traz os dois componentes Kendo | Descartada |
| Um tipo com `props.mode` | Menos nomes | Mistura formatos, defaults e validações; template condicional | Descartada |

### 4.2 Timezone: `Intl` nativo (decidido)

| Opção | Prós | Contras | Decisão |
| --- | --- | --- | --- |
| **`Intl.DateTimeFormat` + `formatToParts`** | Zero dependências; cobre IANA e DST; testável | ~40 linhas de algoritmo próprio | **Escolhida** |
| `luxon` / `date-fns-tz` | API pronta | Dependência nova no pacote e no consumidor; aumenta o bundle | Descartada |
| `IntlService` do Kendo | Já presente | Versão 27 não aceita `timeZone`; não converte | Inviável |

### 4.3 Sincronização de valor: controle de visualização interno (decidido)

O Kendo recebe `Date | null`, mas com timezone o `formControl` do Formly guarda string ISO UTC. É preciso converter nos dois sentidos **e** manter `disabled`, `touched` e estado visual.

| Opção | Prós | Contras | Decisão |
| --- | --- | --- | --- |
| **`FormControl<Date \| null>` interno (`viewControl`) ligado ao Kendo + sincronização com `formControl`** | Um template só; conversão explícita; funciona com `touched`/`disabled`; testável | Dois controles para manter em sincronia; validadores precisam ser espelhados | **Escolhida** |
| `field.parsers` apenas | Menos código | Formly 11 não tem `formatters`; o valor inicial ISO chegaria cru ao Kendo; parser teria de ser idempotente | Inviável |
| `[value]` + `(valueChange)` sem CVA | Controle total | Perde `disabled`/`touched`/`setDisabledState` do Kendo; reimplementa o CVA | Descartada |

### 4.4 Código compartilhado: duplicação deliberada (decidido)

O precedente do repositório é `form.array.util.ts` duplicado em `grid` e `treegrid`, com a instrução de manter as cópias em sincronia. Os dois entry points são independentes; importar de um para o outro os acoplaria e faria o consumidor de `datetimepicker` baixar o `datepicker`.

**Decisão:** cada entry point tem sua cópia de `date-input.util.ts` e de `date-input.props.ts`. A duplicação é pequena (~150 linhas) e os testes de cada cópia usam os mesmos casos.

### 4.5 `min`/`max` vinculados: assinaturas reativas (decidido)

| Opção | Prós | Contras | Decisão |
| --- | --- | --- | --- |
| **Assinar `valueChanges` do controle referenciado, com `startWith`** | Reage a digitação e a `setValue`/`patchValue` programáticos | Precisa desinscrever; não detecta campo criado depois do init | **Escolhida** |
| Ler o valor no template a cada CD | Simples | Não atualiza o `[min]`/`[max]` do Kendo de forma confiável; sem validação reativa | Descartada |
| Exigir `expressions` do consumidor | Nada no componente | Boilerplate em todo formulário; contraria o pedido | Descartada |

## 5. Arquitetura

### 5.1 Estrutura de arquivos

```
src/ui/kendo/datepicker/
  index.ts                          # export * from './src/public_api'
  ng-package.json                   # { "lib": { "entryFile": "src/public_api.ts" } }
  src/public_api.ts
  src/datepicker.module.ts
  src/datepicker.type.ts
  src/datepicker.props.ts
  src/date-input.util.ts
  src/datepicker.type.spec.ts
  src/date-input.util.spec.ts

src/ui/kendo/datetimepicker/
  index.ts
  ng-package.json
  src/public_api.ts
  src/datetimepicker.module.ts
  src/datetimepicker.type.ts
  src/datetimepicker.props.ts
  src/date-input.util.ts          # cópia sincronizada da de datepicker
  src/datetimepicker.type.spec.ts
  src/date-input.util.spec.ts
```

- `public_api.ts` exporta o módulo, o componente e as interfaces de props/config.
- `date-input.util.ts` é **puro** (sem Angular), para ser testado isoladamente.
- `datepicker.props.ts` / `datetimepicker.props.ts` contêm as interfaces de props e de config do campo.

### 5.2 Módulos e registro

```ts
// datepicker.module.ts
@NgModule({
  declarations: [FormlyFieldDatePicker],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DatePickerModule, // @progress/kendo-angular-dateinputs
    FormlyFormFieldModule, // @ngx-formly/kendo/form-field
    FormlyModule.forChild({
      types: [{ name: 'datepicker', component: FormlyFieldDatePicker, wrappers: ['form-field'] }],
    }),
  ],
})
export class FormlyDatePickerModule {}
```

```ts
// datetimepicker.module.ts
@NgModule({
  declarations: [FormlyFieldDateTimePicker],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DateTimePickerModule, // @progress/kendo-angular-dateinputs
    FormlyFormFieldModule,
    FormlyModule.forChild({
      types: [{ name: 'datetimepicker', component: FormlyFieldDateTimePicker, wrappers: ['form-field'] }],
    }),
  ],
})
export class FormlyDateTimePickerModule {}
```

`FormlyKendoExtrasModule` (`src/lib/ui-kendo.module.ts`) passa a importar os dois módulos. O `tsconfig.lib.json` ganha os dois `paths`:

```json
"@luizfbicalho/ngx-formly-kendo-extras/datepicker": ["./datepicker/src/public_api.ts"],
"@luizfbicalho/ngx-formly-kendo-extras/datetimepicker": ["./datetimepicker/src/public_api.ts"]
```

Não é necessário mexer no `angular.json` nem no `build/build.ts`: o ng-packagr descobre entry points por diretório com `ng-package.json`.

### 5.3 Dependências

- `package.json` raiz → `dependencies`: `"@progress/kendo-angular-dateinputs": "27.0.0"`.
- `src/ui/kendo/package.json` → `peerDependencies`: `"@progress/kendo-angular-dateinputs": "^27.0.0"`.
- Nenhuma outra dependência de runtime.

### 5.4 Tipos e classes

| Item | `datepicker` | `datetimepicker` |
| --- | --- | --- |
| Nome do tipo Formly | `datepicker` | `datetimepicker` |
| Módulo | `FormlyDatePickerModule` | `FormlyDateTimePickerModule` |
| Componente | `FormlyFieldDatePicker` | `FormlyFieldDateTimePicker` |
| Selector | `formly-field-kendo-datepicker` | `formly-field-kendo-datetimepicker` |
| Config interface | `FormlyDatePickerFieldConfig` | `FormlyDateTimePickerFieldConfig` |
| Props interface | `FormlyDatePickerProps` | `FormlyDateTimePickerProps` |

Os componentes estendem `FieldType<FieldTypeConfig<Props>>` de `@ngx-formly/kendo/form-field` (que estende o `FieldType` do core e expõe `props`, `formControl`, `field`, `id`).

## 6. API pública

### 6.1 Props do `datepicker`

```ts
export interface FormlyDatePickerProps extends FormlyFieldProps {
  /** Formato de exibição Kendo/CLDR. Default: 'dd/MM/yyyy'. */
  format?: string;
  /** Data mínima estática, no espaço de exibição (ver §9.4). */
  minDate?: Date | null;
  /** Data máxima estática, no espaço de exibição. */
  maxDate?: Date | null;
  /** Chave/caminho de outro campo do form raiz cujo valor define a data mínima. */
  minDateField?: string;
  /** Chave/caminho de outro campo do form raiz cujo valor define a data máxima. */
  maxDateField?: string;
  /** Fuso IANA, ex. 'America/Sao_Paulo'. Quando definido, o model é ISO UTC. */
  timezone?: string;
  /** Botão de limpar do Kendo. Default: false. */
  clearButton?: boolean;
  /**
   * Datas bloqueadas: predicado, lista de Date específicas ou lista de dias da semana
   * (0 = domingo … 6 = sábado, espelhando o enum `Day` do Kendo).
   */
  disabledDates?: ((date: Date) => boolean) | Date[] | DisabledWeekday[];
  /** Tamanho visual do Kendo. */
  size?: 'small' | 'medium' | 'large';
  /** Arredondamento visual do Kendo. */
  rounded?: 'small' | 'medium' | 'large' | 'full' | 'none';
  /** Modo de preenchimento visual do Kendo. */
  fillMode?: 'solid' | 'flat' | 'outline';
}

/** Dias da semana do Kendo (`Day`): 0 = domingo … 6 = sábado. */
export type DisabledWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
```

Herdados de `FormlyFieldProps` e usados sem redefinição: `label`, `placeholder`, `description`, `required`, `disabled`, `readonly`, `attributes`, `hideRequiredMarker`, `hideLabel`, `orientation`.

> **Atenção:** `FormlyFieldProps` já tem `min?: number` e `max?: number` (validação numérica). Os campos de data usam **`minDate` / `maxDate`** para não colidir.
>
> `disabledDates` é repassado sem conversão. `DisabledWeekday[]` é estruturalmente compatível com o `Day[]` do Kendo (`0..6`), sem precisar importar `@progress/kendo-date-math` nem declará-lo como peer dependency.

### 6.2 Props do `datetimepicker`

Mesmas props do `datepicker`, com os defaults e a prop adicional:

```ts
export interface FormlyDateTimePickerProps extends FormlyFieldProps {
  /** Formato de exibição data+hora. Default: 'dd/MM/yyyy HH:mm'. */
  format?: string;
  minDate?: Date | null;
  maxDate?: Date | null;
  minDateField?: string;
  maxDateField?: string;
  timezone?: string;
  clearButton?: boolean;
  disabledDates?: ((date: Date) => boolean) | Date[] | DisabledWeekday[];
  size?: 'small' | 'medium' | 'large';
  rounded?: 'small' | 'medium' | 'large' | 'full' | 'none';
  fillMode?: 'solid' | 'flat' | 'outline';
  /** Incremento dos seletores de hora/minuto/segundo. */
  steps?: { hour?: number; minute?: number; second?: number };
}
```

### 6.3 Defaults (`defaultOptions`)

`datepicker`:

```ts
override defaultOptions = {
  props: {
    format: 'dd/MM/yyyy',
    clearButton: false,
  },
  validation: {
    messages: {
      minDate: (error: { min: Date }) => `Date must be on or after ${error.min.toLocaleDateString()}`,
      maxDate: (error: { max: Date }) => `Date must be on or before ${error.max.toLocaleDateString()}`,
    },
  },
};
```

`datetimepicker`:

```ts
override defaultOptions = {
  props: {
    format: 'dd/MM/yyyy HH:mm',
    clearButton: false,
  },
  validation: {
    messages: {
      minDate: (error: { min: Date }) => `Date and time must be on or after ${error.min.toLocaleString()}`,
      maxDate: (error: { max: Date }) => `Date and time must be on or before ${error.max.toLocaleString()}`,
    },
  },
};
```

As mensagens padrão são em inglês, como os demais defaults da lib. O consumidor sobrescreve com `validation.messages` no campo (o merge do Formly preserva a chave do consumidor).

### 6.4 Exemplos de configuração

```ts
fields: FormlyFieldConfig[] = [
  {
    key: 'startDate',
    type: 'datepicker',
    props: {
      label: 'Data inicial',
      required: true,
      format: 'dd/MM/yyyy',
      maxDateField: 'endDate',
    },
  },
  {
    key: 'endDate',
    type: 'datetimepicker',
    props: {
      label: 'Data/hora final',
      format: 'dd/MM/yyyy HH:mm',
      minDateField: 'startDate',
      timezone: 'America/Sao_Paulo',
    },
  },
];
```

```ts
// Limites estáticos + campo referenciado no mesmo form raiz
{
  key: 'deliveryAt',
  type: 'datetimepicker',
  props: {
    label: 'Entrega',
    minDate: new Date(2026, 0, 1),
    maxDate: new Date(2026, 11, 31, 23, 59),
    minDateField: 'order.createdAt',
  },
}
```

```ts
// Mensagem de intervalo em português
{
  key: 'dueDate',
  type: 'datepicker',
  props: { label: 'Vencimento', minDateField: 'issueDate' },
  validation: {
    messages: {
      minDate: (error: { min: Date }) => `O vencimento não pode ser anterior a ${error.min.toLocaleDateString('pt-BR')}.`,
    },
  },
}
```

## 7. Contrato de valor

### 7.1 Tabela

| `props.timezone` | Tipo | Valor no model | Exibição/edição |
| --- | --- | --- | --- |
| ausente | `datepicker` | `Date` local à meia-noite | data local do navegador |
| ausente | `datetimepicker` | `Date` local | data/hora local do navegador |
| definido | `datepicker` | string ISO 8601 UTC, início do dia **no fuso** | data no fuso |
| definido | `datetimepicker` | string ISO 8601 UTC do instante | data/hora no fuso |

Regras:

- `null`, `undefined` e `''` → `null`.
- Com timezone, o model é uma string ISO com sufixo `Z` (`toISOString()`), com milissegundos, **após a primeira alteração do usuário**.
- Sem timezone, o model é um `Date` **após a primeira alteração do usuário**. Se o valor inicial vier como string (migração), ele é convertido para `Date` para exibição e o campo passa a emitir `Date`.
- **O componente não reescreve o valor inicial no `ngOnInit`.** Um model que já chega `Date` em modo timezone (ou string em modo sem timezone) é apenas convertido para exibição; a forma canônica é gravada na primeira alteração do usuário. Isso evita mudar o payload de um formulário submetido sem interação e mantém o anti-objetivo de não inferir o tipo de saída em runtime.
- O valor nunca é mutado no lugar: o componente cria novas instâncias.

### 7.2 Exemplos

Fuso `America/Sao_Paulo` (UTC−3, sem DST desde 2019):

| Campo | Usuário escolhe | Model |
| --- | --- | --- |
| `datepicker` | 14/12/2026 | `'2026-12-14T03:00:00.000Z'` |
| `datetimepicker` | 14/12/2026 14:30 | `'2026-12-14T17:30:00.000Z'` |

Fuso `Asia/Tokyo` (UTC+9):

| Campo | Usuário escolhe | Model |
| --- | --- | --- |
| `datetimepicker` | 14/12/2026 14:30 | `'2026-12-14T05:30:00.000Z'` |

Sem timezone, `America/Sao_Paulo` como fuso do navegador:

| Campo | Usuário escolhe | Model |
| --- | --- | --- |
| `datepicker` | 14/12/2026 | `new Date(2026, 11, 14)` |
| `datetimepicker` | 14/12/2026 14:30 | `new Date(2026, 11, 14, 14, 30)` |

### 7.3 Coerção de entrada

Helper `coerceToDate(value): Date | null`:

| Entrada | Resultado |
| --- | --- |
| `Date` | cópia da instância |
| `number` | `new Date(number)` (epoch ms) |
| `'2026-12-14'` | `new Date(2026, 11, 14)` — **meia-noite local**, sem passar pelo parser UTC de `new Date('yyyy-MM-dd')` |
| `'2026-12-14T17:30:00.000Z'` | instante correspondente |
| `''` / `null` / `undefined` | `null` |
| inválido | `null` + `console.warn` apenas em `isDevMode()` |

Com timezone definido, valores `Date`/`number` são tratados como **instantes** e convertidos para o fuso na exibição. Strings `'yyyy-MM-dd'` são tratadas como meia-noite **no fuso configurado** (não no fuso do navegador). Nenhum desses valores iniciais é reescrito até a primeira alteração do usuário (§7.1).

### 7.4 Serialização

- Sem timezone, o model é `Date`; `JSON.stringify` já o serializa como ISO UTC, mas o instante depende do fuso do navegador. Consumidores que precisam de data pura devem converter no `submit` ou usar timezone.
- Com timezone, o model já é a string que deve ser enviada ao backend.

## 8. Conversão de timezone

Tudo em `date-input.util.ts`, sem dependências e sem Angular.

### 8.1 Algoritmo

```ts
// Minutos a leste de UTC para o fuso no instante `date` (São Paulo = -180).
function getZoneOffsetMinutes(timeZone: string, date: Date): number;

// Parede do relógio no fuso -> instante UTC.
function wallClockToUtc(
  year: number, month: number, day: number,
  hour: number, minute: number, second: number, ms: number,
  timeZone: string,
): Date;

// Instante -> Date "local" cujos componentes são a parede do relógio no fuso.
function toViewDate(instant: Date, timeZone: string): Date;
```

`getZoneOffsetMinutes`:

1. Formata o instante com `Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year, month, day, hour, minute, second })`.
2. Lê as partes com `formatToParts` e monta `Date.UTC(ano, mês−1, dia, hora, minuto, segundo)`.
3. `offset = (valorComoUTC − instanteTruncadoAoSegundo) / 60000`.
4. Normaliza `hour === '24'` para `0` (bug conhecido de alguns ambientes).

`wallClockToUtc`:

1. `alvo = Date.UTC(ano, mês−1, dia, hora, minuto, segundo, ms)`.
2. `chute = alvo`.
3. Repetir até 3 vezes: `offset = getZoneOffsetMinutes(fuso, new Date(chute))`; `novo = alvo − offset * 60000`; se `novo === chute`, parar; senão `chute = novo`.
4. Retornar `new Date(chute)`.

`toViewDate`:

1. Formatar o instante no fuso com `fractionalSecondDigits: 3` (quando suportado).
2. Construir `new Date(ano, mês−1, dia, hora, minuto, segundo, ms)` — um `Date` local "falso", apenas para o Kendo exibir a parede do relógio.

### 8.2 Data sem hora

`datepicker` com timezone:

- **View → model:** parede do relógio `Y/M/D 00:00:00.000` no fuso → ISO UTC.
- **Model → view (instante):** instante → data no fuso → `new Date(Y, M−1, D)` local.
- **Model → view (string `'yyyy-MM-dd'`):** interpretada como meia-noite **no fuso configurado** e devolvida diretamente como parede do relógio, sem passar por `toViewDate` (já está no espaço de exibição).
- Sem timezone: o Kendo já devolve meia-noite local; nenhuma conversão.

### 8.3 DST

- **Horário inexistente** (salto de primavera): o algoritmo converge para um instante cuja parede do relógio é deslocada para frente pelo tamanho do buraco (ex.: 02:30 vira 03:30 em `America/New_York`). Documentar e testar.
- **Horário ambíguo** (volta do horário de verão): o algoritmo escolhe uma das duas ocorrências; qual delas é definida pelo `Intl` do ambiente. O teste deve aceitar uma das duas (`05:30Z` ou `06:30Z` para `2026-11-01 01:30` em `America/New_York`).
- **Limites `min`/`max`** ficam no espaço de exibição (§9.4), então não precisam de matemática de DST.

### 8.4 Validação do nome IANA

Em `ngOnInit`, validar `props.timezone` com:

```ts
try {
  new Intl.DateTimeFormat('en-US', { timeZone: props.timezone });
} catch {
  throw new Error(
    `[ngx-formly-kendo-extras] Invalid timezone "${props.timezone}" on field "${field.key}". Use an IANA name, e.g. "America/Sao_Paulo".`,
  );
}
```

- `timezone` ausente/`null` → modo sem timezone.
- `timezone: ''` → inválido, lança erro (falha rápida; data errada silenciosa é pior). A mensagem inclui a chave do campo (`on field "<key>"`).
- `timezone` é lido uma vez no init; alterá-lo em runtime exige reconstruir o campo.

## 9. `min`/`max` vinculados a outro campo

### 9.1 Props e resolução

- `props.minDateField: string` e `props.maxDateField: string`.
- O valor é uma chave ou caminho com pontos (`'startDate'`, `'period.startDate'`). Pontos são separadores de caminho do `FormGroup`.
- Resolução a partir do **form raiz**: subir por `field.parent` até o topo e usar `root.form` (o `FormGroup` passado ao `FormlyForm`), com fallback para `root.formControl`; depois `get(path)`.

  ```ts
  let root = this.field;
  while (root.parent) root = root.parent;
  const form = (root.form ?? root.formControl) as FormGroup;
  const control = form?.get(path);
  ```

- `FormlyFormOptions` 11.4.1 **não** expõe `form` (apenas `parentForm`), e `field.form` de um campo aninhado é o grupo pai mais próximo, não o raiz. Por isso o caminho é resolvido a partir do topo.
- Caminhos com pontos aceitam índices numéricos de `FormArray` (`'items.0.startDate'`), porque `AbstractControl.get` percorre `controls['0']`.
- Se o controle não existir, emitir `console.warn` em `isDevMode()` e tratar o limite como ausente.
- String `'yyyy-MM-dd'` é interpretada como meia-noite **no fuso configurado** e devolvida diretamente como parede do relógio (mesma regra do model inicial, §7.3); os demais valores passam por `coerceToDate`, `toViewDate` (se houver timezone) e `normalizeDateOnly` (se for `datepicker`).

### 9.2 Reatividade

```ts
control.valueChanges
  .pipe(startWith(control.value), takeUntilDestroyed(...))
  .subscribe((value) => {
    this.referencedMin = this.toDisplayDate(value);
    this.recomputeBounds();
  });
```

- Reage a digitação, `setValue`, `patchValue` e `reset`.
- **Não** detecta campo referenciado criado depois do `ngOnInit` (ex.: `fieldGroup` construído dinamicamente). Documentar; para esses casos o consumidor usa `expressions` ou reconstrói o campo.
- `minDateField` / `maxDateField` são lidos no init. Alterá-los em runtime não re-assina.

### 9.3 Coerção e precedência

- Valor referenciado aceita `Date`, ISO string, `'yyyy-MM-dd'` ou epoch ms (via `coerceToDate`).
- Se o valor referenciado for `null`/inválido, o limite correspondente é `null` (sem restrição).
- **Precedência do mínimo:** o **maior** entre `props.minDate` e o valor de `minDateField`.
- **Precedência do máximo:** o **menor** entre `props.maxDate` e o valor de `maxDateField`.
- Se `effectiveMin > effectiveMax`, emitir `console.warn` em `isDevMode()` e manter os dois valores **para validação**. Como o Kendo 27 lança em dev ao receber `min > max`, os bindings do picker usam `kendoMin = effectiveMin` e `kendoMax = null` nesse caso; o valor continua inválido pelo validador de intervalo.

### 9.4 Espaço de comparação

Todos os limites e o valor são comparados no **espaço de exibição**:

- sem timezone: `Date` local;
- com timezone: `Date` local "falso" cuja parede do relógio é a do fuso.

Assim, `minDate`/`maxDate` estáticos são interpretados como parede do relógio no fuso quando `timezone` existe. O valor do model é convertido para o espaço de exibição antes da comparação.

Para `datepicker`, ambos os lados são normalizados para meia-noite local (`normalizeDateOnly`). Para `datetimepicker`, a comparação é por milissegundos.

## 10. Validação

### 10.1 `required`

- `props.required: true` é o padrão do Formly: o core adiciona `Validators.required` ao `formControl` e o wrapper `form-field` mostra o asterisco.
- O componente **espelha** `Validators.required` no `viewControl` para que o Kendo marque `aria-required` e o estado visual inválido.
- Nenhum validador próprio é criado para required.

### 10.2 `minDate` / `maxDate`

Validadores adicionados pelo componente ao `formControl`:

```ts
{ minDate: { min: Date } }
{ maxDate: { max: Date } }
```

- O validador compara o valor convertido para o espaço de exibição contra `effectiveMin` / `effectiveMax`.
- `null`/vazio não gera erro de intervalo (required cuida disso).
- O mesmo validador é espelhado no `viewControl` para o estado visual do Kendo.
- Quando os limites mudam, chamar `updateValueAndValidity()` nos dois controles para reavaliar.
- Não limpar o valor quando ele sai do intervalo; apenas invalidar.

### 10.3 Mensagens

- Defaults em `defaultOptions` (§6.3), sobrescrevíveis por `field.validation.messages`.
- O payload do erro carrega o limite (`{ min }` / `{ max }`), permitindo montar a mensagem.

### 10.4 `touched`, `disabled`, `readonly`

- `(blur)` do Kendo → `formControl.markAsTouched()`.
- `disabled`: assinar `formControl.statusChanges` e espelhar em `viewControl` (`disable`/`enable` com `emitEvent: false`).
- `readonly`: binding `[readonly]="!!props.readonly"`.
- `props.focus` / `props.blur`: o `formlyAttributes` escuta no host, e o `blur` do input interno não borbulha. **Limitação documentada** (a mesma dos tipos Kendo existentes). Não chamar manualmente para evitar dupla execução.

### 10.5 Precedência com validadores do consumidor

- Se `field.validators?.minDate` já existir, o componente **não** adiciona o seu validador `minDate` (idem para `maxDate`).
- Os validadores internos são funções estáveis guardadas em campos privados, para permitir `removeValidators` no `ngOnDestroy`.
- No `ngOnDestroy`: remover os validadores adicionados, chamar `updateValueAndValidity({ emitEvent: false })` e desinscrever tudo.

## 11. Componente e template

### 11.1 Template do `datepicker`

```html
<kendo-datepicker
  [formControl]="viewControl"
  [formlyAttributes]="field"
  [focusableId]="id"
  [id]="id + '-container'"
  [format]="props.format"
  [min]="kendoMin"
  [max]="kendoMax"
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

`datetimepicker` é idêntico com `<kendo-datetimepicker>` e a prop extra `[steps]="props.steps"`.

**Não** ligar `(valueChange)`: a sincronização view → model é feita exclusivamente pela assinatura de `viewControl.valueChanges` (§11.2). Ligar os dois caminhos gravaria o model duas vezes.

- `[focusableId]="id"` + `[id]="id + '-container'"` seguem o padrão do `@ngx-formly/kendo` para o label `for` do wrapper apontar para o input interno, sem duplicar o `id`.
- `[formlyAttributes]="field"` mantém `name`, `tabindex`, `attributes` e eventos no host.
- Não usar `[disabled]`: o estado vem do `viewControl`, espelhado de `formControl`.
- `kendoMin`/`kendoMax` são os limites sanitizados para o Kendo: iguais a `minView`/`maxView`, exceto quando `minView > maxView`, caso em que `kendoMax` é `null` para evitar o throw do Kendo em dev (§9.3).

### 11.2 Ciclo de vida e sincronização

`ngOnInit`:

1. Validar `props.timezone` (§8.4).
2. Criar `viewControl = new FormControl<Date | null>(null)`.
3. `viewControl.setValue(toView(formControl.value), { emitEvent: false })`.
4. Assinar `viewControl.valueChanges` → `formControl.setValue(toModel(v), { emitModelToViewChange: false })`. **Este é o único caminho view → model**; não existe handler de `(valueChange)`.
5. Assinar `formControl.valueChanges` → `viewControl.setValue(toView(v), { emitEvent: false })`.
6. Resolver e assinar `minDateField` / `maxDateField`.
7. Calcular `effectiveMin` / `effectiveMax`.
8. Adicionar validadores de intervalo ao `formControl` (se o consumidor não tiver os mesmos) e espelhar `required` + intervalo no `viewControl`.
9. Assinar `formControl.statusChanges` para espelhar `disabled`.

Guardas:

- Um booleano `syncing` evita o loop entre os dois controles (as chamadas são síncronas).
- `toModel` / `toView` são idempotentes para o tipo do respectivo controle.
- `ngDoCheck`: recomputar limites se `props.minDate`, `props.maxDate` ou `props.required` mudarem; atualizar validadores do `viewControl` se `required` mudar.
- Após recalcular os limites, chamar `ChangeDetectorRef.markForCheck()`: o componente é `OnPush` e as mudanças vêm de uma assinatura de `valueChanges`, fora do template.
- `refreshViewValidators` usa `addValidators`/`removeValidators` sobre os validadores próprios, preservando os validadores que o Kendo registra no `viewControl`.
- `recomputeBounds` chama `updateValueAndValidity({ emitEvent: false })` no `formControl`, para não reemitir `valueChanges` a cada mudança do campo referenciado.
- `ngOnDestroy`: desinscrever, remover validadores.

### 11.3 Acessibilidade

- Label: o wrapper `form-field` usa `<label [for]="id">`; o `[focusableId]="id"` faz o input interno do Kendo receber esse id.
- `aria-required`: o Kendo calcula a partir do controle interno; por isso `Validators.required` é espelhado no `viewControl`.
- `aria-invalid`: o Kendo calcula do `viewControl` (inválido **e** touched/dirty). O validador de intervalo espelhado garante a invalidade, e `onBlur` marca tanto `formControl` quanto `viewControl` como touched.
- `onBlur`: `formControl.markAsTouched()` **e** `viewControl.markAsTouched()`.
- Mensagem de erro: o wrapper usa `formly-validation-message` sobre o `formControl` do Formly.
- `props.attributes` e `tabindex` vão para o host via `formlyAttributes`.

## 12. Formato e locale

- `props.format` é uma string de formato do Kendo/CLDR e é apenas de exibição; não altera o model.
- Defaults: `'dd/MM/yyyy'` e `'dd/MM/yyyy HH:mm'`.
- O locale (nomes de mês/dia, separadores do `DateInput`) vem do `LOCALE_ID`/`IntlService` do Kendo já configurado pelo app; a lib não altera locale global.
- Para incluir segundos/milissegundos, basta `format` (ex.: `'dd/MM/yyyy HH:mm:ss'`).
- `formatPlaceholder` não é exposto nesta versão; o consumidor pode usar `props.attributes`/locale.

## 13. Testes

Framework: Jest 30 + `jest-preset-angular` 17, ambiente zoneless. Seguir o estilo dos specs existentes: instanciar classes diretamente com `field`/`formControl` falsos; não renderizar componentes Kendo (jsdom não tem layout).

### 13.1 `date-input.util.spec.ts` (em cada entry point)

1. `getZoneOffsetMinutes('UTC', qualquer)` = `0`.
2. `getZoneOffsetMinutes('America/Sao_Paulo', 2026-07-01)` = `-180`.
3. `getZoneOffsetMinutes('Europe/London', janeiro)` = `0`; julho = `60`.
4. `wallClockToUtc(2026,12,14,14,30,'America/Sao_Paulo')` = `2026-12-14T17:30:00.000Z`.
5. `wallClockToUtc(2026,12,14,14,30,'Asia/Tokyo')` = `2026-12-14T05:30:00.000Z`.
6. `wallClockToUtc(2026,12,14,0,0,'America/Sao_Paulo')` = `2026-12-14T03:00:00.000Z`.
7. `toViewDate('2026-12-14T17:30:00Z','America/Sao_Paulo')` tem componentes locais `14/12/2026 14:30`.
8. Round-trip `toViewDate(wallClockToUtc(...))` devolve a parede do relógio.
9. DST gap: `2026-03-08 02:30` em `America/New_York` → parede do relógio resultante `03:30`.
10. DST overlap: `2026-11-01 01:30` em `America/New_York` → instante em `05:30Z` ou `06:30Z`.
11. `coerceToDate('2026-12-14')` = `new Date(2026, 11, 14)` (local, não UTC).
12. `coerceToDate('2026-12-14T17:30:00.000Z')` = instante correto.
13. `coerceToDate(0)` = epoch.
14. `coerceToDate('inválido')` = `null`.
15. `normalizeDateOnly(new Date(2026,11,14,15,30))` = meia-noite local.
16. `new Intl.DateTimeFormat` com fuso inválido lança; a validação do componente propaga erro.

### 13.2 `*.type.spec.ts` (por tipo)

1. `defaultOptions.props.format` é o esperado.
2. Sem timezone: `viewControl.setValue(Date)` grava o mesmo instante no `formControl`.
3. Com timezone: `viewControl.setValue(parede 14/12/2026 14:30)` grava `2026-12-14T17:30:00.000Z` (`America/Sao_Paulo`).
4. Com timezone: model ISO UTC é exibido como parede local correta.
5. `datepicker` com timezone: 14/12/2026 → `2026-12-14T03:00:00.000Z`.
6. `minDateField`: alterar o controle referenciado atualiza `effectiveMin` e o `[min]`.
7. `maxDateField` + `maxDate` estático: o menor vence.
8. Valor fora do intervalo → `formControl.hasError('minDate' / 'maxDate')`.
9. Referenciado fica `null` → limite e erro somem.
10. `required: true` → `viewControl.hasError('required')` quando vazio.
11. `formControl.disable()` / `enable()` → `viewControl` acompanha.
12. `ngOnDestroy` desinscreve e remove os validadores.
13. Validador `minDate` definido pelo consumidor não é sobrescrito.
14. `timezone` inválido lança erro no init.
15. Model inicial `Date` em modo timezone **não** é reescrito no `ngOnInit`; apenas a exibição muda.
16. `minDateField`/`maxDateField` resolvem a partir do form raiz mesmo quando o campo está aninhado em um `fieldGroup` com chave (ex.: campo em `order.items.0`, referência a `order.createdAt`).
17. `minDateField` aceita caminho com índice de `FormArray` (`'items.0.startDate'`).
18. `timezone: ''` lança erro, e a mensagem inclui a chave do campo.
19. Model inválido renderiza `null` e emite `console.warn` em dev.
20. Validadores adicionados ao `viewControl` pelo Kendo sobrevivem a uma mudança de `required`.
21. Mudança do campo referenciado não reemite `valueChanges` do `formControl`.
22. `format`, `disabledDates`, `clearButton` e `steps` chegam ao componente Kendo (teste de template).

### 13.3 Registro

- `FormlyDatePickerModule` registra o tipo `datepicker` com `wrappers: ['form-field']`.
- `FormlyDateTimePickerModule` registra `datetimepicker` com o mesmo wrapper.
- `FormlyKendoExtrasModule` importa os dois módulos.

### 13.4 Comandos

```bash
npx jest src/ui/kendo/datepicker/src/date-input.util.spec.ts
npx jest src/ui/kendo/datepicker/src/datepicker.type.spec.ts
npm test
npm run lint
npm run format
npm run build
```

## 14. Documentação e publicação

- `README.md`:
  - adicionar `datepicker` e `datetimepicker` à lista "Included types";
  - adicionar seção de uso com os exemplos de §6.4;
  - tabela de props de cada tipo;
  - nota sobre `@progress/kendo-angular-dateinputs` como peer dependency;
  - nota sobre o contrato de valor (Date vs ISO UTC) e a semântica de timezone.
- `package.json` raiz e `src/ui/kendo/package.json` conforme §5.3.
- `npm run build` deve gerar `dist/@luizfbicalho/ngx-formly-kendo-extras/datepicker` e `.../datetimepicker`.
- `npm run publish` já percorre os pacotes de `build/util.ts`; nenhuma alteração necessária (o pacote publicado é um só, com entry points).

## 15. Riscos e limitações

1. **Timezone no wrapper**: o Kendo 27 não converte fuso; toda a conversão é nossa. DST ambíguo é resolvido pelo `Intl` do ambiente (documentado e testado de forma tolerante).
2. **Parede do relógio em `Date` local**: o Kendo exibe os componentes locais do `Date`. Se o fuso **do navegador** tiver um salto/sobreposição de DST exatamente na parede do relógio do fuso configurado, o `Date` local não consegue representá-la e a exibição pode deslocar (ex.: navegador em `America/New_York`, campo em `Asia/Tokyo`, parede `2026-03-08 02:30`). Não há correção dentro do CVA do Kendo; é limitação documentada, e os testes usam datas não ambíguas para asserções determinísticas.
3. **Dois controles**: o estado de validação visual do Kendo vem do `viewControl` espelhado; o estado autoritativo de submissão é o `formControl` do Formly. Divergências são evitadas espelhando `required`, intervalo e `disabled`.
4. **Campo referenciado criado depois do init** não é detectado (só mudanças de valor).
5. **`props.focus` / `props.blur`** podem não disparar para o input interno (limitação herdada dos tipos Kendo).
6. **Duplicação de `date-input.util.ts`** entre os dois entry points; manter as cópias sincronizadas.
7. **`Date` sem timezone** depende do fuso do navegador; é o comportamento escolhido, mas deve estar explícito na documentação.
8. **`datepicker` com timezone** representa uma data sem hora como meia-noite no fuso, convertida para UTC. O backend deve estar alinhado a esse contrato.
9. **Mudança de `timezone` em runtime** exige reconstruir o campo.
10. **`minDate`/`maxDate` estáticos** são parede do relógio no fuso quando timezone está ativo; não são instantes UTC.
11. **Formulários sem `FormlyForm`**: se não houver form raiz resolvível, `minDateField`/`maxDateField` não resolvem (aviso em dev).
12. **`min`/`max` do Kendo tipados como `Date`**: passamos `Date | null`; compila porque `strictNullChecks` está desligado no projeto.

## 16. Critérios de aceite

- [ ] `datepicker` e `datetimepicker` importáveis pelos entry points próprios e pelo `FormlyKendoExtrasModule`.
- [ ] `props.required` funciona com o marcador e a validação do Formly.
- [ ] `props.format` altera a exibição sem alterar o model.
- [ ] `minDate`/`maxDate` estáticos funcionam nos dois tipos.
- [ ] `minDateField`/`maxDateField` reagem a mudanças do campo referenciado e invalidam valores fora do intervalo.
- [ ] Sem `timezone`, o model é `Date` local.
- [ ] Com `timezone`, o model é ISO UTC e a exibição/edição ocorre no fuso.
- [ ] O valor inicial não é reescrito pelo componente; a forma canônica só é gravada na primeira alteração do usuário.
- [ ] `timezone` inválido falha com mensagem clara.
- [ ] `disabled`, `readonly`, `clearButton`, `placeholder`, `size`, `rounded`, `fillMode`, `disabledDates` e `steps` são repassados.
- [ ] Testes de utilitários e de componente passam; `npm test`, `npm run lint`, `npm run format` e `npm run build` passam.
- [ ] `README.md` atualizado e dependência `@progress/kendo-angular-dateinputs` declarada.
