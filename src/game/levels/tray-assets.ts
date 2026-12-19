import type { ThemeId } from '@/types/game';

/**
 * Generated CC0 tray textures (scripts/generate-trays.py).
 * One require per texture so Metro bundles exactly the themes in use.
 */
export const TRAY_ASSETS: Record<ThemeId, { frame: number; insert: number }> = {
  study: {
    frame: require('../../../assets/trays/study-frame.png'),
    insert: require('../../../assets/trays/study-insert.png'),
  },
  bedroom: {
    frame: require('../../../assets/trays/bedroom-frame.png'),
    insert: require('../../../assets/trays/bedroom-insert.png'),
  },
  kitchen: {
    frame: require('../../../assets/trays/kitchen-frame.png'),
    insert: require('../../../assets/trays/kitchen-insert.png'),
  },
  bathroom: {
    frame: require('../../../assets/trays/bathroom-frame.png'),
    insert: require('../../../assets/trays/bathroom-insert.png'),
  },
  beauty: {
    frame: require('../../../assets/trays/beauty-frame.png'),
    insert: require('../../../assets/trays/beauty-insert.png'),
  },
  travel: {
    frame: require('../../../assets/trays/travel-frame.png'),
    insert: require('../../../assets/trays/travel-insert.png'),
  },
  workspace: {
    frame: require('../../../assets/trays/workspace-frame.png'),
    insert: require('../../../assets/trays/workspace-insert.png'),
  },
  living: {
    frame: require('../../../assets/trays/living-frame.png'),
    insert: require('../../../assets/trays/living-insert.png'),
  },
  toys: {
    frame: require('../../../assets/trays/toys-frame.png'),
    insert: require('../../../assets/trays/toys-insert.png'),
  },
  picnic: {
    frame: require('../../../assets/trays/picnic-frame.png'),
    insert: require('../../../assets/trays/picnic-insert.png'),
  },
  garage: {
    frame: require('../../../assets/trays/garage-frame.png'),
    insert: require('../../../assets/trays/garage-insert.png'),
  },
  studio: {
    frame: require('../../../assets/trays/studio-frame.png'),
    insert: require('../../../assets/trays/studio-insert.png'),
  },
  cafe: {
    frame: require('../../../assets/trays/cafe-frame.png'),
    insert: require('../../../assets/trays/cafe-insert.png'),
  },
  music: {
    frame: require('../../../assets/trays/music-frame.png'),
    insert: require('../../../assets/trays/music-insert.png'),
  },
  market: {
    frame: require('../../../assets/trays/market-frame.png'),
    insert: require('../../../assets/trays/market-insert.png'),
  },
  science: {
    frame: require('../../../assets/trays/science-frame.png'),
    insert: require('../../../assets/trays/science-insert.png'),
  },
  camping: {
    frame: require('../../../assets/trays/camping-frame.png'),
    insert: require('../../../assets/trays/camping-insert.png'),
  },
  beach: {
    frame: require('../../../assets/trays/beach-frame.png'),
    insert: require('../../../assets/trays/beach-insert.png'),
  },
  cabin: {
    frame: require('../../../assets/trays/cabin-frame.png'),
    insert: require('../../../assets/trays/cabin-insert.png'),
  },
  arcade: {
    frame: require('../../../assets/trays/arcade-frame.png'),
    insert: require('../../../assets/trays/arcade-insert.png'),
  },
  library: {
    frame: require('../../../assets/trays/library-frame.png'),
    insert: require('../../../assets/trays/library-insert.png'),
  },
  garden: {
    frame: require('../../../assets/trays/garden-frame.png'),
    insert: require('../../../assets/trays/garden-insert.png'),
  },
  pantry: {
    frame: require('../../../assets/trays/pantry-frame.png'),
    insert: require('../../../assets/trays/pantry-insert.png'),
  },
};

export function getTrayAssets(theme: ThemeId): {
  frame: number;
  insert: number;
} {
  return TRAY_ASSETS[theme];
}
