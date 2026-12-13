import { TreeGridKeyPipe } from './treegrid.key.pipe';

describe('TreeGridKeyPipe', () => {
  const pipe = new TreeGridKeyPipe();

  it('joins composite keys with commas', () => {
    expect(pipe.transform(['id', 'tenant'])).toBe('id,tenant');
  });

  it('stringifies scalar keys', () => {
    expect(pipe.transform('id')).toBe('id');
  });
});
