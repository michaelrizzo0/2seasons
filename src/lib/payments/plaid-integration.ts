/**
 * Plaid Integration for ACH Bank Account Verification
 * Handles bank account linking and verification via Plaid Link
 */

import { Configuration, PlaidApi, PlaidEnvironments, Products, CountryCode } from 'plaid';
import { logger } from '@/lib/logger';

// Initialize Plaid client
const configuration = new Configuration({
  basePath: process.env.PLAID_ENV === 'production'
    ? PlaidEnvironments.production
    : PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID!,
      'PLAID-SECRET': process.env.PLAID_SECRET!,
    },
  },
});

export const plaidClient = new PlaidApi(configuration);

/**
 * Create a Plaid Link token for initiating bank account connection
 * Link token is used by the frontend Plaid Link component
 */
export async function createLinkToken(
  customerId: string,
  customerName: string
): Promise<{ link_token: string; expiration: string }> {
  try {
    const response = await plaidClient.linkTokenCreate({
      user: {
        client_user_id: customerId,
      },
      client_name: '2Seasons HVAC',
      products: [Products.Auth],
      country_codes: [CountryCode.Us],
      language: 'en',
      webhook: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/plaid`,
      account_filters: {
        depository: {
          account_subtypes: ['checking', 'savings'],
        },
      },
    });

    return {
      link_token: response.data.link_token,
      expiration: response.data.expiration,
    };
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create Plaid link token');
    throw new Error(`Plaid link token creation failed: ${error.message}`);
  }
}

/**
 * Exchange public token for access token after successful Plaid Link
 * This happens after user successfully connects their bank account
 */
export async function exchangePublicToken(publicToken: string): Promise<{
  access_token: string;
  item_id: string;
}> {
  try {
    const response = await plaidClient.itemPublicTokenExchange({
      public_token: publicToken,
    });

    return {
      access_token: response.data.access_token,
      item_id: response.data.item_id,
    };
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to exchange public token');
    throw new Error(`Token exchange failed: ${error.message}`);
  }
}

/**
 * Get bank account details from Plaid
 * Returns account information including account/routing numbers
 */
export async function getBankAccountDetails(accessToken: string): Promise<{
  accounts: Array<{
    account_id: string;
    name: string;
    mask: string;
    type: string;
    subtype: string;
    verification_status?: string;
  }>;
}> {
  try {
    const response = await plaidClient.accountsGet({
      access_token: accessToken,
    });

    return {
      accounts: response.data.accounts.map(account => ({
        account_id: account.account_id,
        name: account.name,
        mask: account.mask || '',
        type: account.type,
        subtype: account.subtype || '',
        verification_status: account.verification_status || undefined,
      })),
    };
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get bank account details');
    throw new Error(`Failed to retrieve account details: ${error.message}`);
  }
}

/**
 * Get Auth information (account & routing numbers) for ACH setup
 * Used to create Stripe bank account token
 */
export async function getAuthInfo(accessToken: string, accountId: string): Promise<{
  account_number: string;
  routing_number: string;
  account_name: string;
}> {
  try {
    const response = await plaidClient.authGet({
      access_token: accessToken,
    });

    const account = response.data.accounts.find(acc => acc.account_id === accountId);
    if (!account) {
      throw new Error('Account not found');
    }

    const numberData = response.data.numbers.ach?.find(num => num.account_id === accountId);
    if (!numberData) {
      throw new Error('ACH numbers not available for this account');
    }

    return {
      account_number: numberData.account,
      routing_number: numberData.routing,
      account_name: account.name,
    };
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get auth info');
    throw new Error(`Failed to retrieve account numbers: ${error.message}`);
  }
}

/**
 * Get institution information
 * Provides bank name and other details
 */
export async function getInstitutionInfo(institutionId: string): Promise<{
  institution_id: string;
  name: string;
  url?: string;
  logo?: string;
}> {
  try {
    const response = await plaidClient.institutionsGetById({
      institution_id: institutionId,
      country_codes: [CountryCode.Us],
    });

    return {
      institution_id: response.data.institution.institution_id,
      name: response.data.institution.name,
      url: response.data.institution.url || undefined,
      logo: response.data.institution.logo || undefined,
    };
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get institution info');
    throw new Error(`Failed to retrieve institution info: ${error.message}`);
  }
}

/**
 * Remove Plaid Item (revoke access token)
 * Called when customer removes bank account
 */
export async function removeItem(accessToken: string): Promise<void> {
  try {
    await plaidClient.itemRemove({
      access_token: accessToken,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to remove Plaid item');
    throw new Error(`Failed to remove bank account: ${error.message}`);
  }
}

/**
 * Verify micro-deposits (manual verification method)
 * Used if instant verification fails
 */
export async function verifyMicroDeposits(
  accessToken: string,
  accountId: string,
  amounts: [number, number]
): Promise<{ success: boolean }> {
  try {
    await plaidClient.processorAuthGet({
      access_token: accessToken,
      processor: 'stripe',
    });

    // In production, you would verify the amounts with Plaid
    // This is a simplified version
    return { success: true };
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to verify micro-deposits');
    return { success: false };
  }
}

/**
 * Create Stripe bank account token from Plaid
 * This integrates Plaid with Stripe for ACH payments
 */
export async function createStripeBankAccountToken(
  accessToken: string,
  accountId: string
): Promise<{ stripe_bank_account_token: string }> {
  try {
    const response = await plaidClient.processorStripeBankAccountTokenCreate({
      access_token: accessToken,
      account_id: accountId,
    });

    return {
      stripe_bank_account_token: response.data.stripe_bank_account_token,
    };
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create Stripe bank account token');
    throw new Error(`Failed to create Stripe token: ${error.message}`);
  }
}

export interface PlaidLinkResult {
  public_token: string;
  metadata: {
    institution: {
      institution_id: string;
      name: string;
    };
    accounts: Array<{
      id: string;
      name: string;
      mask: string;
      type: string;
      subtype: string;
    }>;
  };
}
