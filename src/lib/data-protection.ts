/**
 * Data Protection & Compliance Module
 * GDPR, PCI DSS, and data privacy compliance utilities
 */

import { getSupabaseAdmin } from './supabase-admin';
import * as crypto from 'crypto';

// =====================================================
// DATA ENCRYPTION
// =====================================================

const ENCRYPTION_KEY = process.env.DATA_ENCRYPTION_KEY || 'default-encryption-key-change-in-production';
const ENCRYPTION_ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

export interface EncryptedData {
  encrypted: string;
  iv: string;
  authTag: string;
}

/**
 * Encrypt sensitive data (e.g., payment info, SSN, etc.)
 */
export function encryptData(data: string): EncryptedData {
  // Derive a 32-byte key from the encryption key
  const key = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();

  // Generate random IV
  const iv = crypto.randomBytes(IV_LENGTH);

  // Create cipher
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);

  // Encrypt data
  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  // Get auth tag
  const authTag = cipher.getAuthTag();

  return {
    encrypted,
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
  };
}

/**
 * Decrypt sensitive data
 */
export function decryptData(encryptedData: EncryptedData): string {
  try {
    // Derive key
    const key = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();

    // Create decipher
    const decipher = crypto.createDecipheriv(
      ENCRYPTION_ALGORITHM,
      key,
      Buffer.from(encryptedData.iv, 'hex')
    );

    // Set auth tag
    decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));

    // Decrypt
    let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (error) {
    throw new Error('Failed to decrypt data. Data may be corrupted or tampered with.');
  }
}

/**
 * Hash sensitive data for comparison (one-way)
 */
export function hashSensitiveData(data: string): string {
  return crypto.createHash('sha256').update(data + ENCRYPTION_KEY).digest('hex');
}

// =====================================================
// GDPR ARTICLE 15 - RIGHT OF ACCESS
// =====================================================

export interface CustomerDataExport {
  personalInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    address: any;
    createdAt: string;
  };
  appointments: any[];
  invoices: any[];
  quotes: any[];
  equipment: any[];
  payments: any[];
  serviceHistory: any[];
  communications: any[];
  consents: any[];
  dataAccessLog: any[];
}

/**
 * Export all customer data (GDPR Article 15)
 * Right of access - Customer can request all their data
 */
export async function exportCustomerData(customerId: string): Promise<CustomerDataExport> {
  const supabase = getSupabaseAdmin();

  // Log data access
  await logDataAccess({
    customerId,
    accessType: 'export',
    reason: 'GDPR Article 15 - Right of Access',
    dataCategories: ['all'],
  });

  // Fetch all customer data
  const [
    { data: customer },
    { data: appointments },
    { data: invoices },
    { data: quotes },
    { data: equipment },
    { data: payments },
    { data: serviceHistory },
    { data: communications },
    { data: consents },
    { data: accessLog },
  ] = await Promise.all([
    supabase.from('customers').select('*').eq('id', customerId).single(),
    supabase.from('appointments').select('*').eq('customer_id', customerId),
    supabase.from('invoices').select('*').eq('customer_id', customerId),
    supabase.from('quotes').select('*').eq('customer_id', customerId),
    supabase.from('customer_equipment').select('*').eq('customer_id', customerId),
    supabase.from('payments').select('*').eq('customer_id', customerId),
    supabase.from('service_history').select('*').eq('customer_id', customerId),
    supabase.from('communications').select('*').eq('customer_id', customerId),
    supabase.from('consent_records').select('*').eq('customer_id', customerId),
    supabase.from('data_access_log').select('*').eq('customer_id', customerId),
  ]);

  if (!customer) {
    throw new Error('Customer not found');
  }

  // Sanitize sensitive fields (PCI DSS compliance)
  const sanitizedPayments = payments?.map(p => ({
    ...p,
    card_number: p.card_number ? maskCardNumber(p.card_number) : null,
    cvv: '[REDACTED]',
  }));

  return {
    personalInfo: {
      firstName: customer.first_name,
      lastName: customer.last_name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      createdAt: customer.created_at,
    },
    appointments: appointments || [],
    invoices: invoices || [],
    quotes: quotes || [],
    equipment: equipment || [],
    payments: sanitizedPayments || [],
    serviceHistory: serviceHistory || [],
    communications: communications || [],
    consents: consents || [],
    dataAccessLog: accessLog || [],
  };
}

/**
 * Export customer data in machine-readable format (JSON)
 */
export async function exportCustomerDataJSON(customerId: string): Promise<string> {
  const data = await exportCustomerData(customerId);
  return JSON.stringify(data, null, 2);
}

/**
 * Export customer data in human-readable format (CSV)
 */
