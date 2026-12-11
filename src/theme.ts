import { StyleSheet, useColorScheme } from 'react-native';
import type { FileKind } from './native/docCompressor';

export type Scheme = 'light' | 'dark';

// Brand gradients are the same red in both modes; surfaces, text and glows change.
const brand = {
  brand: 'linear-gradient(135deg, #FF5C78 0%, #F0243F 55%, #C4122E 100%)',
  hero: 'linear-gradient(140deg, #FF5470 0%, #E11D48 50%, #9C1236 100%)',
  progress: 'linear-gradient(90deg, #FF3B5C, #FF8A4C)',
};

const dark = {
  scheme: 'dark' as Scheme,
  colors: {
    background: '#110A0D',
    surface: '#1C1115',
    surfaceRaised: '#26161C',
    border: '#3B222A',
    text: '#FFF4F5',
    muted: '#B59DA4',
    faint: '#7A616A',
    primary: '#FF3B5C',
    accent: '#FF8A4C',
    primaryTint: 'rgba(255, 59, 92, 0.06)',
    primaryRing: 'rgba(255, 59, 92, 0.16)',
    dashed: '#5C2A36',
    success: '#34E5A0',
    successSoft: 'rgba(52, 229, 160, 0.12)',
    danger: '#FF6B7A',
    dangerSoft: 'rgba(255, 107, 122, 0.12)',
  },
  gradients: {
    ...brand,
    headerFade:
      'linear-gradient(180deg, #110A0D 0%, rgba(17,10,13,0.9) 60%, rgba(17,10,13,0) 100%)',
    footerFade:
      'linear-gradient(180deg, rgba(17,10,13,0) 0%, rgba(17,10,13,0.92) 35%, #110A0D 100%)',
    glow: 'radial-gradient(circle at 20% 0%, rgba(255,59,92,0.26) 0%, rgba(17,10,13,0) 60%)',
  },
  shadows: {
    glow: '0px 12px 32px rgba(240, 36, 63, 0.45)',
    soft: '0px 6px 16px rgba(240, 36, 63, 0.35)',
    card: '0px 0px 0px rgba(0, 0, 0, 0)',
  },
};

export type Theme = typeof dark;

const light: Theme = {
  scheme: 'light',
  colors: {
    background: '#FFF6F7',
    surface: '#FFFFFF',
    surfaceRaised: '#FFF0F2',
    border: '#F5D9DF',
    text: '#2A1218',
    muted: '#86656E',
    faint: '#B39AA2',
    primary: '#E11D48',
    accent: '#F26B2D',
    primaryTint: 'rgba(225, 29, 72, 0.04)',
    primaryRing: 'rgba(225, 29, 72, 0.12)',
    dashed: '#EFB3C0',
    success: '#0C9A6A',
    successSoft: 'rgba(12, 154, 106, 0.12)',
    danger: '#D42A45',
    dangerSoft: 'rgba(212, 42, 69, 0.09)',
  },
  gradients: {
    ...brand,
    headerFade:
      'linear-gradient(180deg, #FFF6F7 0%, rgba(255,246,247,0.9) 60%, rgba(255,246,247,0) 100%)',
    footerFade:
      'linear-gradient(180deg, rgba(255,246,247,0) 0%, rgba(255,246,247,0.94) 35%, #FFF6F7 100%)',
    glow: 'radial-gradient(circle at 20% 0%, rgba(255,59,92,0.16) 0%, rgba(255,246,247,0) 60%)',
  },
  shadows: {
    glow: '0px 10px 26px rgba(225, 29, 72, 0.32)',
    soft: '0px 6px 14px rgba(225, 29, 72, 0.25)',
    card: '0px 6px 18px rgba(120, 20, 40, 0.07)',
  },
};

const THEMES: Record<Scheme, Theme> = { light, dark };

/** The palette for the device's current light/dark setting. */
export function useTheme(): Theme {
  return THEMES[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

/**
 * Builds a hook returning themed styles. Each scheme's StyleSheet is created once and reused,
 * so switching the system theme just swaps the stylesheet.
 */
type Styles = Parameters<typeof StyleSheet.create>[0];

export function makeStyles<S extends Styles>(
  factory: (theme: Theme) => S & Styles,
): () => Readonly<S> {
  const cache = new Map<Scheme, Readonly<S>>();
  return function useStyles() {
    const theme = useTheme();
    const cached = cache.get(theme.scheme);
    if (cached) {
      return cached;
    }
    const styles = StyleSheet.create(factory(theme));
    cache.set(theme.scheme, styles);
    return styles;
  };
}

export const kindStyle: Record<
  FileKind,
  { label: string; gradient: string; tint: string }
> = {
  image: {
    label: 'IMG',
    gradient: 'linear-gradient(135deg, #2EE6A6, #12A88A)',
    tint: '#34E5A0',
  },
  pdf: {
    label: 'PDF',
    gradient: 'linear-gradient(135deg, #FF7A8A, #E0405A)',
    tint: '#FF6B7A',
  },
  office: {
    label: 'DOC',
    gradient: 'linear-gradient(135deg, #6FA2FF, #3D5BFF)',
    tint: '#6FA2FF',
  },
  other: {
    label: 'ZIP',
    gradient: 'linear-gradient(135deg, #FFC867, #F08A24)',
    tint: '#FFC867',
  },
};
