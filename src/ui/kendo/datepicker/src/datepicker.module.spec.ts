import { TestBed } from '@angular/core/testing';
import { FormlyConfig, FormlyFormBuilder, FormlyModule } from '@ngx-formly/core';
import { FormlyDatePickerModule } from './datepicker.module';
import { FormlyFieldDatePicker } from './datepicker.type';

describe('FormlyDatePickerModule', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [FormlyModule.forRoot(), FormlyDatePickerModule],
    }),
  );

  it('registers datepicker with the form-field wrapper', () => {
    TestBed.inject(FormlyFormBuilder);
    const type = TestBed.inject(FormlyConfig).getType('datepicker');
    expect(type.component).toBe(FormlyFieldDatePicker);
    expect(type.wrappers).toEqual(['form-field']);
  });
});
