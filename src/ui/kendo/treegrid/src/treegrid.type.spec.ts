import { KendoTreeGridComponent } from './treegrid.type';

describe('KendoTreeGridComponent', () => {
  it('keeps array fields at fixed indices for Formly v11', () => {
    expect(
      new KendoTreeGridComponent().defaultOptions.props.trackByIndex,
    ).toBe(true);
  });
});
