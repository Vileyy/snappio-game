import type { SfxName, ThemeId } from '@/types/game';

export type ThemeSoundProfile = 'wood' | 'ceramic' | 'fabric' | 'airy';
export type HapticProfile = 'soft' | 'light' | 'medium' | 'rigid';

export interface ThemeSoundDef {
  snap: SfxName;
  correct: SfxName;
  haptic: HapticProfile;
}

export const THEME_SOUND_PROFILES: Record<ThemeSoundProfile, ThemeSoundDef> = {
  wood: { snap: 'snapWood', correct: 'correctWood', haptic: 'medium' },
  ceramic: { snap: 'snapCeramic', correct: 'correctCeramic', haptic: 'rigid' },
  fabric: { snap: 'snapFabric', correct: 'correctFabric', haptic: 'soft' },
  airy: { snap: 'snapAiry', correct: 'correctAiry', haptic: 'light' },
};

export const THEME_SOUND: Record<ThemeId, ThemeSoundProfile> = {
  study: 'wood',
  bedroom: 'fabric',
  kitchen: 'ceramic',
  bathroom: 'ceramic',
  beauty: 'ceramic',
  travel: 'fabric',
  workspace: 'ceramic',
  living: 'wood',
  toys: 'fabric',
  picnic: 'fabric',
  garage: 'wood',
  studio: 'airy',
  cafe: 'wood',
  music: 'airy',
  market: 'fabric',
  science: 'ceramic',
  camping: 'airy',
  beach: 'airy',
  cabin: 'wood',
  arcade: 'airy',
  library: 'wood',
  garden: 'airy',
  pantry: 'ceramic',
};

export function getThemeAudio(
  themeId: ThemeId,
): ThemeSoundDef & { profile: ThemeSoundProfile } {
  const profile = THEME_SOUND[themeId] ?? 'wood';
  return { profile, ...THEME_SOUND_PROFILES[profile] };
}
