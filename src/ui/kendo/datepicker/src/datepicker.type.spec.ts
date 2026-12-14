import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { FormlyFieldDatePicker } from './datepicker.type';
import { FormlyDatePickerProps } from './datepicker.props';

function setup(props: Partial<FormlyDatePickerProps> = {}, model: any = null, root?: FormGroup) {
  const component = new FormlyFieldDatePicker();
  const form = root ?? new FormGroup({});
  const formControl = new FormControl(model);
  if (!root) {
    form.addControl('value', formControl);
  }
  component.field = {
    key: 'value',
    formControl,
    props: { format: 'dd/MM/yyyy', ...props },
    form,
    options: {},
  } as any;

  return { component, formControl, form };
}

describe('FormlyFieldDatePicker', () => {
  it('defaults to the dd/MM/yyyy format', () => {
    expect(new FormlyFieldDatePicker().defaultOptions.props.format).toBe('dd/MM/yyyy');
  });

  it('writes a local Date unchanged without timezone', () => {
    const { component, formControl } = setup();
    component.ngOnInit();
    const picked = new Date(2026, 11, 14);
    component.viewControl.setValue(picked);
    expect(formControl.value).toEqual(picked);
  });

  it('shows an ISO UTC model as the zone wall clock', () => {
    const { component } = setup({ timezone: 'America/Sao_Paulo' }, '2026-12-14T17:30:00.000Z');
    component.ngOnInit();
    const view = component.viewControl.value;
    expect([view.getFullYear(), view.getMonth() + 1, view.getDate(), view.getHours()]).toEqual([2026, 12, 14, 0]);
  });

  it('writes ISO UTC for a picked date with timezone', () => {
    const { component, formControl } = setup({ timezone: 'America/Sao_Paulo' });
    component.ngOnInit();
    component.viewControl.setValue(new Date(2026, 11, 14));
    expect(formControl.value).toBe('2026-12-14T03:00:00.000Z');
  });

  it('does not rewrite the initial model', () => {
    const initial = new Date('2026-12-14T17:30:00.000Z');
    const { component, formControl } = setup({ timezone: 'America/Sao_Paulo' }, initial);
    component.ngOnInit();
    expect(formControl.value).toBe(initial);
  });

  it('updates the bound when the referenced field changes and flags out-of-range values', () => {
    const form = new FormGroup({ start: new FormControl(new Date(2026, 11, 10)) });
    const { component, formControl } = setup({ minDateField: 'start' }, new Date(2026, 11, 9), form);
    component.ngOnInit();
    expect(formControl.hasError('minDate')).toBe(true);

    form.get('start').setValue(new Date(2026, 11, 8));
    expect(component.minView).toEqual(new Date(2026, 11, 8));
    expect(formControl.hasError('minDate')).toBe(false);
  });

  it('resolves dotted paths from the root form of a nested field', () => {
    const rootForm = new FormGroup({ order: new FormGroup({ createdAt: new FormControl(new Date(2026, 11, 1)) }) });
    const rootField: any = { form: rootForm };
    const groupField: any = { parent: rootField, formControl: rootForm.get('order') };
    const component = new FormlyFieldDatePicker();
    component.field = {
      key: 'delivery',
      parent: groupField,
      formControl: new FormControl(new Date(2026, 11, 2)),
      props: { format: 'dd/MM/yyyy', minDateField: 'order.createdAt' },
      options: {},
    } as any;
    component.ngOnInit();
    expect(component.minView).toEqual(new Date(2026, 11, 1));
  });

  it('accepts a FormArray index in the referenced path', () => {
    const form = new FormGroup({
      items: new FormArray([new FormGroup({ start: new FormControl(new Date(2026, 11, 5)) })]),
    });
    const { component } = setup({ minDateField: 'items.0.start' }, null, form);
    component.ngOnInit();
    expect(component.minView).toEqual(new Date(2026, 11, 5));
  });

  it('clears the bound and the error when the referenced value becomes null', () => {
    const form = new FormGroup({ start: new FormControl(new Date(2026, 11, 10)) });
    const { component, formControl } = setup({ minDateField: 'start' }, new Date(2026, 11, 9), form);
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
    const form = new FormGroup({ start: new FormControl(new Date(2026, 11, 10)) });
    const { component, formControl } = setup({ minDateField: 'start' }, new Date(2026, 11, 9), form);
    component.ngOnInit();
    component.ngOnDestroy();
    form.get('start').setValue(new Date(2026, 11, 20));
    expect(component.minView).toEqual(new Date(2026, 11, 10));
    formControl.setValue(new Date(2026, 11, 1));
    expect(formControl.hasError('minDate')).toBe(false);
  });

  it('does not override a consumer minDate validator', () => {
    const { component, formControl } = setup({ minDate: new Date(2026, 11, 10) });
    (component.field as any).validators = { minDate: () => null };
    component.ngOnInit();
    formControl.setValue(new Date(2026, 11, 1));
    expect(formControl.hasError('minDate')).toBe(false);
  });

  it('throws for an invalid timezone', () => {
    const { component } = setup({ timezone: 'Mars/Olympus' });
    expect(() => component.ngOnInit()).toThrow(/Invalid timezone/);
  });
});
