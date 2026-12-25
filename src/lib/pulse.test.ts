import { afterEach, describe, expect, it, vi } from 'vitest';
import { deviceOf, readEvent } from '../pages/api/event';
import { pieceFromPath, pulse, sourceOf } from './pulse';

describe('which piece a page belongs to', () => {
  it('knows piece pages and ignores the rest', () => {
    expect(pieceFromPath('/live-wallpapers/still-water/')).toBe('still-water');
    expect(pieceFromPath('/live/still-water/')).toBe('still-water');
    expect(pieceFromPath('/betta-wallpapers/black-orchid/')).toBe('black-orchid');
    expect(pieceFromPath('/daily/silent-chorus-12/')).toBe('daily/silent-chorus-12');
    expect(pieceFromPath('/daily/live/silent-chorus-12/')).toBe('daily/silent-chorus-12');
    for (const p of ['/', '/daily/', '/daily/gems/', '/live-wallpapers/', '/about/']) expect(pieceFromPath(p)).toBeNull();
  });
});

describe('where a visit came from', () => {
  it('reduces it to one word', () => {
    const host = 'pixelatmos.com';
    expect(sourceOf('?utm_source=tiktok', 'https://www.google.com/', host)).toBe('tiktok');
    expect(sourceOf('', 'https://www.google.com/search?q=private', host)).toBe('google');
    expect(sourceOf('', 'https://chatgpt.com/', host)).toBe('ai');
    expect(sourceOf('', 'https://www.pixelatmos.com/x', host)).toBe('internal');
    expect(sourceOf('', '', host)).toBe('direct');
    expect(sourceOf('', 'https://someone.example/', host)).toBe('other');
  });
});

describe('what the server accepts', () => {
  it('takes known pieces and actions only', () => {
    expect(readEvent('{"piece":"still-water","action":"view","source":"tiktok"}')).toEqual({ piece: 'still-water', action: 'view', source: 'tiktok' });
    expect(readEvent('{"piece":"daily/silent-chorus-12","action":"clip","source":"<x>"}')?.source).toBe('other');
    for (const bad of ['', 'x', '{"piece":"nope","action":"view"}', '{"piece":"still-water","action":"drop"}', `{"piece":"still-water","action":"view","source":"${'a'.repeat(400)}"}`]) expect(readEvent(bad)).toBeNull();
  });

  it('tells phones, tablets and computers apart', () => {
    expect(deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148')).toBe('phone');
    expect(deviceOf('Mozilla/5.0 (Linux; Android 14; SM-X700) Safari/537.36')).toBe('tablet');
    expect(deviceOf('Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36')).toBe('phone');
    expect(deviceOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('computer');
  });
});

describe('pulse', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('stays silent outside the real site', () => {
    const sendBeacon = vi.fn();
    vi.stubGlobal('navigator', { sendBeacon });
    pulse('still-water', 'view');
    expect(sendBeacon).not.toHaveBeenCalled();
  });
});
