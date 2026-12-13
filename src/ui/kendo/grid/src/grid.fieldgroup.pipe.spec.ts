import { GridFieldGroupPipe } from './grid.fieldgroup.pipe';
import { FormlyFieldConfig } from '@ngx-formly/core';

describe('GridFieldGroupPipe', () => {
  const pipe = new GridFieldGroupPipe();

  it('returns fieldGroup from an object fieldArray', () => {
    const field = {
      fieldArray: { fieldGroup: [{ key: 'a' }] },
    } as FormlyFieldConfig;
    expect(pipe.transform(field)).toEqual([{ key: 'a' }]);
  });

  it('calls a function fieldArray', () => {
    const fieldArray = jest.fn().mockReturnValue({ fieldGroup: [{ key: 'b' }] });
    const field = { fieldArray } as unknown as FormlyFieldConfig;
    expect(pipe.transform(field)).toEqual([{ key: 'b' }]);
    expect(fieldArray).toHaveBeenCalledWith(field);
  });

  it('returns an empty array when fieldArray is absent', () => {
    expect(pipe.transform({} as FormlyFieldConfig)).toEqual([]);
  });
});
