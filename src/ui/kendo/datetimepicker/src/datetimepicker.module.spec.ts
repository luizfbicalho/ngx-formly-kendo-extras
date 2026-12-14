import { TestBed } from '@angular/core/testing';
import { FormlyConfig, FormlyFormBuilder, FormlyModule } from '@ngx-formly/core';
import { FormlyDateTimePickerModule } from './datetimepicker.module';
import { FormlyFieldDateTimePicker } from './datetimepicker.type';

describe('FormlyDateTimePickerModule', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [FormlyModule.forRoot(), FormlyDateTimePickerModule],
    }),
  );

  it('registers datetimepicker with the form-field wrapper', () => {
    TestBed.inject(FormlyFormBuilder);
    const type = TestBed.inject(FormlyConfig).getType('datetimepicker');
    expect(type.component).toBe(FormlyFieldDateTimePicker);
    expect(type.wrappers).toEqual(['form-field']);
  });
});
