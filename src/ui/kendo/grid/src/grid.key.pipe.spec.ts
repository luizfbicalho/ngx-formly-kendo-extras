import { GridKeyPipe } from './grid.key.pipe';

describe('GridKeyPipe', () => {
  const pipe = new GridKeyPipe();

  it('joins composite keys with commas', () => {
    expect(pipe.transform(['a', 'b'])).toBe('a,b');
  });

  it('stringifies scalar keys', () => {
    expect(pipe.transform(3)).toBe('3');
  });
});
