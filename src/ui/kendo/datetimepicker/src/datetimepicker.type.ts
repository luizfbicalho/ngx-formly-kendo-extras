import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DoCheck,
  inject,
  isDevMode,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { FieldTypeConfig } from '@ngx-formly/core';
import { FieldType } from '@ngx-formly/kendo/form-field';
import { Subscription, startWith } from 'rxjs';

import type { DateInputParts } from './date-input.util';
import { assertValidTimeZone, coerceToDate, toDisplayDate, wallClockToUtc } from './date-input.util';
import type { FormlyDateTimePickerProps } from './datetimepicker.props';

@Component({
  selector: 'formly-field-kendo-datetimepicker',
  standalone: false,
  template: `
    <kendo-datetimepicker
      [formControl]="viewControl"
      [formlyAttributes]="field"
      [focusableId]="id"
      [id]="id + '-container'"
      [format]="props.format"
      [min]="kendoMin"
      [max]="kendoMax"
      [steps]="props.steps"
      [clearButton]="props.clearButton"
      [placeholder]="props.placeholder"
      [size]="props.size"
      [rounded]="props.rounded"
      [fillMode]="props.fillMode"
      [readonly]="!!props.readonly"
      [disabledDates]="props.disabledDates"
      (blur)="onBlur()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlyFieldDateTimePicker
  extends FieldType<FieldTypeConfig<FormlyDateTimePickerProps>>
  implements OnInit, DoCheck, OnDestroy
{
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

  readonly viewControl = new FormControl<Date | null>(null);
  minView: Date | null = null;
  maxView: Date | null = null;
  kendoMin: Date | null = null;
  kendoMax: Date | null = null;

  private readonly subscriptions = new Subscription();
  private viewValidators: ValidatorFn[] = [];
  private readonly minRangeValidator: ValidatorFn = (control) => {
    const view = this.toView(control.value);
    if (!view || !this.minView || view.getTime() >= this.minView.getTime()) {
      return null;
    }

    return { minDate: { min: this.minView } };
  };
  private readonly maxRangeValidator: ValidatorFn = (control) => {
    const view = this.toView(control.value);
    if (!view || !this.maxView || view.getTime() <= this.maxView.getTime()) {
      return null;
    }

    return { maxDate: { max: this.maxView } };
  };
  private readonly viewRangeValidator: ValidatorFn = (control) => {
    const view = coerceToDate(control.value);
    if (!view) {
      return null;
    }
    if (this.minView && view.getTime() < this.minView.getTime()) {
      return { minDate: { min: this.minView } };
    }
    if (this.maxView && view.getTime() > this.maxView.getTime()) {
      return { maxDate: { max: this.maxView } };
    }

    return null;
  };

  private syncing = false;
  private referencedMin: Date | null = null;
  private referencedMax: Date | null = null;
  private addedMinValidator = false;
  private addedMaxValidator = false;
  private lastRequired: boolean | undefined;
  private lastMinDate: Date | null | undefined;
  private lastMaxDate: Date | null | undefined;

  private readonly cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    if (this.props.timezone != null) {
      assertValidTimeZone(this.props.timezone, this.field.key);
    }

    const initialView = this.toView(this.formControl.value);
    this.warnIfInvalid(this.formControl.value, initialView);
    this.viewControl.setValue(initialView, { emitEvent: false });
    this.subscriptions.add(this.viewControl.valueChanges.subscribe((value) => this.writeModel(value)));
    this.subscriptions.add(this.formControl.valueChanges.subscribe((value) => this.writeView(value)));

    this.bindReferencedField(this.props.minDateField, 'min');
    this.bindReferencedField(this.props.maxDateField, 'max');

    this.addRangeValidators();
    this.refreshViewValidators();
    this.subscriptions.add(this.formControl.statusChanges.subscribe(() => this.syncDisabled()));
    this.syncDisabled();
    this.recomputeBounds();

    this.lastRequired = this.props.required;
    this.lastMinDate = this.props.minDate;
    this.lastMaxDate = this.props.maxDate;
  }

  ngDoCheck(): void {
    if (this.props.required !== this.lastRequired) {
      this.lastRequired = this.props.required;
      this.refreshViewValidators();
    }

    if (this.props.minDate !== this.lastMinDate || this.props.maxDate !== this.lastMaxDate) {
      this.lastMinDate = this.props.minDate;
      this.lastMaxDate = this.props.maxDate;
      this.recomputeBounds();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    if (this.viewValidators.length) {
      this.viewControl.removeValidators(this.viewValidators);
    }
    // O Formly 11 cria e destrói uma instância do tipo para resolver os
    // metadados (`resolveFieldTypeRef`) antes de setar o `field`; nesse caso
    // não existe `formControl` e nenhum validador foi adicionado.
    if (this.formControl) {
      if (this.addedMinValidator) {
        this.formControl.removeValidators(this.minRangeValidator);
      }
      if (this.addedMaxValidator) {
        this.formControl.removeValidators(this.maxRangeValidator);
      }
      this.formControl.updateValueAndValidity({ emitEvent: false });
    }
  }

  onBlur(): void {
    this.formControl.markAsTouched();
    this.viewControl.markAsTouched();
  }

  private toView(value: unknown): Date | null {
    return toDisplayDate(value, this.props.timezone, false);
  }

  private toModel(view: Date | null): Date | string | null {
    if (!view) {
      return null;
    }

    if (this.props.timezone == null) {
      return new Date(view.getTime());
    }

    const parts: DateInputParts = {
      year: view.getFullYear(),
      month: view.getMonth() + 1,
      day: view.getDate(),
      hour: view.getHours(),
      minute: view.getMinutes(),
      second: view.getSeconds(),
      millisecond: view.getMilliseconds(),
    };

    return wallClockToUtc(parts, this.props.timezone).toISOString();
  }

  private writeModel(view: Date | null): void {
    if (this.syncing) {
      return;
    }

    this.syncing = true;
    this.formControl.setValue(this.toModel(view), { emitModelToViewChange: false });
    this.syncing = false;
  }

  private writeView(value: unknown): void {
    if (this.syncing) {
      return;
    }

    const view = this.toView(value);
    this.warnIfInvalid(value, view);
    this.syncing = true;
    this.viewControl.setValue(view, { emitEvent: false });
    this.syncing = false;
  }

  private warnIfInvalid(value: unknown, view: Date | null): void {
    if (value != null && value !== '' && view == null && isDevMode()) {
      console.warn(`[ngx-formly-kendo-extras] Invalid value for field "${this.field.key}": ${String(value)}`);
    }
  }

  private resolveRootForm(): FormGroup | null {
    let root = this.field as any;
    while (root.parent) {
      root = root.parent;
    }

    const form = root.form ?? root.formControl;
    return form instanceof FormGroup ? form : null;
  }

  private bindReferencedField(path: string | undefined, kind: 'min' | 'max'): void {
    if (!path) {
      return;
    }

    const control = this.resolveRootForm()?.get(path);
    if (!control) {
      if (isDevMode()) {
        console.warn(`[ngx-formly-kendo-extras] Cannot find referenced field "${path}" on field "${this.field.key}".`);
      }
      return;
    }

    this.subscriptions.add(
      control.valueChanges.pipe(startWith(control.value)).subscribe((value) => {
        const view = this.toView(value);
        if (kind === 'min') {
          this.referencedMin = view;
        } else {
          this.referencedMax = view;
        }
        this.recomputeBounds();
      }),
    );
  }

  private addRangeValidators(): void {
    const validators = this.field.validators as Record<string, unknown> | undefined;
    if (!validators?.['minDate']) {
      this.formControl.addValidators(this.minRangeValidator);
      this.addedMinValidator = true;
    }
    if (!validators?.['maxDate']) {
      this.formControl.addValidators(this.maxRangeValidator);
      this.addedMaxValidator = true;
    }
    this.formControl.updateValueAndValidity({ emitEvent: false });
  }

  private refreshViewValidators(): void {
    if (this.viewValidators.length) {
      this.viewControl.removeValidators(this.viewValidators);
    }
    const validators: ValidatorFn[] = [this.viewRangeValidator];
    if (this.props.required) {
      validators.unshift(Validators.required);
    }
    this.viewValidators = validators;
    this.viewControl.addValidators(validators);
    this.viewControl.updateValueAndValidity({ emitEvent: false });
  }

  private syncDisabled(): void {
    if (this.formControl.disabled && this.viewControl.enabled) {
      this.viewControl.disable({ emitEvent: false });
    } else if (!this.formControl.disabled && this.viewControl.disabled) {
      this.viewControl.enable({ emitEvent: false });
    }
  }

  private recomputeBounds(): void {
    const staticMin = this.toStaticBound(this.props.minDate);
    const staticMax = this.toStaticBound(this.props.maxDate);
    this.minView = laterDate(staticMin, this.referencedMin);
    this.maxView = earlierDate(staticMax, this.referencedMax);

    const contradictory = !!this.minView && !!this.maxView && this.minView.getTime() > this.maxView.getTime();
    this.kendoMin = this.minView;
    this.kendoMax = contradictory ? null : this.maxView;

    if (contradictory && isDevMode()) {
      console.warn(`[ngx-formly-kendo-extras] minDate is after maxDate on field "${this.field.key}".`);
    }

    this.formControl.updateValueAndValidity({ emitEvent: false });
    this.viewControl.updateValueAndValidity({ emitEvent: false });
    this.cdr.markForCheck();
  }

  private toStaticBound(value: Date | null | undefined): Date | null {
    return coerceToDate(value);
  }
}

function laterDate(a: Date | null, b: Date | null): Date | null {
  if (!a) {
    return b;
  }
  if (!b) {
    return a;
  }

  return a.getTime() >= b.getTime() ? a : b;
}

function earlierDate(a: Date | null, b: Date | null): Date | null {
  if (!a) {
    return b;
  }
  if (!b) {
    return a;
  }

  return a.getTime() <= b.getTime() ? a : b;
}
