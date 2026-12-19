import {
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from 'react-native';

import { Fonts, Palette } from '@/constants/theme';

type Variant =
  | 'hero'
  | 'title'
  | 'heading'
  | 'body'
  | 'label'
  | 'caption'
  | 'button'
  | 'tiny';

const VARIANTS: Record<Variant, TextStyle> = {
  hero: { fontSize: 44, lineHeight: 50, fontWeight: '900', letterSpacing: 1.5 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  heading: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  label: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  caption: { fontSize: 12.5, lineHeight: 17, fontWeight: '600' },
  button: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  tiny: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
};

export interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  style?: StyleProp<TextStyle>;
}

export function AppText({
  variant = 'body',
  color = Palette.ink,
  style,
  ...rest
}: AppTextProps) {
  return (
    <Text
      maxFontSizeMultiplier={1.25}
      {...rest}
      style={[{ fontFamily: Fonts.rounded, color }, VARIANTS[variant], style]}
    />
  );
}
