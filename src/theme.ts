import type { FileKind } from './native/docCompressor';

export const colors = {
  background: '#0A0C16',
  surface: '#131628',
  surfaceRaised: '#1A1E35',
  border: '#252A45',
  text: '#F4F5FF',
  muted: '#8B91B0',
  faint: '#5A6080',
  primary: '#8B6CFF',
  accent: '#2DD4E8',
  success: '#34E5A0',
  successSoft: 'rgba(52, 229, 160, 0.12)',
  danger: '#FF6B7A',
  dangerSoft: 'rgba(255, 107, 122, 0.12)',
};

export const gradients = {
  brand: 'linear-gradient(135deg, #8B6CFF 0%, #5B8CFF 55%, #2DD4E8 100%)',
  hero: 'linear-gradient(140deg, #6D4BFF 0%, #4B6BFF 50%, #1FB6D9 100%)',
  progress: 'linear-gradient(90deg, #8B6CFF, #2DD4E8)',
  headerFade: 'linear-gradient(180deg, #0A0C16 0%, rgba(10,12,22,0.9) 60%, rgba(10,12,22,0) 100%)',
  footerFade: 'linear-gradient(180deg, rgba(10,12,22,0) 0%, rgba(10,12,22,0.92) 35%, #0A0C16 100%)',
  glow: 'radial-gradient(circle at 20% 0%, rgba(139,108,255,0.28) 0%, rgba(10,12,22,0) 60%)',
};

export const shadows = {
  glow: '0px 12px 32px rgba(110, 86, 255, 0.45)',
  card: '0px 8px 24px rgba(0, 0, 0, 0.35)',
};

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
