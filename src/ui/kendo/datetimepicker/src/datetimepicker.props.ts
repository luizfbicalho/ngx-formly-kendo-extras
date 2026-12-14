import type { Type } from '@angular/core';
import type { FormlyFieldConfig } from '@ngx-formly/core';
import type { FormlyFieldProps } from '@ngx-formly/kendo/form-field';
import type { FormlyFieldDateTimePicker } from './datetimepicker.type';

/** Dias da semana do Kendo (`Day`): 0 = domingo … 6 = sábado. */
export type DisabledWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface FormlyDateTimePickerProps extends FormlyFieldProps {
  /** Formato de exibição data+hora. Default: 'dd/MM/yyyy HH:mm'. */
  format?: string;
  /** Data/hora mínima estática, no espaço de exibição. */
  minDate?: Date | null;
  /** Data/hora máxima estática, no espaço de exibição. */
  maxDate?: Date | null;
  /** Chave/caminho de outro campo do form raiz cujo valor define o mínimo. */
  minDateField?: string;
  /** Chave/caminho de outro campo do form raiz cujo valor define o máximo. */
  maxDateField?: string;
  /** Fuso IANA, ex. 'America/Sao_Paulo'. Quando definido, o model é ISO UTC. */
  timezone?: string;
  /** Botão de limpar do Kendo. Default: false. */
  clearButton?: boolean;
  /** Datas bloqueadas: predicado, datas específicas ou dias da semana (0..6). */
  disabledDates?: ((date: Date) => boolean) | Date[] | DisabledWeekday[];
  /** Tamanho visual do Kendo. */
  size?: 'small' | 'medium' | 'large';
  /** Arredondamento visual do Kendo. */
  rounded?: 'small' | 'medium' | 'large' | 'full' | 'none';
  /** Modo de preenchimento visual do Kendo. */
  fillMode?: 'solid' | 'flat' | 'outline';
  /** Incremento dos seletores de hora/minuto/segundo. */
  steps?: { hour?: number; minute?: number; second?: number };
}

export interface FormlyDateTimePickerFieldConfig extends FormlyFieldConfig<FormlyDateTimePickerProps> {
  type: 'datetimepicker' | Type<FormlyFieldDateTimePicker>;
}
