import type { ThemeId } from '@/types/game';

export interface ThemeDef {
  id: ThemeId;
  name: string;
  tagline: string;
  /** CSS/GL colour strings. */
  bgTop: string;
  bgBottom: string;
  tableTop: string;
  tableSide: string;
  /** Primary UI accent for this theme. */
  accent: string;
  /** Soft accent for cards. */
  accentSoft: string;
  /** Target compartment base colour. */
  pad: string;
  /** Organizer tray wooden frame colour. */
  frame: string;
  /** Organizer insert / divider colour behind the compartments. */
  insert: string;
  /** Target ring / glow colour. */
  ring: string;
  /** Decorative table props colour. */
  decor: string;
  /** Whether the tabletop renders a checkered cloth pattern. */
  checkered?: boolean;
}

export const THEMES: Record<ThemeId, ThemeDef> = {
  study: {
    id: 'study',
    name: 'Study Desk',
    tagline: 'Tidy up before class',
    bgTop: '#FFF0D9',
    bgBottom: '#FFD5BC',
    tableTop: '#F3C68E',
    tableSide: '#D59656',
    accent: '#F08A4B',
    accentSoft: '#FFE6D2',
    pad: '#FFF8EC',
    frame: '#C99362',
    insert: '#B7B1E6',
    ring: '#F08A4B',
    decor: '#6FB7FF',
  },
  bedroom: {
    id: 'bedroom',
    name: 'Bedroom',
    tagline: 'A calm corner for sweet dreams',
    bgTop: '#F6E4FF',
    bgBottom: '#FFD6E7',
    tableTop: '#E9D2F7',
    tableSide: '#B999D8',
    accent: '#A678F5',
    accentSoft: '#F0E4FF',
    pad: '#FCF7FF',
    frame: '#C6A0D8',
    insert: '#D2B4EC',
    ring: '#A678F5',
    decor: '#FF9EC4',
  },
  kitchen: {
    id: 'kitchen',
    name: 'Kitchen',
    tagline: 'Fresh and ready for lunch',
    bgTop: '#E4FBF3',
    bgBottom: '#C4EFE2',
    tableTop: '#FFF3DC',
    tableSide: '#E3CCA8',
    accent: '#2FB894',
    accentSoft: '#D9F6EE',
    pad: '#FFFFFF',
    frame: '#D3B48A',
    insert: '#8FD4BF',
    ring: '#2FB894',
    decor: '#FF8F70',
  },
  bathroom: {
    id: 'bathroom',
    name: 'Bathroom',
    tagline: 'Spa-fresh and sparkling',
    bgTop: '#E2F4FF',
    bgBottom: '#C3E6FF',
    tableTop: '#DDF2FA',
    tableSide: '#A4D2E3',
    accent: '#3D9FE0',
    accentSoft: '#DCEBFF',
    pad: '#FFFFFF',
    frame: '#9FBFD0',
    insert: '#8FC7E6',
    ring: '#3D9FE0',
    decor: '#7FD8C4',
  },
  beauty: {
    id: 'beauty',
    name: 'Dresser Top',
    tagline: 'Vanity treats, neatly placed',
    bgTop: '#FFE7F0',
    bgBottom: '#FFD2E0',
    tableTop: '#FFE1EB',
    tableSide: '#E7A9BF',
    accent: '#EE5E93',
    accentSoft: '#FFE3EC',
    pad: '#FFF8FB',
    frame: '#E0A0B8',
    insert: '#F0A9C8',
    ring: '#EE5E93',
    decor: '#FFC94D',
  },
  travel: {
    id: 'travel',
    name: 'Travel Packing',
    tagline: 'Pack smart, travel light',
    bgTop: '#E3F0FF',
    bgBottom: '#C9E0FF',
    tableTop: '#F5E4C9',
    tableSide: '#D3B78F',
    accent: '#3F84F0',
    accentSoft: '#DCEBFF',
    pad: '#FFFCF6',
    frame: '#C9A87A',
    insert: '#9FBDF2',
    ring: '#3F84F0',
    decor: '#FF8F70',
  },
  workspace: {
    id: 'workspace',
    name: 'Workspace',
    tagline: 'Clear desk, clear mind',
    bgTop: '#E8F1F5',
    bgBottom: '#D2E2EB',
    tableTop: '#DFE9EE',
    tableSide: '#A6BAC6',
    accent: '#3EAE7E',
    accentSoft: '#D9F3E8',
    pad: '#FFFFFF',
    frame: '#A9BCC7',
    insert: '#9CC0B7',
    ring: '#3EAE7E',
    decor: '#FFC94D',
  },
  living: {
    id: 'living',
    name: 'Living Room',
    tagline: 'Cozy evenings, neat shelves',
    bgTop: '#EEF5E4',
    bgBottom: '#D7E8C8',
    tableTop: '#EAD7BD',
    tableSide: '#C2A57F',
    accent: '#D4744C',
    accentSoft: '#FBE6D8',
    pad: '#FFF9F1',
    frame: '#C2A57F',
    insert: '#C2C99E',
    ring: '#D4744C',
    decor: '#8BB174',
  },
  toys: {
    id: 'toys',
    name: 'Toy Room',
    tagline: 'Playtime, then tidy time',
    bgTop: '#FFF5D1',
    bgBottom: '#FFDFAF',
    tableTop: '#BFE3FF',
    tableSide: '#8CBDE6',
    accent: '#FF6F5B',
    accentSoft: '#FFE1D8',
    pad: '#FFFFFF',
    frame: '#8CBDE6',
    insert: '#9BCBF2',
    ring: '#FF6F5B',
    decor: '#FFC94D',
  },
  picnic: {
    id: 'picnic',
    name: 'Picnic Setup',
    tagline: 'Sunshine, snacks and smiles',
    bgTop: '#DFF7E4',
    bgBottom: '#C0EBD0',
    tableTop: '#F8CEC4',
    tableSide: '#D6968C',
    accent: '#F0645A',
    accentSoft: '#FFE2DC',
    pad: '#FFF8F0',
    frame: '#D6968C',
    insert: '#F0A9A2',
    ring: '#F0645A',
    decor: '#FFC94D',
    checkered: true,
  },
};

export function getTheme(id: ThemeId): ThemeDef {
  return THEMES[id];
}
