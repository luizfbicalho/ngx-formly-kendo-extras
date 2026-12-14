import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { FormlyModule } from '@ngx-formly/core';
import { DatePickerModule } from '@progress/kendo-angular-dateinputs';

import { FormlyFormFieldModule } from '@ngx-formly/kendo/form-field';
import { FormlyFieldDatePicker } from './datepicker.type';

@NgModule({
  declarations: [FormlyFieldDatePicker],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DatePickerModule,
    FormlyFormFieldModule,
    FormlyModule.forChild({
      types: [
        {
          name: 'datepicker',
          component: FormlyFieldDatePicker,
          wrappers: ['form-field'],
        },
      ],
    }),
  ],
})
export class FormlyDatePickerModule {}
