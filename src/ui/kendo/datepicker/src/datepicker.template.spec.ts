import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { FormlyField, FormlyModule } from '@ngx-formly/core';
import { DatePickerComponent } from '@progress/kendo-angular-dateinputs';
import { FormlyDatePickerModule } from './datepicker.module';
import { FormlyFieldDatePicker } from './datepicker.type';

if (!(globalThis as any).ResizeObserver) {
  (globalThis as any).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

describe('FormlyFieldDatePicker template', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FormlyModule.forRoot(), FormlyDatePickerModule],
      providers: [{ provide: FormlyField, useValue: { attachLocalField: jest.fn() } }],
    });
  });

  it('passes format, disabledDates and clearButton to Kendo', () => {
    const fixture = TestBed.createComponent(FormlyFieldDatePicker);
    fixture.componentInstance.field = {
      key: 'date',
      formControl: new FormControl(null),
      props: { format: 'yyyy-MM-dd', disabledDates: [0, 6], clearButton: true },
      form: new FormGroup({}),
      options: {},
    } as any;
    fixture.detectChanges();

    const picker = fixture.debugElement.query(By.directive(DatePickerComponent))
      .componentInstance as DatePickerComponent;
    expect(picker.format).toBe('yyyy-MM-dd');
    expect(picker.disabledDates).toEqual([0, 6]);
    expect(picker.clearButton).toBe(true);
  });
});
