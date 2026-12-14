import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { FormlyField, FormlyModule } from '@ngx-formly/core';
import { DateTimePickerComponent } from '@progress/kendo-angular-dateinputs';
import { FormlyDateTimePickerModule } from './datetimepicker.module';
import { FormlyFieldDateTimePicker } from './datetimepicker.type';

if (!(globalThis as any).ResizeObserver) {
  (globalThis as any).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

describe('FormlyFieldDateTimePicker template', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FormlyModule.forRoot(), FormlyDateTimePickerModule],
      providers: [{ provide: FormlyField, useValue: { attachLocalField: jest.fn() } }],
    });
  });

  it('passes format, steps and clearButton to Kendo', () => {
    const fixture = TestBed.createComponent(FormlyFieldDateTimePicker);
    fixture.componentInstance.field = {
      key: 'dateTime',
      formControl: new FormControl(null),
      props: { format: 'dd/MM/yyyy HH:mm', steps: { minute: 15 }, clearButton: true },
      form: new FormGroup({}),
      options: {},
    } as any;
    fixture.detectChanges();

    const picker = fixture.debugElement.query(By.directive(DateTimePickerComponent))
      .componentInstance as DateTimePickerComponent;
    expect(picker.format).toBe('dd/MM/yyyy HH:mm');
    expect(picker.steps).toEqual({ minute: 15 });
    expect(picker.clearButton).toBe(true);
  });
});