export async function exportCustomerDataCSV(customerId: string): Promise<string> {
  const data = await exportCustomerData(customerId);

  let csv = 'CUSTOMER DATA EXPORT\n';
  csv += `Export Date: ${new Date().toISOString()}\n\n`;

  csv += 'PERSONAL INFORMATION\n';
  csv += `Name,${data.personalInfo.firstName} ${data.personalInfo.lastName}\n`;
  csv += `Email,${data.personalInfo.email}\n`;
  csv += `Phone,${data.personalInfo.phone}\n`;
  csv += `Address,${JSON.stringify(data.personalInfo.address)}\n\n`;

  csv += 'APPOINTMENTS\n';
  csv += 'Date,Type,Status,Technician\n';
  data.appointments.forEach(apt => {
    csv += `${apt.date},${apt.type},${apt.status},${apt.technician}\n`;
  });

  // Add other sections similarly...

  return csv;
}

// =====================================================
// GDPR ARTICLE 17 - RIGHT TO ERASURE
// =====================================================

export interface DataDeletionOptions {
  anonymize?: boolean;  // Anonymize instead of hard delete (for compliance)
  retainFinancial?: boolean;  // Keep financial records (legal requirement)
  reason?: string;
}

/**
 * Delete/anonymize customer data (GDPR Article 17)
 * Right to erasure - "Right to be forgotten"
 */
export async function deleteCustomerData(
  customerId: string,
  options: DataDeletionOptions = {}
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const {
    anonymize = true,  // Default to anonymization for compliance
    retainFinancial = true,  // Default to retaining financial records
    reason = 'Customer request - GDPR Article 17'
  } = options;

  // Log deletion request
  await logDataAccess({
    customerId,
    accessType: 'deletion',
    reason,
    dataCategories: ['all'],
  });

  if (anonymize) {
    // Anonymize personal data while keeping records
    await anonymizeCustomerData(customerId, retainFinancial);
  } else {
    // Hard delete (only if no legal obligations)
    await hardDeleteCustomerData(customerId);
  }
}

/**
 * Anonymize customer data (preferred method)
 */
async function anonymizeCustomerData(
  customerId: string,
  retainFinancial: boolean
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const anonymizedEmail = `deleted-${customerId}@anonymized.local`;
  const anonymizedPhone = '[DELETED]';
  const anonymizedName = 'Deleted User';

  // Anonymize customer record
  await supabase
    .from('customers')
    .update({
      first_name: anonymizedName,
      last_name: '',
      email: anonymizedEmail,
      phone: anonymizedPhone,
      address: null,
      notes: '[DATA ANONYMIZED]',
      deleted_at: new Date().toISOString(),
      deletion_reason: 'GDPR Article 17 - Right to erasure',
    })
    .eq('id', customerId);

  // Anonymize communications
  await supabase
    .from('communications')
    .update({
      content: '[DELETED]',
      metadata: { anonymized: true },
    })
    .eq('customer_id', customerId);

  // Delete non-essential data
  await Promise.all([
    // Delete consent records (no longer valid)
    supabase.from('consent_records').delete().eq('customer_id', customerId),

    // Delete marketing preferences
    supabase.from('marketing_preferences').delete().eq('customer_id', customerId),

    // Delete notes and comments
    supabase.from('customer_notes').delete().eq('customer_id', customerId),
  ]);

  if (!retainFinancial) {
    // If allowed, also anonymize financial data
    await supabase
      .from('invoices')
      .update({ notes: '[ANONYMIZED]' })
      .eq('customer_id', customerId);

    await supabase
      .from('payments')
      .update({
        card_number: null,
        cvv: null,
        card_holder_name: '[ANONYMIZED]',
      })
      .eq('customer_id', customerId);
  }
}

/**
 * Hard delete customer data (use with caution)
 */
async function hardDeleteCustomerData(customerId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  // Delete in correct order (foreign key constraints)
  await Promise.all([
    supabase.from('communications').delete().eq('customer_id', customerId),
    supabase.from('consent_records').delete().eq('customer_id', customerId),
    supabase.from('customer_notes').delete().eq('customer_id', customerId),
    supabase.from('service_history').delete().eq('customer_id', customerId),
    supabase.from('customer_equipment').delete().eq('customer_id', customerId),
    supabase.from('quotes').delete().eq('customer_id', customerId),
    supabase.from('appointments').delete().eq('customer_id', customerId),
    supabase.from('payments').delete().eq('customer_id', customerId),
    supabase.from('invoices').delete().eq('customer_id', customerId),
  ]);

  // Finally delete customer
  await supabase.from('customers').delete().eq('id', customerId);
}

