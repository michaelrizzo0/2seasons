/**
 * Two-Factor Authentication (2FA) System
 * Supports SMS and TOTP (Time-based One-Time Password)
 */

import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import { send2FACodeSMS } from '@/lib/notifications/sms';
import crypto from 'crypto';

export type TwoFactorMethod = 'sms' | 'totp' | 'email';

export interface TwoFactorSetup {
  userId: string;
  method: TwoFactorMethod;
  phoneNumber?: string;
  email?: string;
  secret?: string; // For TOTP
  backupCodes?: string[];
}

export interface TwoFactorVerification {
  code: string;
  method: TwoFactorMethod;
}

/**
 * Generate a random 6-digit verification code
 */
function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Generate backup codes for account recovery
 */
function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    codes.push(code);
  }
  return codes;
}

/**
 * Hash a backup code for storage
 */
function hashBackupCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

/**
 * Enable 2FA for a user
 */
export async function enable2FA(
  userId: string,
  method: TwoFactorMethod,
  contact: string // phone number or email
): Promise<{ success: boolean; secret?: string; backupCodes?: string[]; error?: string }> {
  try {
    const supabase = await createClient();

    // Generate backup codes
    const backupCodes = generateBackupCodes();
    const hashedBackupCodes = backupCodes.map(code => hashBackupCode(code));

    // For TOTP, generate a secret
    let secret: string | undefined;
    if (method === 'totp') {
      secret = crypto.randomBytes(20).toString('hex');
    }

    // Store 2FA settings
    const { error } = await supabase
      .from('customer_2fa_settings')
      .upsert({
        customer_id: userId,
        enabled: true,
        method: method,
        phone_number: method === 'sms' ? contact : null,
        email: method === 'email' ? contact : null,
        totp_secret: secret || null,
        backup_codes: hashedBackupCodes,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      logger.error(`Failed to enable 2FA: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`2FA enabled for user ${userId} with method ${method}`);
    return {
      success: true,
      secret,
      backupCodes,
    };
  } catch (error) {
    logger.error(`Error enabling 2FA: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Disable 2FA for a user
 */
export async function disable2FA(userId: string): Promise<boolean> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('customer_2fa_settings')
      .update({ enabled: false, updated_at: new Date().toISOString() })
      .eq('customer_id', userId);

    if (error) {
      logger.error(`Failed to disable 2FA: ${error.message}`);
      return false;
    }

    logger.info(`2FA disabled for user ${userId}`);
    return true;
  } catch (error) {
    logger.error(`Error disabling 2FA: ${error}`);
    return false;
  }
}

/**
 * Check if 2FA is enabled for a user
 */
export async function is2FAEnabled(userId: string): Promise<boolean> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('customer_2fa_settings')
      .select('enabled')
      .eq('customer_id', userId)
      .single();

    if (error || !data) {
      return false;
    }

    return data.enabled || false;
  } catch (error) {
    logger.error(`Error checking 2FA status: ${error}`);
    return false;
  }
}

/**
 * Get 2FA settings for a user
 */
export async function get2FASettings(userId: string): Promise<any | null> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('customer_2fa_settings')
      .select('*')
      .eq('customer_id', userId)
      .single();

    if (error) {
      logger.error(`Failed to get 2FA settings: ${error.message}`);
      return null;
    }

    return data;
  } catch (error) {
    logger.error(`Error getting 2FA settings: ${error}`);
    return null;
  }
}

/**
 * Send 2FA verification code
 */
export async function send2FACode(
  userId: string
): Promise<{ success: boolean; expiresAt?: Date; error?: string }> {
  try {
    const supabase = await createClient();

    // Get 2FA settings
    const settings = await get2FASettings(userId);
    if (!settings || !settings.enabled) {
      return { success: false, error: '2FA not enabled' };
    }

    // Generate verification code
    const code = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store verification code
    const { error: storeError } = await supabase
      .from('customer_2fa_codes')
      .insert({
        customer_id: userId,
        code: hashBackupCode(code),
        expires_at: expiresAt.toISOString(),
        used: false,
      });

    if (storeError) {
      logger.error(`Failed to store 2FA code: ${storeError.message}`);
      return { success: false, error: storeError.message };
    }

    // Send code via configured method
    if (settings.method === 'sms' && settings.phone_number) {
      const smsResult = await send2FACodeSMS(settings.phone_number, code);
      if (!smsResult.success) {
        return { success: false, error: 'Failed to send SMS' };
      }
    } else if (settings.method === 'email' && settings.email) {
      // TODO: Implement email sending
      logger.info(`2FA code for user ${userId}: ${code} (email not implemented)`);
    }

    logger.info(`2FA code sent to user ${userId}`);
    return { success: true, expiresAt };
  } catch (error) {
    logger.error(`Error sending 2FA code: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Verify 2FA code
 */
export async function verify2FACode(
  userId: string,
  code: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    // Get the latest unused code
    const { data: codes, error: fetchError } = await supabase
      .from('customer_2fa_codes')
      .select('*')
      .eq('customer_id', userId)
      .eq('used', false)
      .gte('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1);

    if (fetchError || !codes || codes.length === 0) {
      return { success: false, error: 'No valid code found' };
    }

    const storedCodeHash = codes[0].code;
    const providedCodeHash = hashBackupCode(code);

    if (storedCodeHash !== providedCodeHash) {
      // Check if it's a backup code
      const settings = await get2FASettings(userId);
      if (settings && settings.backup_codes) {
        const backupCodeHash = hashBackupCode(code);
        const backupCodeIndex = settings.backup_codes.indexOf(backupCodeHash);

        if (backupCodeIndex !== -1) {
          // Remove used backup code
          const updatedBackupCodes = [...settings.backup_codes];
          updatedBackupCodes.splice(backupCodeIndex, 1);

          await supabase
            .from('customer_2fa_settings')
            .update({ backup_codes: updatedBackupCodes })
            .eq('customer_id', userId);

          logger.info(`Backup code used for user ${userId}`);
          return { success: true };
        }
      }

      return { success: false, error: 'Invalid code' };
    }

    // Mark code as used
    await supabase
      .from('customer_2fa_codes')
      .update({ used: true, used_at: new Date().toISOString() })
      .eq('id', codes[0].id);

    logger.info(`2FA code verified for user ${userId}`);
    return { success: true };
  } catch (error) {
    logger.error(`Error verifying 2FA code: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Regenerate backup codes
 */
export async function regenerateBackupCodes(
  userId: string
): Promise<{ success: boolean; backupCodes?: string[]; error?: string }> {
  try {
    const supabase = await createClient();

    const backupCodes = generateBackupCodes();
    const hashedBackupCodes = backupCodes.map(code => hashBackupCode(code));

    const { error } = await supabase
      .from('customer_2fa_settings')
      .update({ backup_codes: hashedBackupCodes })
      .eq('customer_id', userId);

    if (error) {
      logger.error(`Failed to regenerate backup codes: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Backup codes regenerated for user ${userId}`);
    return { success: true, backupCodes };
  } catch (error) {
    logger.error(`Error regenerating backup codes: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export default {
  enable2FA,
  disable2FA,
  is2FAEnabled,
  get2FASettings,
  send2FACode,
  verify2FACode,
  regenerateBackupCodes,
};
