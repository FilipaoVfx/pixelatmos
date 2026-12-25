import { pulse, type Action } from './pulse';

/**
 * Counts product actions in Microsoft Clarity, and in our own anonymous totals.
 *
 * Clarity only loads after the visitor accepts analytics (see AppLayout), so
 * without consent Clarity gets nothing. The totals carry no identifier (see pulse.ts). Names are fixed here on purpose: never
 * pass anything a visitor typed or uploaded.
 */
export type TrackEvent =
  | 'auroglyph_open'
  | 'auroglyph_name'
  | 'auroglyph_camera'
  | 'auroglyph_file'
  | 'auroglyph_record'
  | 'auroglyph_share'
  | 'auroglyph_save_clip'
  | 'auroglyph_save_wallpaper'
  | 'betta_name'
  | 'betta_fullscreen'
  | 'betta_copy_link'
  | 'betta_still'
  | 'betta_loop'
  | 'live_fullscreen'
  | 'live_copy_link'
  | 'live_still'
  | 'live_clip'
  | 'projector_start'
  | 'projector_fit';

/** The same actions as the totals name them. */
const TOTALS: Partial<Record<TrackEvent, Action>> = {
  auroglyph_name: 'name', auroglyph_camera: 'camera', auroglyph_file: 'upload', auroglyph_record: 'record',
  auroglyph_share: 'share', auroglyph_save_clip: 'clip', auroglyph_save_wallpaper: 'still',
  betta_name: 'name', betta_fullscreen: 'fullscreen', betta_copy_link: 'copy', betta_still: 'still', betta_loop: 'clip',
  live_fullscreen: 'fullscreen', live_copy_link: 'copy', live_still: 'still', live_clip: 'clip',
  projector_start: 'projector',
};

type Clarity = (method: 'event', name: string) => void;

/** `piece` is the slug of the piece it happened to; Auroglyph is its own piece. */
export function track(event: TrackEvent, piece = event.startsWith('auroglyph') ? 'auroglyph' : ''): void {
  const action = TOTALS[event];
  if (action && piece) pulse(piece, action);
  try {
    (window as Window & { clarity?: Clarity }).clarity?.('event', event);
  } catch {
    // Analytics must never break the tool.
  }
}
