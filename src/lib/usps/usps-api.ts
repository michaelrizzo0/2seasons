import { logger } from '@/lib/logger';
/**
 * USPS API Integration - OAuth2 v3
 * Address validation and verification using USPS Web Tools
 */

const USPS_BASE_URL = "https://api.usps.com";
const TOKEN_URL = `${USPS_BASE_URL}/oauth2/v3/token`;

/**
 * Token cache to avoid repeated OAuth requests
 */
let tokenCache: {
  token: string;
  expiresAt: number;
} | null = null;

/**
 * Get OAuth access token from USPS
 */
async function getToken(): Promise<string> {
  // Check if we have a valid cached token
  if (tokenCache && tokenCache.expiresAt > Date.now()) {
    return tokenCache.token;
  }

  const consumerKey = process.env.USPS_CONSUMER_KEY;
  const consumerSecret = process.env.USPS_CONSUMER_SECRET;

  if (!consumerKey || !consumerSecret) {
    throw new Error('USPS credentials not configured');
  }

  const authString = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');

  try {
    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${authString}`,
      },
      body: new URLSearchParams({ grant_type: 'client_credentials' }),
      cache: 'no-store',
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`USPS token error ${res.status}: ${errorText}`);
    }

    const data = await res.json() as {
      access_token: string;
      token_type: string;
      expires_in: number;
    };

    // Cache token with 5 minute buffer before expiry
    tokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + ((data.expires_in - 300) * 1000),
    };

    return data.access_token;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'USPS token fetch error');
    throw error;
  }
}

/**
 * Address input format
 */
export interface USPSAddressInput {
  address1?: string; // Apt/Suite/Secondary
  address2: string;  // Street address (required)
  city?: string;
  state: string;     // 2-letter state code (required)
  zip5?: string;     // 5-digit ZIP
  zip4?: string;     // 4-digit ZIP extension
}

/**
 * Address verification result
 */
export interface USPSAddressResult {
  address1?: string;
  address2: string;
  city: string;
  state: string;
  zip5: string;
  zip4?: string;
  deliveryPoint?: string;
  carrierRoute?: string;
  footnotes?: string[];
  dpvConfirmation?: string;
  dpvCmra?: string;
  business?: string;
  centralDeliveryPoint?: string;
  vacant?: string;
}

/**
 * Verify an address with USPS
 */
export async function verifyAddress(
  addr: USPSAddressInput
): Promise<USPSAddressResult> {
  const accessToken = await getToken();

  // USPS Address Validation endpoint
  const path = '/addresses/v3/address';

  try {
    const res = await fetch(`${USPS_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ address: addr }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`USPS verify error ${res.status}: ${errorText}`);
    }

    const result = await res.json();
    return result.address as USPSAddressResult;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'USPS address verification error');
    throw error;
  }
}

/**
 * Validate address and return normalized version
 */
export async function validateAndNormalizeAddress(input: {
  street: string;
  city: string;
  state: string;
  zip?: string;
  apt?: string;
}): Promise<{
  valid: boolean;
  normalized?: {
    street: string;
    apt?: string;
    city: string;
    state: string;
    zip: string;
    zip4?: string;
  };
  errors?: string[];
  warnings?: string[];
}> {
  try {
    const result = await verifyAddress({
      address1: input.apt,
      address2: input.street,
      city: input.city,
      state: input.state,
      zip5: input.zip,
    });

    // Check DPV confirmation
    const valid = result.dpvConfirmation === 'Y';

    const warnings: string[] = [];

    // Check for business address
    if (result.business === 'Y') {
      warnings.push('This appears to be a business address');
    }

    // Check for vacant
    if (result.vacant === 'Y') {
      warnings.push('This address may be vacant');
    }

    // Check for CMRA (Commercial Mail Receiving Agency)
    if (result.dpvCmra === 'Y') {
      warnings.push('This is a commercial mail receiving agency');
    }

    return {
      valid,
      normalized: {
        street: result.address2,
        apt: result.address1,
        city: result.city,
        state: result.state,
        zip: result.zip5,
        zip4: result.zip4,
      },
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  } catch (error: any) {
    return {
      valid: false,
      errors: [error.message || 'Failed to verify address'],
    };
  }
}

/**
 * Check if USPS API is configured
 */
export function isUSPSConfigured(): boolean {
  return !!(process.env.USPS_CONSUMER_KEY && process.env.USPS_CONSUMER_SECRET);
}

/**
 * Test USPS connection
 */
export async function testUSPSConnection(): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // Try to verify a known valid address
    await verifyAddress({
      address2: '1600 Pennsylvania Ave NW',
      city: 'Washington',
      state: 'DC',
      zip5: '20500',
    });

    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Connection test failed',
    };
  }
}
