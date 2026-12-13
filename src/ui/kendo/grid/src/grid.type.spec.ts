import { FormArray, FormGroup } from '@angular/forms';
import { KendoGridComponent } from './grid.type';

function createGrid() {
  const component = new KendoGridComponent();
  const formControl = new FormArray([new FormGroup({})]);
  component.field = {
    formControl,
    model: [{ a: 1 }],
    props: {},
  } as any;
  component.grid = {
    editRow: jest.fn(),
    closeRow: jest.fn(),
  } as any;
  return { component, formControl };
}

describe('KendoGridComponent', () => {
  it('keeps array fields at fixed indices for Formly v11', () => {
    expect(new KendoGridComponent().defaultOptions.props.trackByIndex).toBe(
      true,
    );
  });

  it('enters edit mode and puts every row in edit state', () => {
    const { component, formControl } = createGrid();

    component.onEdit();

    expect(component.grid.editRow).toHaveBeenCalledWith(
      0,
      formControl.controls[0],
    );
    expect(formControl.enabled).toBe(true);
  });

  it('saves by closing rows and disabling the control', () => {
    const { component, formControl } = createGrid();

    component.onSave();

    expect(component.grid.closeRow).toHaveBeenCalledWith(0);
    expect(formControl.enabled).toBe(false);
  });
});
