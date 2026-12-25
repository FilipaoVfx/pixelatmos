import { describe, expect, it } from 'vitest';
import { notesAsText, readable } from './Notes';

describe('notes', () => {
  it('names fields in plain words', () => {
    expect(readable('color_profile')).toBe('Color profile');
    expect(readable('focalPoints')).toBe('Focal points');
  });
  it('writes nested data as text and leaves out what is empty', () => {
    const text = notesAsText({ color_profile: { dominant: ['#071a33', '#c23b56'], notes: null, warm: false }, typography: {}, lighting: { type: 'soft' } });
    expect(text).toBe('Color profile\n  Dominant\n    - #071a33\n    - #c23b56\n  Warm: No\n\nLighting\n  Type: soft');
  });
});
