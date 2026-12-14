import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { FormlyModule } from '@ngx-formly/core';
import { DateTimePickerModule } from '@progress/kendo-angular-dateinputs';

import { FormlyFormFieldModule } from '@ngx-formly/kendo/form-field';
import { FormlyFieldDateTimePicker } from './datetimepicker.type';

@NgModule({
  declarations: [FormlyFieldDateTimePicker],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DateTimePickerModule,
    FormlyFormFieldModule,
    FormlyModule.forChild({
      types: [
        {
          name: 'datetimepicker',
          component: FormlyFieldDateTimePicker,
          wrappers: ['form-field'],
        },
      ],
    }),
  ],
})
export class FormlyDateTimePickerModule {}
