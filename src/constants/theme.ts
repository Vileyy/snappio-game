import { Platform } from 'react-native';

/** SNAPPIO design tokens — warm pastel, rounded, friendly. */
export const Palette = {
  cream: '#FFF6EE',
  creamDeep: '#FFE9DC',
  paper: '#FFFFFF',
  ink: '#3B2A4A',
  inkSoft: '#7A6889',
  inkFaint: '#B4A6BF',
  coral: '#FF7A5C',
  coralDark: '#E85D42',
  coralSoft: '#FFE1D8',
  sun: '#FFC94D',
  sunSoft: '#FFF0C9',
  mint: '#4FD1B0',
  mintSoft: '#D9F6EE',
  sky: '#6FB7FF',
  skySoft: '#DCEBFF',
  lavender: '#A98BFF',
  lavenderSoft: '#ECE3FF',
  rose: '#FF8FB3',
  roseSoft: '#FFE3EC',
  success: '#39B98A',
  danger: '#E85555',
  overlay: 'rgba(43, 27, 58, 0.55)',
  shadow: 'rgba(73, 43, 92, 0.16)',
} as const;

export const Gradients = {
  home: ['#FFE9D9', '#F3DDFF', '#DDEBFF'] as const,
  levels: ['#FFF1E4', '#F0E4FF'] as const,
  game: ['#FFE9DC', '#E8DBFF'] as const,
  sun: ['#FFD666', '#FFA94D'] as const,
  coral: ['#FF8F70', '#FF5F45'] as const,
  mint: ['#6FE3C4', '#33B894'] as const,
};

/** Seasonal Christmas accents (Dec 1 – Jan 6 only). */
export const Holiday = {
  tree: '#2F9A74',
  treeDark: '#1F7A5A',
  trunk: '#B07A52',
  red: '#D32F2F',
  redInk: '#B3261E',
  ice: '#DCEEFF',
  iceDeep: '#B9D9FF',
  snow: '#FFFFFF',
} as const;

export const Fonts = {
  /** Android ships a rounded sans family; iOS/other fall back to the system font. */
  rounded: Platform.select({
    android: 'sans-serif-rounded',
    default: undefined,
  }),
  regular: Platform.select({ android: 'sans-serif', default: undefined }),
} as const;

export const Radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Shadows = {
  card: {
    shadowColor: '#5B3A78',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  button: {
    shadowColor: '#B23A2A',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  soft: {
    shadowColor: '#5B3A78',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
} as const;
