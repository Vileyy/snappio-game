import type { ThemeId } from '@/types/game';

export type MusicTrackId = 'calm' | 'cozy' | 'bright';
export type MusicMode = 'story' | 'daily' | 'endless' | 'weekly';

export const MUSIC_TRACKS: readonly MusicTrackId[] = ['calm', 'cozy', 'bright'];
const STORY_ROTATION: readonly MusicTrackId[] = ['calm', 'cozy', 'bright'];

export interface MusicContext {
  mode?: MusicMode;
  themeId?: ThemeId;
  relaxed?: boolean;
  challenge?: boolean;
  /** Number of replays of the same level; rotates the story track. */
  replay?: number;
}

function themeHash(themeId: string | undefined): number {
  let hash = 0;
  for (let i = 0; i < (themeId ?? '').length; i++) {
    hash = (hash * 31 + themeId!.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/** Pure, deterministic background-music selector (see AUDIO_GUIDE.md). */
export function musicTrackFor(context: MusicContext = {}): MusicTrackId {
  const mode = context.mode ?? 'story';
  if (context.relaxed || mode === 'endless') return 'calm';
  if (context.challenge) return 'bright';
  if (mode === 'weekly') return 'bright';
  if (mode === 'daily') return 'cozy';
  const replay =
    typeof context.replay === 'number' && Number.isFinite(context.replay)
      ? Math.max(0, Math.floor(context.replay))
      : 0;
  return STORY_ROTATION[(themeHash(context.themeId) + replay) % 3];
}
