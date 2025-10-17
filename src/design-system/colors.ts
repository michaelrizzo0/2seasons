/**
 * Color System
 * Design tokens for the 2 Seasons brand
 */

import tokens from './tokens.json';

export const colors = {
  // Brand Colors
  brand: {
    primary: tokens.colors.brand.primary,
    secondary: tokens.colors.brand.secondary,
  },

  // Neutral Colors
  neutral: tokens.colors.neutral,

  // Semantic Colors
  success: tokens.colors.semantic.success,
  warning: tokens.colors.semantic.warning,
  error: tokens.colors.semantic.error,
  info: tokens.colors.semantic.info,

  // Background Colors
  background: tokens.colors.background,

  // Text Colors
  text: tokens.colors.text,

  // Border Colors
  border: tokens.colors.border,
} as const;

/**
 * Helper function to get color value
 */
export function getColor(path: string): string {
  const keys = path.split('.');
  let value: any = colors;

  for (const key of keys) {
    value = value[key];
    if (!value) return '';
  }

  return value;
}

/**
 * Color accessibility checker
 */
export function getContrastRatio(color1: string, color2: string): number {
  // Calculate luminance
  const getLuminance = (hex: string): number => {
    const rgb = parseInt(hex.slice(1), 16);
    const r = (rgb >> 16) & 0xff;
    const g = (rgb >> 8) & 0xff;
    const b = (rgb >> 0) & 0xff;

    const [rs, gs, bs] = [r, g, b].map((c) => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  };

  const lum1 = getLuminance(color1);
  const lum2 = getLuminance(color2);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Check if color combination meets WCAG standards
 */
export function meetsWCAG(
  foreground: string,
  background: string,
  level: 'AA' | 'AAA' = 'AA',
  isLargeText = false
): boolean {
  const ratio = getContrastRatio(foreground, background);
  const required = level === 'AAA'
    ? (isLargeText ? 4.5 : 7)
    : (isLargeText ? 3 : 4.5);

  return ratio >= required;
}

export default colors;
