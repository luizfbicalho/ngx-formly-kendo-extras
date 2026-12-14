# ngx-formly-kendo-extras

Additional Formly field types for Kendo UI for Angular.

## Compatibility

| Package | Version |
| --- | --- |
| `@luizfbicalho/ngx-formly-kendo-extras` | `11.4.2` |
| `@ngx-formly/core` / `@ngx-formly/kendo` | `^11.4.1` |
| `@angular/core` | `^22.0.0` |
| `@progress/kendo-angular-*` | `^27.0.0` |

## Included types

- `grid` — editable array-of-objects Kendo Grid
- `treegrid` — inline-editable Kendo TreeList
- `combobox` — filterable combo box
- `multiselect` — filterable multi-select
- `htmleditor` — Kendo Editor
- `datepicker` — Kendo DatePicker
- `datetimepicker` — Kendo DateTimePicker

Import `FormlyKendoExtrasModule` from the package root, or an individual
secondary entry point such as `@luizfbicalho/ngx-formly-kendo-extras/grid`.

## Date and time fields

Both date types wrap `@progress/kendo-angular-dateinputs`, which is a peer
dependency of this package.

```ts
fields: FormlyFieldConfig[] = [
  {
    key: 'startDate',
    type: 'datepicker',
    props: {
      label: 'Start date',
      required: true,
      maxDateField: 'endDate',
    },
  },
  {
    key: 'endDate',
    type: 'datetimepicker',
    props: {
      label: 'End date/time',
      format: 'dd/MM/yyyy HH:mm',
      minDateField: 'startDate',
      timezone: 'America/Sao_Paulo',
    },
  },
];
```

```ts
// Portuguese range message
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

### Props

| Prop | Type | Default | Applies to |
| --- | --- | --- | --- |
| `format` | `string` | `dd/MM/yyyy` / `dd/MM/yyyy HH:mm` | both |
| `required` | `boolean` | `false` | both |
| `minDate` / `maxDate` | `Date \| null` | — | both |
| `minDateField` / `maxDateField` | `string` | — | both |
| `timezone` | IANA name, e.g. `America/Sao_Paulo` | — (off) | both |
| `clearButton` | `boolean` | `false` | both |
| `disabledDates` | predicate / `Date[]` / weekday `0..6`[] | — | both |
| `size` | `'small' \| 'medium' \| 'large'` | — | both |
| `rounded` | `'small' \| 'medium' \| 'large' \| 'full' \| 'none'` | — | both |
| `fillMode` | `'solid' \| 'flat' \| 'outline'` | — | both |
| `steps` | `{ hour?, minute?, second? }` | — | datetimepicker |

### Value contract

- Without `timezone`, the model holds a local `Date` after the first user change.
- With `timezone`, the model holds an ISO 8601 UTC string and the picker
  displays/edits in that zone.
- The initial model value is not rewritten; it is only converted for display.
- `minDateField` / `maxDateField` accept a key or dot path in the root form
  (for example `order.createdAt` or `items.0.startDate`) and react to value
  changes of the referenced field.
- A `'yyyy-MM-dd'` string is interpreted as midnight in the configured zone.

### Limitations

- With `timezone`, the wall clock is represented as a local `Date` for Kendo.
  If the **browser's** zone has a DST gap at that exact wall clock, the display
  can shift; this is inherent to Kendo's `Date`-based CVA.
- A referenced field must exist when the field initializes. Fields created
  later are not detected. Changing `timezone`, `minDateField` or `maxDateField`
  at runtime requires rebuilding the field.
- Static `minDate` / `maxDate` and `disabledDates` are interpreted in display
  space (the zone wall clock when `timezone` is set).
- If the effective minimum is after the effective maximum, the picker receives
  only the minimum to avoid Kendo's dev-mode throw; the value is still marked
  invalid by the range validators.
- `props.focus` / `props.blur` may not fire for Kendo's inner input.
