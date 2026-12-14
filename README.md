# ngx-formly-kendo-extras

Formly field types for **Kendo UI for Angular**: editable grid and tree list, combo box,
multi-select, rich text editor, date picker and date-time picker.

## Compatibility

| Package | Version |
| --- | --- |
| `@luizfbicalho/ngx-formly-kendo-extras` | `11.4.2` |
| `@ngx-formly/core` / `@ngx-formly/kendo` | `^11.4.1` |
| `@angular/core` | `^22.0.0` |
| `@progress/kendo-angular-*` | `^27.0.0` |

## Installation

```bash
npm install @luizfbicalho/ngx-formly-kendo-extras
```

Install the Kendo packages for the fields you use. They are peer dependencies:

```bash
npm install @progress/kendo-angular-dropdowns @progress/kendo-angular-editor \
  @progress/kendo-angular-grid @progress/kendo-angular-inputs \
  @progress/kendo-angular-label @progress/kendo-angular-treelist \
  @progress/kendo-angular-dateinputs
```

## Setup

Import the aggregate module:

```ts
import { NgModule } from '@angular/core';
import { FormlyModule } from '@ngx-formly/core';
import { FormlyKendoExtrasModule } from '@luizfbicalho/ngx-formly-kendo-extras';

@NgModule({
  imports: [FormlyModule.forRoot(), FormlyKendoExtrasModule],
})
export class AppModule {}
```

Or import only the entry points you need:

```ts
import { FormlyGridModule } from '@luizfbicalho/ngx-formly-kendo-extras/grid';
import { FormlyTreeGridModule } from '@luizfbicalho/ngx-formly-kendo-extras/treegrid';
import { FormlyComboBoxModule } from '@luizfbicalho/ngx-formly-kendo-extras/combobox';
import { FormlyMultiSelectModule } from '@luizfbicalho/ngx-formly-kendo-extras/multiselect';
import { FormlyHtmlEditorModule } from '@luizfbicalho/ngx-formly-kendo-extras/htmleditor';
import { FormlyDatePickerModule } from '@luizfbicalho/ngx-formly-kendo-extras/datepicker';
import { FormlyDateTimePickerModule } from '@luizfbicalho/ngx-formly-kendo-extras/datetimepicker';
```

## Included types

| Type | Entry point | Description |
| --- | --- | --- |
| `grid` | `/grid` | Editable array-of-objects Kendo Grid |
| `treegrid` | `/treegrid` | Inline-editable Kendo TreeList with parent/child rows |
| `combobox` | `/combobox` | Filterable combo box with optional server-side filtering |
| `multiselect` | `/multiselect` | Filterable multi-select |
| `htmleditor` | `/htmleditor` | Kendo Editor |
| `datepicker` | `/datepicker` | Kendo DatePicker |
| `datetimepicker` | `/datetimepicker` | Kendo DateTimePicker |

---

## `grid`

Renders an editable array of objects. `fieldArray.fieldGroup` defines the columns.

```ts
fields: FormlyFieldConfig[] = [
  {
    key: 'items',
    type: 'grid',
    fieldArray: {
      fieldGroup: [
        { key: 'name', type: 'input', props: { label: 'Name', required: true } },
        { key: 'quantity', type: 'input', props: { label: 'Quantity', type: 'number' } },
        { key: 'price', type: 'input', props: { label: 'Price', type: 'number' } },
      ],
    },
    props: {
      textEdit: 'Edit',
      textAdd: 'Add',
      textSave: 'Save',
      textCancel: 'Cancel',
      textRemove: 'Remove',
      noRecordsMessage: 'No items yet.',
    },
  },
];
```

| Prop | Description |
| --- | --- |
| `textEdit` / `textAdd` / `textSave` / `textCancel` / `textRemove` | Toolbar and command labels |
| `iconEdit` / `iconAdd` / `iconSave` / `iconCancel` / `iconRemove` | Kendo icon names |
| `titleEdit` / `titleAdd` / `titleSave` / `titleCancel` / `titleRemove` | Tooltips |
| `noRecordsMessage` | Message shown when the array is empty |
| `onAdd` | `() => Observable<any>` returning the initial values for a new row |

Column fields also accept `props.label`, `props.width` and, for read-only cells,
`props.displayExpression` — a key or array path resolved against that cell's model:

```ts
// row: { supplier: { id: 1, name: 'ACME' } }
{ key: 'supplier', type: 'input', props: { label: 'Supplier', displayExpression: 'name' } }
```

`trackByIndex: true` is enabled by the type, so positional array edits stay aligned.

---

## `treegrid`

Renders a flat array as a Kendo TreeList. Rows whose parent id is `0` are roots;
`fetchChildren` filters the children client-side. A `hasChildren` flag on the row
data drives the expanders.

```ts
fields: FormlyFieldConfig[] = [
  {
    key: 'nodes',
    type: 'treegrid',
    fieldArray: {
      fieldGroup: [
        { key: 'name', type: 'input', props: { label: 'Name' } },
        { key: 'owner', type: 'input', props: { label: 'Owner' } },
      ],
    },
    props: {
      idField: 'id',
      parentIdField: 'parentId',
      height: 400,
    },
  },
];

model = {
  nodes: [
    { id: 1, parentId: 0, name: 'Root', owner: 'Ana', hasChildren: true },
    { id: 2, parentId: 1, name: 'Child', owner: 'Bia' },
  ],
};
```

| Prop | Description |
| --- | --- |
| `idField` | Row field that identifies the node |
| `parentIdField` | Row field that points to the parent (`0` for roots) |
| `height` | TreeList height |

