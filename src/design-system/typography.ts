/**
 * Typography System
 * Type scale and text styles for 2 Seasons
 */

import tokens from './tokens.json';

export const typography = {
  fontFamily: tokens.typography.fontFamily,
  fontSize: tokens.typography.fontSize,
  fontWeight: tokens.typography.fontWeight,
  lineHeight: tokens.typography.lineHeight,
  letterSpacing: tokens.typography.letterSpacing,
} as const;

/**
 * Predefined text styles
 */
export const textStyles = {
  // Display styles
  'display-large': {
    fontSize: tokens.typography.fontSize['7xl'],
    fontWeight: tokens.typography.fontWeight.bold,
    lineHeight: tokens.typography.lineHeight.tight,
    letterSpacing: tokens.typography.letterSpacing.tight,
  },
  'display-medium': {
    fontSize: tokens.typography.fontSize['6xl'],
    fontWeight: tokens.typography.fontWeight.bold,
    lineHeight: tokens.typography.lineHeight.tight,
    letterSpacing: tokens.typography.letterSpacing.tight,
  },
  'display-small': {
    fontSize: tokens.typography.fontSize['5xl'],
    fontWeight: tokens.typography.fontWeight.bold,
    lineHeight: tokens.typography.lineHeight.tight,
  },

  // Heading styles
  'heading-1': {
    fontSize: tokens.typography.fontSize['4xl'],
    fontWeight: tokens.typography.fontWeight.bold,
    lineHeight: tokens.typography.lineHeight.tight,
  },
  'heading-2': {
    fontSize: tokens.typography.fontSize['3xl'],
    fontWeight: tokens.typography.fontWeight.semibold,
    lineHeight: tokens.typography.lineHeight.tight,
  },
  'heading-3': {
    fontSize: tokens.typography.fontSize['2xl'],
    fontWeight: tokens.typography.fontWeight.semibold,
    lineHeight: tokens.typography.lineHeight.normal,
  },
  'heading-4': {
    fontSize: tokens.typography.fontSize.xl,
    fontWeight: tokens.typography.fontWeight.semibold,
    lineHeight: tokens.typography.lineHeight.normal,
  },
  'heading-5': {
    fontSize: tokens.typography.fontSize.lg,
    fontWeight: tokens.typography.fontWeight.medium,
    lineHeight: tokens.typography.lineHeight.normal,
  },
  'heading-6': {
    fontSize: tokens.typography.fontSize.base,
    fontWeight: tokens.typography.fontWeight.medium,
    lineHeight: tokens.typography.lineHeight.normal,
  },

  // Body styles
  'body-large': {
    fontSize: tokens.typography.fontSize.lg,
    fontWeight: tokens.typography.fontWeight.normal,
    lineHeight: tokens.typography.lineHeight.relaxed,
  },
  'body-base': {
    fontSize: tokens.typography.fontSize.base,
    fontWeight: tokens.typography.fontWeight.normal,
    lineHeight: tokens.typography.lineHeight.normal,
  },
  'body-small': {
    fontSize: tokens.typography.fontSize.sm,
    fontWeight: tokens.typography.fontWeight.normal,
    lineHeight: tokens.typography.lineHeight.normal,
  },

  // Label styles
  'label-large': {
    fontSize: tokens.typography.fontSize.base,
    fontWeight: tokens.typography.fontWeight.medium,
    lineHeight: tokens.typography.lineHeight.normal,
  },
  'label-medium': {
    fontSize: tokens.typography.fontSize.sm,
    fontWeight: tokens.typography.fontWeight.medium,
    lineHeight: tokens.typography.lineHeight.normal,
  },
  'label-small': {
    fontSize: tokens.typography.fontSize.xs,
    fontWeight: tokens.typography.fontWeight.medium,
    lineHeight: tokens.typography.lineHeight.normal,
    letterSpacing: tokens.typography.letterSpacing.wide,
  },

  // Utility styles
  caption: {
    fontSize: tokens.typography.fontSize.xs,
    fontWeight: tokens.typography.fontWeight.normal,
    lineHeight: tokens.typography.lineHeight.normal,
  },
  overline: {
    fontSize: tokens.typography.fontSize.xs,
    fontWeight: tokens.typography.fontWeight.semibold,
    lineHeight: tokens.typography.lineHeight.normal,
    letterSpacing: tokens.typography.letterSpacing.wider,
    textTransform: 'uppercase' as const,
  },
  code: {
    fontSize: tokens.typography.fontSize.sm,
    fontWeight: tokens.typography.fontWeight.normal,
    lineHeight: tokens.typography.lineHeight.normal,
    fontFamily: tokens.typography.fontFamily.mono.join(', '),
  },
} as const;

/**
 * Helper function to get text style
 */
export function getTextStyle(style: keyof typeof textStyles) {
  return textStyles[style];
}

export default typography;