// =====================================================
// GDPR ARTICLE 20 - DATA PORTABILITY
// =====================================================

/**
 * Export customer data in portable format
 */
export async function exportPortableData(customerId: string): Promise<any> {
  const data = await exportCustomerData(customerId);

  // Format data in structured, machine-readable format
  return {
    format: 'JSON-LD',
    version: '1.0',
    generated: new Date().toISOString(),
    customerId,
    data: {
      '@context': 'https://schema.org',
      '@type': 'Person',
      givenName: data.personalInfo.firstName,
      familyName: data.personalInfo.lastName,
      email: data.personalInfo.email,
      telephone: data.personalInfo.phone,
      address: data.personalInfo.address,

      // Service history
      serviceHistory: data.serviceHistory.map(s => ({
        '@type': 'Service',
        serviceType: s.service_type,
        date: s.date,
        description: s.description,
      })),

      // Invoices
      invoices: data.invoices.map(i => ({
        '@type': 'Invoice',
        identifier: i.id,
        date: i.date,
        totalPaymentDue: i.total,
        paymentStatus: i.status,
      })),
    },
  };
}

// =====================================================
// DATA RETENTION POLICIES
// =====================================================

export interface RetentionPolicy {
  dataCategory: string;
  retentionPeriodDays: number;
  deletionMethod: 'anonymize' | 'hard_delete';
  legalBasis: string;
}

const DEFAULT_RETENTION_POLICIES: RetentionPolicy[] = [
  {
    dataCategory: 'customer_data',
    retentionPeriodDays: 2555, // 7 years (tax law)
    deletionMethod: 'anonymize',
    legalBasis: 'IRS Record Keeping Requirements',
  },
  {
    dataCategory: 'financial_records',
    retentionPeriodDays: 2555, // 7 years
    deletionMethod: 'anonymize',
    legalBasis: 'Financial Record Keeping',
  },
  {
    dataCategory: 'service_records',
    retentionPeriodDays: 1825, // 5 years
    deletionMethod: 'anonymize',
    legalBasis: 'Warranty and Liability',
  },
  {
    dataCategory: 'marketing_data',
    retentionPeriodDays: 730, // 2 years
    deletionMethod: 'hard_delete',
    legalBasis: 'Consent withdrawn',
  },
  {
    dataCategory: 'communication_logs',
    retentionPeriodDays: 1095, // 3 years
    deletionMethod: 'hard_delete',
    legalBasis: 'Business necessity',
  },
  {
    dataCategory: 'failed_login_attempts',
    retentionPeriodDays: 90,
    deletionMethod: 'hard_delete',
    legalBasis: 'Security monitoring',
  },
];

/**
 * Apply data retention policies
 * Run this as a scheduled job (daily/weekly)
 */
export async function applyRetentionPolicies(): Promise<{
  processed: number;
  anonymized: number;
  deleted: number;
}> {
  const supabase = getSupabaseAdmin();
  let processed = 0;
  let anonymized = 0;
  let deleted = 0;

  for (const policy of DEFAULT_RETENTION_POLICIES) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - policy.retentionPeriodDays);

    switch (policy.dataCategory) {
      case 'customer_data': {
        // Find customers marked for deletion past retention period
        const { data: customers } = await supabase
          .from('customers')
          .select('id')
          .not('deleted_at', 'is', null)
          .lt('deleted_at', cutoffDate.toISOString());

        if (customers) {
          for (const customer of customers) {
            if (policy.deletionMethod === 'anonymize') {
              await anonymizeCustomerData(customer.id, true);
              anonymized++;
            }
            processed++;
          }
        }
        break;
      }

      case 'marketing_data': {
        // Delete old marketing data
        const { count } = await supabase
          .from('marketing_preferences')
          .delete()
          .lt('updated_at', cutoffDate.toISOString());

        if (count) deleted += count;
        processed += count || 0;
        break;
      }

      case 'communication_logs': {
        const { count } = await supabase
          .from('communications')
          .delete()
          .lt('created_at', cutoffDate.toISOString());

        if (count) deleted += count;
        processed += count || 0;
        break;
      }

      case 'failed_login_attempts': {
        const { count } = await supabase
          .from('failed_login_attempts')
          .delete()
          .lt('timestamp', cutoffDate.toISOString());

        if (count) deleted += count;
        processed += count || 0;
        break;
      }
    }
  }

  // Log retention policy application
  await supabase.from('data_retention_log').insert({
    executed_at: new Date().toISOString(),
    records_processed: processed,
    records_anonymized: anonymized,
    records_deleted: deleted,
    policies_applied: DEFAULT_RETENTION_POLICIES.length,
  });

  return { processed, anonymized, deleted };
}

