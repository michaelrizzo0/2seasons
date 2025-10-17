/**
 * Email helper utilities for normalizing company addresses.
 * Ensures we gracefully handle common typos reported by staff.
 */
export function normalizeCompanyEmail(email: string): string {
  const normalized = email.trim().toLowerCase();

  const domainCorrections: Record<string, string> = {
    "@2seaasons.com": "@2seasons.com",
    "@2seaaons.com": "@2seasons.com",
    "@2seaaonsheating.com": "@2seasonsheating.com",
    "@2seasonsheating.com": "@2seasons.com",
  };

  for (const [typo, correction] of Object.entries(domainCorrections)) {
    if (normalized.endsWith(typo)) {
      return normalized.slice(0, normalized.length - typo.length) + correction;
    }
  }

  return normalized;
}
