/**
 * Counts product actions in Microsoft Clarity.
 *
 * Clarity only loads after the visitor accepts analytics (see AppLayout), so
 * without consent this does nothing. Names are fixed here on purpose: never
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

type Clarity = (method: 'event', name: string) => void;

export function track(event: TrackEvent): void {
  try {
    (window as Window & { clarity?: Clarity }).clarity?.('event', event);
  } catch {
    // Analytics must never break the tool.
  }
}