The type wires Kendo's `add`, `edit`, `remove`, `save` and `cancel` events;
`trackByIndex: true` is enabled automatically.

---

## `combobox`

```ts
fields: FormlyFieldConfig[] = [
  {
    key: 'status',
    type: 'combobox',
    props: {
      label: 'Status',
      options: [
        { label: 'Open', value: 'open' },
        { label: 'Closed', value: 'closed' },
      ],
      primitive: true,
    },
  },
];
```

### Server-side filtering

`props.options` accepts an array or an `Observable`. Use `mapProp` to turn your
entities into `{ label, value }`, and `filter` to reload the options.

```ts
readonly categories$ = this.categoryFilter.pipe(
  startWith(''),
  debounceTime(300),
  switchMap((term) => this.http.get<Category[]>(`/api/categories?q=${term}`)),
);

field: FormlyFieldConfig = {
  key: 'categoryId',
  type: 'combobox',
  props: {
    label: 'Category',
    options: this.categories$,
    mapProp: (category: Category) => ({ label: category.name, value: category.id }),
    labelProp: 'label',
    valueProp: 'value',
    primitive: true,
    filterable: true,
    minFilter: 2,
    filterOperator: 'contains',
    filter: (label, operator, value) => this.categoryFilter.next(value),
  },
};
```

| Prop | Description |
| --- | --- |
| `options` | Array or `Observable` of options |
| `mapProp` | Maps an option to `{ label, value, ...extra }` |
| `labelProp` / `valueProp` | Keys used when `mapProp` is set |
| `primitive` | Emit the value instead of the option object. Default `true` |
| `filterable` | Enables the filter input |
| `minFilter` | Minimum typed length before `filter` is called |
| `filterOperator` | Kendo filter operator passed to `filter` |
| `filter` | `(label, operator, value) => void`, called on filter changes |
| `change` | `(field, value) => void`, called on value changes |

---

## `multiselect`

Uses the same select options API as `combobox`.

```ts
fields: FormlyFieldConfig[] = [
  {
    key: 'tags',
    type: 'multiselect',
    props: {
      label: 'Tags',
      options: [
        { label: 'Urgent', value: 'urgent' },
        { label: 'Internal', value: 'internal' },
      ],
      primitive: true,
      filterable: true,
      minFilter: 1,
      filterOperator: 'contains',
      filter: (label, operator, value) => this.loadTags(value),
    },
  },
];
```

| Prop | Description |
| --- | --- |
| `options` / `mapProp` / `labelProp` / `valueProp` | Same as `combobox` |
| `primitive` | Emit an array of values instead of option objects. Default `true` |
| `filterable` / `minFilter` / `filterOperator` / `filter` / `change` | Same as `combobox` |

---

## `htmleditor`

A thin wrapper around `<kendo-editor>`.

```ts
fields: FormlyFieldConfig[] = [
  {
    key: 'content',
    type: 'htmleditor',
    props: {
      label: 'Content',
      required: true,
    },
  },
];
```

Standard Formly props (`label`, `required`, `description`, `disabled`, `readonly`)
are supported through the `form-field` wrapper.

---

## `datepicker`

```ts
fields: FormlyFieldConfig[] = [
  {
    key: 'startDate',
    type: 'datepicker',
    props: {
      label: 'Start date',
      required: true,
      format: 'dd/MM/yyyy',
      maxDateField: 'endDate',
    },
  },
  {
    key: 'endDate',
    type: 'datepicker',
    props: {
      label: 'End date',
      minDateField: 'startDate',
    },
  },
];
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `format` | `string` | `dd/MM/yyyy` | Kendo/CLDR display format |
| `required` | `boolean` | `false` | Standard Formly required validation |
| `minDate` / `maxDate` | `Date \| null` | — | Static bounds in display space |
| `minDateField` / `maxDateField` | `string` | — | Key or dot path of another field in the root form |
| `timezone` | IANA name | — (off) | When set, the model is an ISO UTC string |
| `clearButton` | `boolean` | `false` | Show Kendo's clear button |
| `disabledDates` | predicate / `Date[]` / weekday `0..6`[] | — | Blocked dates; weekdays follow Kendo's `Day` enum |
| `size` | `'small' \| 'medium' \| 'large'` | — | Kendo size |
| `rounded` | `'small' \| 'medium' \| 'large' \| 'full' \| 'none'` | — | Kendo rounding |
| `fillMode` | `'solid' \| 'flat' \| 'outline'` | — | Kendo fill mode |

### Range message

```ts
{
  key: 'dueDate',
  type: 'datepicker',
  props: { label: 'Due date', minDateField: 'issueDate' },
  validation: {
    messages: {
      minDate: (error: { min: Date }) =>
        `The due date cannot be earlier than ${error.min.toLocaleDateString('pt-BR')}.`,
    },
  },
}
```

---

## `datetimepicker`

Same API as `datepicker`, with date **and** time, plus `steps`.

```ts
fields: FormlyFieldConfig[] = [
  {
    key: 'deliveryAt',
    type: 'datetimepicker',
    props: {
      label: 'Delivery',
      format: 'dd/MM/yyyy HH:mm',
      minDateField: 'startDate',
      timezone: 'America/Sao_Paulo',
      steps: { minute: 15 },
    },
  },
];
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `format` | `string` | `dd/MM/yyyy HH:mm` | Kendo/CLDR display format |
| `steps` | `{ hour?, minute?, second? }` | — | Time selector increments |
| Other props | | | Same as `datepicker` |

### Value contract

- **Without `timezone`**, the model holds a local `Date` after the first user change.
- **With `timezone`**, the model holds an ISO 8601 UTC string and the picker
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

## License

MIT
