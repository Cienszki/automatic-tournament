// Whether a visitor's browser plays a hero video or shows its poster. Apart from hero-video.ts, whose checks and
// words are the admin editor's: Start loads this file alone.

export interface PlaybackEnvironment {
  prefersReducedMotion: boolean;
  saveData?: boolean;
  /** NetworkInformation.effectiveType: 'slow-2g' | '2g' | '3g' | '4g' */
  effectiveType?: string;
}

/**
 * Whether to play the video or fall back to the static poster. Reduced-motion
 * users get the poster (a looping background is exactly what that setting asks
 * to avoid), as do data-saver and 2G connections, where a multi-MB file would
 * cost real money.
 */
export function shouldPlayHeroVideo(env: PlaybackEnvironment): boolean {
  if (env.prefersReducedMotion) return false;
  if (env.saveData) return false;
  if (env.effectiveType === 'slow-2g' || env.effectiveType === '2g') return false;
  return true;
}

/** Reads the playback environment from the browser. Client-only. */
export function readPlaybackEnvironment(): PlaybackEnvironment {
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  return {
    prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    saveData: connection?.saveData,
    effectiveType: connection?.effectiveType,
  };
}