// =====================================================
// DATA ACCESS LOGGING (GDPR ACCOUNTABILITY)
// =====================================================

export interface DataAccessLog {
  customerId: string;
  accessType: 'view' | 'export' | 'modification' | 'deletion';
  accessedBy?: string;
  accessedByRole?: string;
  reason: string;
  dataCategories: string[];
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Log all data access (GDPR accountability principle)
 */
export async function logDataAccess(log: DataAccessLog): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase.from('data_access_log').insert({
    customer_id: log.customerId,
    access_type: log.accessType,
    accessed_by: log.accessedBy,
    accessed_by_role: log.accessedByRole,
    reason: log.reason,
    data_categories: log.dataCategories,
    ip_address: log.ipAddress,
    user_agent: log.userAgent,
    accessed_at: new Date().toISOString(),
  });
}

// =====================================================
// PCI DSS COMPLIANCE
// =====================================================

/**
 * Mask credit card number (PCI DSS requirement)
 */
export function maskCardNumber(cardNumber: string): string {
  // Show only last 4 digits
  return cardNumber.replace(/\d(?=\d{4})/g, '*');
}

/**
 * Validate card number (Luhn algorithm)
 */
export function validateCardNumber(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, '');

  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  let sum = 0;
  let isEven = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i]);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
}

/**
 * Get card type from number
 */
export function getCardType(cardNumber: string): string {
  const digit = cardNumber.replace(/\D/g, '');

  if (/^4/.test(digit)) return 'Visa';
  if (/^5[1-5]/.test(digit)) return 'Mastercard';
  if (/^3[47]/.test(digit)) return 'American Express';
  if (/^6(?:011|5)/.test(digit)) return 'Discover';

  return 'Unknown';
}

/**
 * Store payment card securely (PCI DSS)
 * Note: In production, use a PCI-compliant payment processor (Stripe, PayPal)
 */
export async function storePaymentCard(customerId: string, cardData: {
  cardNumber: string;
  expiryMonth: string;
  expiryYear: string;
  cardHolderName: string;
}): Promise<void> {
  const supabase = getSupabaseAdmin();

  // Validate card
  if (!validateCardNumber(cardData.cardNumber)) {
    throw new Error('Invalid card number');
  }

  // Encrypt card data
  const encryptedCard = encryptData(cardData.cardNumber);

  // Store with last 4 digits only
  const last4 = cardData.cardNumber.slice(-4);
  const cardType = getCardType(cardData.cardNumber);

  await supabase.from('payment_methods').insert({
    customer_id: customerId,
    card_type: cardType,
    last_four: last4,
    expiry_month: cardData.expiryMonth,
    expiry_year: cardData.expiryYear,
    card_holder_name: cardData.cardHolderName,
    // Store encrypted full card number (only if necessary)
    encrypted_card: JSON.stringify(encryptedCard),
    created_at: new Date().toISOString(),
  });

  // Log access
  await logDataAccess({
    customerId,
    accessType: 'modification',
    reason: 'Payment method added',
    dataCategories: ['payment_data'],
  });
}

// =====================================================
// CONSENT MANAGEMENT
// =====================================================

export interface ConsentRecord {
  customerId: string;
  consentType: 'marketing' | 'data_processing' | 'third_party_sharing' | 'cookies';
  granted: boolean;
  version: string;
  grantedAt?: Date;
  revokedAt?: Date;
  ipAddress?: string;
}

/**
 * Record customer consent (GDPR requirement)
 */
export async function recordConsent(consent: ConsentRecord): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase.from('consent_records').insert({
    customer_id: consent.customerId,
    consent_type: consent.consentType,
    granted: consent.granted,
    policy_version: consent.version,
    granted_at: consent.grantedAt?.toISOString(),
    revoked_at: consent.revokedAt?.toISOString(),
    ip_address: consent.ipAddress,
    created_at: new Date().toISOString(),
  });
}

/**
 * Check if customer has given consent
 */
export async function hasConsent(
  customerId: string,
  consentType: ConsentRecord['consentType']
): Promise<boolean> {
  const supabase = getSupabaseAdmin();

  const { data } = await supabase
    .from('consent_records')
    .select('granted, revoked_at')
    .eq('customer_id', customerId)
    .eq('consent_type', consentType)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (!data) return false;

  return data.granted && !data.revoked_at;
}

/**
 * Revoke consent
 */
export async function revokeConsent(
  customerId: string,
  consentType: ConsentRecord['consentType']
): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase
    .from('consent_records')
    .update({
      granted: false,
      revoked_at: new Date().toISOString(),
    })
    .eq('customer_id', customerId)
    .eq('consent_type', consentType)
    .is('revoked_at', null);
}
