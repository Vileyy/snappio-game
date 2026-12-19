import type { TranslationKey } from './en';

const TITLES: Record<string, TranslationKey> = {
  firstLevel: 'achievement.firstLevel.title',
  levels10: 'achievement.levels10.title',
  levels30: 'achievement.levels30.title',
  levels60: 'achievement.levels60.title',
  perfectRun: 'achievement.perfectRun.title',
  perfectRoom: 'achievement.perfectRoom.title',
  noHintRoom: 'achievement.noHintRoom.title',
  allStamps: 'achievement.allStamps.title',
  snaps100: 'achievement.snaps100.title',
  timeBeat: 'achievement.timeBeat.title',
};

const DESCRIPTIONS: Record<string, TranslationKey> = {
  firstLevel: 'achievement.firstLevel.desc',
  levels10: 'achievement.levels10.desc',
  levels30: 'achievement.levels30.desc',
  levels60: 'achievement.levels60.desc',
  perfectRun: 'achievement.perfectRun.desc',
  perfectRoom: 'achievement.perfectRoom.desc',
  noHintRoom: 'achievement.noHintRoom.desc',
  allStamps: 'achievement.allStamps.desc',
  snaps100: 'achievement.snaps100.desc',
  timeBeat: 'achievement.timeBeat.desc',
};

export function achievementTitleKey(id: string): TranslationKey {
  return TITLES[id] ?? 'achievement.firstLevel.title';
}

export function achievementDescriptionKey(id: string): TranslationKey {
  return DESCRIPTIONS[id] ?? 'achievement.firstLevel.desc';
}
