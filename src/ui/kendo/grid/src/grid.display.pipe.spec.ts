import { GridDisplayPipe } from './grid.display.pipe';
import { FormlyFieldConfig } from '@ngx-formly/core';

const field = (displayExpression: string | string[]) =>
  ({ props: { displayExpression } }) as FormlyFieldConfig;

describe('GridDisplayPipe', () => {
  const pipe = new GridDisplayPipe();

  it('reads a top-level property', () => {
    expect(pipe.transform({ name: 'x' }, field('name'))).toBe('x');
  });

  it('reads a nested path', () => {
    expect(pipe.transform({ a: { b: 'y' } }, field(['a', 'b']))).toBe('y');
  });

  it('returns an empty string when the path is missing', () => {
    expect(pipe.transform({ a: {} }, field(['a', 'b']))).toBe('');
  });
});
