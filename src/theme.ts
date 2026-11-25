export const colors = {
  bg: '#0B0F14',
  surface: '#151B23',
  surfaceAlt: '#1C242E',
  border: '#2A3441',
  text: '#E7EDF3',
  textDim: '#8B98A5',
  primary: '#4F9DFF',
  green: '#3ECF8E',
  amber: '#F5B942',
  red: '#F0605D',
} as const;

export const spacing = {
  xs: 4,
  s: 8,
  m: 12,
  l: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = 12;

export const typeScale = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 26,
  xxl: 34,
} as const;

export const theme = {
  colors,
  spacing,
  radius,
  typeScale,
} as const;

export type Theme = typeof theme;
