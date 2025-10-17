/**
 * Spacing System
 * Consistent spacing scale for layouts and components
 */

import tokens from './tokens.json';

export const spacing = tokens.spacing;

/**
 * Helper function to get spacing value
 */
export function getSpacing(key: keyof typeof spacing): string {
  return spacing[key];
}

/**
 * Spacing presets for common patterns
 */
export const spacingPresets = {
  // Stack spacing (vertical)
  stack: {
    xs: spacing['1'],
    sm: spacing['2'],
    md: spacing['4'],
    lg: spacing['6'],
    xl: spacing['8'],
  },

  // Inline spacing (horizontal)
  inline: {
    xs: spacing['1'],
    sm: spacing['2'],
    md: spacing['3'],
    lg: spacing['4'],
    xl: spacing['6'],
  },

  // Inset spacing (padding)
  inset: {
    xs: spacing['2'],
    sm: spacing['3'],
    md: spacing['4'],
    lg: spacing['6'],
    xl: spacing['8'],
  },

  // Section spacing
  section: {
    xs: spacing['8'],
    sm: spacing['12'],
    md: spacing['16'],
    lg: spacing['20'],
    xl: spacing['24'],
  },
} as const;

export default spacing;
