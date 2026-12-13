import { FormArray, FormGroup } from '@angular/forms';
import { FieldArrayType } from '@ngx-formly/core';
import { KendoGridComponent } from './grid.type';

function createGrid(rowCount = 1) {
  const component = new KendoGridComponent();
  const formControl = new FormArray(
    Array.from({ length: rowCount }, () => new FormGroup({})),
  );
  component.field = {
    key: 'items',
    formControl,
    model: Array.from({ length: rowCount }, (_, i) => ({ id: i })),
    fieldGroup: Array.from({ length: rowCount }, (_, i) => ({
      key: `${i}`,
      formControl: formControl.controls[i],
    })),
    props: {},
  } as any;
  component.grid = {
    editRow: jest.fn(),
    closeRow: jest.fn(),
  } as any;
  return { component, formControl };
}

describe('KendoGridComponent', () => {
  afterEach(() => jest.restoreAllMocks());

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

  it('re-syncs Kendo with the rebuilt controls after a mid-array add', () => {
    const { component, formControl } = createGrid(3);
    const baseAdd = jest
      .spyOn(FieldArrayType.prototype, 'add')
      .mockImplementation(function (this: KendoGridComponent, i: number) {
        (this.field.formControl as FormArray).insert(i, new FormGroup({}));
        (this.field.model as any[]).splice(i, 0, { id: 99 });
      });

    component.add(1, {});

    expect(baseAdd).toHaveBeenCalledWith(1, {}, { markAsDirty: true });
    expect(component.grid.editRow).toHaveBeenCalledTimes(4);
    expect(component.grid.editRow).toHaveBeenNthCalledWith(
      1,
      0,
      formControl.controls[0],
    );
    expect(component.grid.editRow).toHaveBeenNthCalledWith(
      2,
      1,
      formControl.controls[1],
    );
    expect(component.grid.editRow).toHaveBeenNthCalledWith(
      3,
      2,
      formControl.controls[2],
    );
    expect(component.grid.editRow).toHaveBeenNthCalledWith(
      4,
      3,
      formControl.controls[3],
    );
  });

  it('re-syncs Kendo with the rebuilt controls after a mid-array remove', () => {
    const { component, formControl } = createGrid(3);
    const baseRemove = jest
      .spyOn(FieldArrayType.prototype, 'remove')
      .mockImplementation(function (this: KendoGridComponent, i: number) {
        (this.field.formControl as FormArray).removeAt(i);
        (this.field.model as any[]).splice(i, 1);
      });

    component.remove(1);

    expect(baseRemove).toHaveBeenCalledWith(1, { markAsDirty: true });
    expect(component.grid.editRow).toHaveBeenCalledTimes(2);
    expect(component.grid.editRow).toHaveBeenNthCalledWith(
      1,
      0,
      formControl.controls[0],
    );
    expect(component.grid.editRow).toHaveBeenNthCalledWith(
      2,
      1,
      formControl.controls[1],
    );
  });
});
