import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { FormlyFieldDateTimePicker } from './datetimepicker.type';
import { FormlyDateTimePickerProps } from './datetimepicker.props';

function setup(props: Partial<FormlyDateTimePickerProps> = {}, model: any = null, root?: FormGroup) {
  const component = new FormlyFieldDateTimePicker();
  const form = root ?? new FormGroup({});
  const formControl = new FormControl(model);
  if (!root) {
    form.addControl('value', formControl);
  }
  component.field = {
    key: 'value',
    formControl,
    props: { format: 'dd/MM/yyyy HH:mm', ...props },
    form,
    options: {},
  } as any;

  return { component, formControl, form };
}

describe('FormlyFieldDateTimePicker', () => {
  it('defaults to the dd/MM/yyyy HH:mm format', () => {
    expect(new FormlyFieldDateTimePicker().defaultOptions.props.format).toBe('dd/MM/yyyy HH:mm');
  });

  it('writes the full instant with timezone', () => {
    const { component, formControl } = setup({ timezone: 'America/Sao_Paulo' });
    component.ngOnInit();
    component.viewControl.setValue(new Date(2026, 11, 14, 14, 30));
    expect(formControl.value).toBe('2026-12-14T17:30:00.000Z');
  });

  it('shows the zone wall clock including hours', () => {
    const { component } = setup({ timezone: 'America/Sao_Paulo' }, '2026-12-14T17:30:00.000Z');
    component.ngOnInit();
    const view = component.viewControl.value;
    expect([view.getFullYear(), view.getMonth() + 1, view.getDate(), view.getHours(), view.getMinutes()]).toEqual([
      2026, 12, 14, 14, 30,
    ]);
  });

  it('compares bounds by instant for datetime', () => {
    const form = new FormGroup({ start: new FormControl('2026-12-14T12:00:00.000Z') });
    const { component, formControl } = setup(
      { minDateField: 'start', timezone: 'America/Sao_Paulo' },
      '2026-12-14T11:00:00.000Z',
      form,
    );
    component.ngOnInit();
    expect(formControl.hasError('minDate')).toBe(true);
  });

  it('writes a local Date unchanged without timezone', () => {
    const { component, formControl } = setup();
    component.ngOnInit();
    const picked = new Date(2026, 11, 14, 14, 30);
    component.viewControl.setValue(picked);
    expect(formControl.value).toEqual(picked);
  });

  it('does not rewrite the initial model', () => {
    const initial = new Date('2026-12-14T17:30:00.000Z');
    const { component, formControl } = setup({ timezone: 'America/Sao_Paulo' }, initial);
    component.ngOnInit();
    expect(formControl.value).toBe(initial);
  });

  it('clears the bound and the error when the referenced value becomes null', () => {
    const form = new FormGroup({ start: new FormControl('2026-12-14T12:00:00.000Z') });
    const { component, formControl } = setup({ minDateField: 'start' }, '2026-12-14T11:00:00.000Z', form);
    component.ngOnInit();
    expect(formControl.hasError('minDate')).toBe(true);
    form.get('start').setValue(null);
    expect(component.minView).toBeNull();
    expect(formControl.hasError('minDate')).toBe(false);
  });

  it('mirrors required onto the view control', () => {
    const { component } = setup({ required: true });
    component.ngOnInit();
    expect(component.viewControl.hasError('required')).toBe(true);
  });

  it('mirrors the disabled state', () => {
    const { component, formControl } = setup();
    component.ngOnInit();
    formControl.disable();
    expect(component.viewControl.disabled).toBe(true);
    formControl.enable();
    expect(component.viewControl.disabled).toBe(false);
  });

  it('stops reacting and removes validators on destroy', () => {
    const form = new FormGroup({ start: new FormControl('2026-12-14T12:00:00.000Z') });
    const { component, formControl } = setup({ minDateField: 'start' }, '2026-12-14T11:00:00.000Z', form);
    component.ngOnInit();
    component.ngOnDestroy();
    form.get('start').setValue('2026-12-14T20:00:00.000Z');
    expect(component.minView).toEqual(new Date('2026-12-14T12:00:00.000Z'));
    formControl.setValue('2026-12-14T01:00:00.000Z');
    expect(formControl.hasError('minDate')).toBe(false);
  });

  it('does not override a consumer minDate validator', () => {
    const { component, formControl } = setup({ minDate: new Date('2026-12-14T12:00:00.000Z') });
    (component.field as any).validators = { minDate: () => null };
    component.ngOnInit();
    formControl.setValue('2026-12-14T01:00:00.000Z');
    expect(formControl.hasError('minDate')).toBe(false);
  });

  it('throws for an invalid timezone', () => {
    const { component } = setup({ timezone: 'Mars/Olympus' });
    expect(() => component.ngOnInit()).toThrow(/Invalid timezone/);
  });

  it('resolves dotted paths from the root form of a nested field', () => {
    const rootForm = new FormGroup({
      order: new FormGroup({ createdAt: new FormControl('2026-12-14T12:00:00.000Z') }),
    });
    const rootField: any = { form: rootForm };
    const groupField: any = { parent: rootField, formControl: rootForm.get('order') };
    const component = new FormlyFieldDateTimePicker();
    component.field = {
      key: 'delivery',
      parent: groupField,
      formControl: new FormControl('2026-12-14T13:00:00.000Z'),
      props: { format: 'dd/MM/yyyy HH:mm', minDateField: 'order.createdAt' },
      options: {},
    } as any;
    component.ngOnInit();
    expect(component.minView).toEqual(new Date('2026-12-14T12:00:00.000Z'));
  });

  it('accepts a FormArray index in the referenced path', () => {
    const form = new FormGroup({
      items: new FormArray([new FormGroup({ start: new FormControl(new Date(2026, 11, 5)) })]),
    });
    const { component } = setup({ minDateField: 'items.0.start' }, null, form);
    component.ngOnInit();
    expect(component.minView).toEqual(new Date(2026, 11, 5));
  });
});
