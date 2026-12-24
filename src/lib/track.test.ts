import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from './track';

const w = window as unknown as { clarity?: unknown };

describe('track', () => {
  afterEach(() => { delete w.clarity; });

  it('does nothing until the visitor has accepted analytics', () => {
    expect(() => track('auroglyph_open')).not.toThrow();
  });

  it('sends the event name and nothing else', () => {
    const clarity = vi.fn();
    w.clarity = clarity;
    track('auroglyph_record');
    expect(clarity.mock.calls).toEqual([['event', 'auroglyph_record']]);
  });

  it('never lets an analytics failure reach the tool', () => {
    w.clarity = () => { throw new Error('blocked'); };
    expect(() => track('auroglyph_share')).not.toThrow();
  });
});
