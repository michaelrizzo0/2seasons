# Data Protection & Compliance Documentation

## Overview

The 2 Seasons application implements comprehensive data protection and compliance measures to meet GDPR, PCI DSS, and other regulatory requirements. This document outlines all compliance features, procedures, and best practices.

## Table of Contents

- [Regulations Covered](#regulations-covered)
- [GDPR Compliance](#gdpr-compliance)
- [PCI DSS Compliance](#pci-dss-compliance)
- [Data Encryption](#data-encryption)
- [Data Retention Policies](#data-retention-policies)
- [Consent Management](#consent-management)
- [Data Breach Procedures](#data-breach-procedures)
- [API Endpoints](#api-endpoints)
- [Database Schema](#database-schema)
- [Scheduled Jobs](#scheduled-jobs)
- [Best Practices](#best-practices)

## Regulations Covered

### GDPR (General Data Protection Regulation)
- ✅ Article 15 - Right of Access
- ✅ Article 17 - Right to Erasure ("Right to be Forgotten")
- ✅ Article 20 - Right to Data Portability
- ✅ Article 25 - Data Protection by Design and Default
- ✅ Article 30 - Records of Processing Activities
- ✅ Article 32 - Security of Processing
- ✅ Article 33/34 - Data Breach Notification

### PCI DSS (Payment Card Industry Data Security Standard)
- ✅ Requirement 3 - Protect Stored Cardholder Data
- ✅ Requirement 4 - Encrypt Transmission of Cardholder Data
- ✅ Requirement 8 - Identify and Authenticate Access
- ✅ Requirement 10 - Track and Monitor Access

### Other Regulations
- ✅ CCPA (California Consumer Privacy Act) - Similar to GDPR
- ✅ IRS Record Keeping - 7-year retention for financial records
- ✅ SOX (Sarbanes-Oxley) - Financial data integrity

## GDPR Compliance

### Article 15 - Right of Access

Customers can request all their personal data.

**Implementation:**
- API Endpoint: `POST /api/customer/export-data`
- Formats: JSON, CSV, JSON-LD
- Includes: Personal info, appointments, invoices, service history, communications

**Usage:**
```typescript
// Export customer data
const data = await exportCustomerData(customerId);

// Export as JSON
const json = await exportCustomerDataJSON(customerId);

// Export as CSV
const csv = await exportCustomerDataCSV(customerId);
```

**API Request:**
```bash
curl -X POST https://yoursite.com/api/customer/export-data \
  -H "Content-Type: application/json" \
  -d '{"customerId": "uuid", "format": "json"}'
```

### Article 17 - Right to Erasure

Customers can request deletion of their data.

**Implementation:**
- API Endpoint: `POST /api/customer/delete-account`
- Methods: Anonymization (preferred) or Hard Delete
- Protections: Retains financial records (legal requirement)
- Checks: Active appointments, unpaid invoices

**Deletion Process:**
1. Customer requests deletion
2. System checks for blockers (active services, unpaid bills)
3. If eligible, data is anonymized or deleted
4. Audit log entry created
5. Confirmation sent to customer

**Usage:**
```typescript
// Delete/anonymize customer data
await deleteCustomerData(customerId, {
  anonymize: true,        // Preferred method
  retainFinancial: true,  // Required by law
  reason: 'Customer request'
});
```

**API Request:**
```bash
curl -X POST https://yoursite.com/api/customer/delete-account \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "uuid",
    "confirmationCode": "DELETE_MY_DATA",
    "reason": "No longer need service"
  }'
```

### Article 20 - Data Portability

Customers can receive data in machine-readable format.

**Implementation:**
- API Endpoint: `GET /api/customer/data-portability`
- Format: JSON-LD (Schema.org)
- Machine-readable and human-readable
- Can be imported to other systems

**Usage:**
```typescript
// Export portable data
const portableData = await exportPortableData(customerId);
```

### GDPR Data Categories

| Category | Description | Retention | Deletion Method |
|----------|-------------|-----------|-----------------|
| Personal Info | Name, email, phone, address | 7 years | Anonymize |
| Service History | Appointments, work performed | 5 years | Anonymize |
| Financial Records | Invoices, payments | 7 years | Anonymize |
| Marketing Data | Preferences, campaigns | 2 years | Hard Delete |
| Communication Logs | Emails, SMS, calls | 3 years | Hard Delete |
| Consent Records | GDPR consents | Indefinite | Never |

## PCI DSS Compliance

### Payment Card Storage

**Requirements:**
- Never store CVV/CVC codes
- Never store full PAN (Primary Account Number) unencrypted
- Store only last 4 digits for display
- Encrypt if full PAN must be stored
- Use tokenization when possible

**Implementation:**
```typescript
// Store payment card (PCI DSS compliant)
await storePaymentCard(customerId, {
  cardNumber: '4111111111111111',
  expiryMonth: '12',
  expiryYear: '2025',
  cardHolderName: 'John Doe'
});

// Stored data:
// - card_type: "Visa"
// - last_four: "1111"
// - encrypted_card: {encrypted: "...", iv: "...", authTag: "..."}
// - CVV is NEVER stored
```

### Card Number Validation

```typescript
// Validate card number (Luhn algorithm)
const isValid = validateCardNumber('4111111111111111'); // true

// Get card type
const type = getCardType('4111111111111111'); // "Visa"

// Mask card number for display
const masked = maskCardNumber('4111111111111111'); // "************1111"
```

### PCI DSS Best Practices

1. **Never log sensitive card data**
2. **Use HTTPS for all card transmissions**
3. **Implement strong access controls**
4. **Regularly update security patches**
5. **Maintain audit logs**
6. **Use a PCI-compliant payment processor** (Stripe, PayPal)

## Data Encryption

### Encryption at Rest

Uses AES-256-GCM encryption for sensitive data.

```typescript
// Encrypt sensitive data
const encrypted = encryptData('sensitive information');
// Returns: { encrypted: "...", iv: "...", authTag: "..." }

// Decrypt data
const decrypted = decryptData(encrypted);
// Returns: "sensitive information"

// One-way hash (for comparison only)
const hash = hashSensitiveData('password123');
```

### Encryption Keys

**Environment Variable:**
```bash
DATA_ENCRYPTION_KEY=your-secure-32-byte-key-here
```

**⚠️ CRITICAL:** Never commit encryption keys to version control!

### What Should Be Encrypted

- Payment card numbers
- Social Security Numbers (if stored)
- Bank account numbers
- Passwords (hashed, not encrypted)
- Sensitive customer notes
- Proprietary business data

## Data Retention Policies

### Default Retention Periods

| Data Type | Retention Period | Legal Basis |
|-----------|-----------------|-------------|
| Customer Data | 7 years | IRS requirements |
| Financial Records | 7 years | Tax law |
| Service Records | 5 years | Warranty/liability |
| Marketing Data | 2 years | Consent-based |
| Communication Logs | 3 years | Business necessity |
| Failed Login Attempts | 90 days | Security monitoring |

### Automated Retention

Run retention policies automatically:

```typescript
// Apply retention policies
const result = await applyRetentionPolicies();
// Returns: { processed: 150, anonymized: 10, deleted: 140 }
```

**Schedule:** Weekly (recommended)

```bash
# Add to cron job
0 2 * * 0 npm run db:apply-retention
```

### Manual Data Review

Before deletion, review:
1. Legal holds (litigation, investigations)
2. Regulatory requirements
3. Business needs
4. Customer disputes

## Consent Management

### Consent Types

- `marketing` - Email/SMS marketing
- `data_processing` - Data analysis and profiling
- `third_party_sharing` - Sharing with partners
- `cookies` - Cookie tracking and analytics

### Recording Consent

```typescript
// Record consent
await recordConsent({
  customerId: 'uuid',
  consentType: 'marketing',
  granted: true,
  version: '2.0',
  grantedAt: new Date(),
  ipAddress: '192.168.1.1'
});

// Check consent
const hasConsent = await hasConsent(customerId, 'marketing'); // true/false

// Revoke consent
await revokeConsent(customerId, 'marketing');
```

### Consent Requirements

✅ **Valid Consent Must Be:**
- Freely given
- Specific and informed
- Unambiguous
- Easy to withdraw
- Documented with timestamp and IP

❌ **Invalid Consent:**
- Pre-ticked boxes
- Bundled consents
- Implied or assumed
- Forced (required for service)

## Data Breach Procedures

### Detection

Monitor for:
- Unauthorized access
- Data exfiltration
- System compromises
- Lost/stolen devices
- Employee violations

### Notification Timeline

| Action | Timeline |
|--------|----------|
| Detect breach | Immediate |
| Assess scope | Within 24 hours |
| Notify authorities (if required) | Within 72 hours |
| Notify customers (if required) | Without undue delay |
| Document incident | Ongoing |

### Breach Logging

```typescript
// Log data breach
await supabase.from('data_breach_log').insert({
  breach_type: 'unauthorized_access',
  severity: 'high',
  detected_at: new Date().toISOString(),
  description: 'Unauthorized access to customer database',
  affected_customers: ['uuid1', 'uuid2'],
  affected_data_categories: ['personal_info', 'service_history'],
  detection_method: 'intrusion_detection_system'
});
```

### Response Checklist

- [ ] Contain the breach immediately
- [ ] Assess what data was compromised
- [ ] Identify affected customers
- [ ] Determine if notification is required
- [ ] Notify data protection authority (if required)
- [ ] Notify affected customers
- [ ] Document everything
- [ ] Investigate root cause
- [ ] Implement remediation
- [ ] Review and improve security

## API Endpoints

### Customer Data Export
```
POST /api/customer/export-data
GET  /api/customer/export-data?customerId=uuid&token=xxx&format=json
```

**Parameters:**
- `customerId` (required) - Customer UUID
- `format` - `json` or `csv` (default: `json`)
- `verificationToken` - Auth token for customer

**Response:**
- JSON or CSV file download
- Includes all customer data
- GDPR Article 15 compliant

### Account Deletion
```
POST /api/customer/delete-account
GET  /api/customer/delete-account?customerId=uuid
```

**POST Parameters:**
- `customerId` (required)
- `confirmationCode` - Must be `"DELETE_MY_DATA"`
- `reason` - Deletion reason (optional)
- `options.anonymize` - Default `true`
- `options.retainFinancial` - Default `true`

**GET Response:**
- Checks deletion eligibility
- Returns blockers (active appointments, unpaid invoices)

### Data Portability
```
POST /api/customer/data-portability
GET  /api/customer/data-portability?customerId=uuid&token=xxx
```

**Parameters:**
- `customerId` (required)
- `format` - `json-ld` (Schema.org format)
- `includeMetadata` - Default `true`

**Response:**
- JSON-LD formatted data
- Machine-readable
- GDPR Article 20 compliant

## Database Schema

### Compliance Tables

#### data_access_log
```sql
- id (UUID)
- customer_id (UUID)
- access_type (view|export|modification|deletion)
- accessed_by (UUID - employee)
- reason (TEXT)
- data_categories (TEXT[])
- ip_address, user_agent
- accessed_at (TIMESTAMP)
```

#### consent_records
```sql
- id (UUID)
- customer_id (UUID)
- consent_type (marketing|data_processing|third_party_sharing|cookies)
- granted (BOOLEAN)
- policy_version (VARCHAR)
- granted_at, revoked_at (TIMESTAMP)
- ip_address (VARCHAR)
```

#### payment_methods (PCI DSS)
```sql
- id (UUID)
- customer_id (UUID)
- card_type (VARCHAR)
- last_four (VARCHAR) - Only last 4 digits
- expiry_month, expiry_year (VARCHAR)
- encrypted_card (TEXT) - If full card storage is necessary
- is_default (BOOLEAN)
```

#### data_retention_log
```sql
- id (UUID)
- executed_at (TIMESTAMP)
- records_processed (INTEGER)
- records_anonymized (INTEGER)
- records_deleted (INTEGER)
- policies_applied (INTEGER)
```

#### data_breach_log
```sql
- id (UUID)
- breach_type (VARCHAR)
- severity (low|medium|high|critical)
- detected_at (TIMESTAMP)
- description (TEXT)
- affected_customers (UUID[])
- affected_data_categories (TEXT[])
- reported_to_authorities, customers_notified (BOOLEAN)
```

## Scheduled Jobs

### Weekly: Data Retention
```bash
npm run db:apply-retention
```

Executes:
- Deletes old failed login attempts (90 days)
- Deletes old marketing data (2 years)
- Deletes old communications (3 years)
- Anonymizes old deleted customers (7 years)

### Daily: Consent Expiry Check
```sql
SELECT * FROM consent_records
WHERE granted = TRUE
  AND created_at < NOW() - INTERVAL '2 years'
  AND consent_type = 'marketing';
```

### Monthly: Data Access Report
```sql
SELECT
  DATE_TRUNC('month', accessed_at) as month,
  access_type,
  COUNT(*) as count
FROM data_access_log
WHERE accessed_at >= NOW() - INTERVAL '12 months'
GROUP BY month, access_type
ORDER BY month DESC;
```

## Best Practices

### For Administrators

1. **Regular Audits**
   - Review data access logs monthly
   - Check consent records quarterly
   - Audit retention policy effectiveness annually

2. **Encryption Management**
   - Rotate encryption keys annually
   - Never commit keys to version control
   - Use separate keys for dev/staging/production

3. **Incident Response**
   - Maintain current contact list
   - Test incident response procedures quarterly
   - Keep breach notification templates ready

4. **Documentation**
   - Keep processing activities record up-to-date
   - Document all data transfers
   - Maintain privacy policy

### For Developers

1. **Data Minimization**
   - Only collect necessary data
   - Delete data when no longer needed
   - Anonymize where possible

2. **Security**
   - Always use HTTPS
   - Encrypt sensitive data at rest
   - Log all data access
   - Implement proper authentication

3. **Privacy by Design**
   - Build privacy into features
   - Default to most private settings
   - Make privacy controls easy to use

### For Customer Support

1. **Identity Verification**
   - Always verify customer identity before providing data
   - Use multi-factor authentication
   - Don't discuss customer data over unsecured channels

2. **Data Requests**
   - Respond to data requests within 30 days
   - Use standard procedures
   - Document all requests

3. **Consent**
   - Never assume consent
   - Make it easy to withdraw consent
   - Honor opt-outs immediately

## Monitoring & Metrics

### Key Metrics

- Data export requests per month
- Account deletion requests per month
- Consent opt-out rate
- Data access frequency by employee
- Retention policy execution success rate
- Average time to process data requests

### Alerts

Set up alerts for:
- Data export requests (>10 per day)
- Account deletions (>5 per day)
- Failed data access attempts
- Retention policy errors
- PCI DSS violations

## Migration

To set up compliance features:

```bash
# Run the compliance setup script
npm run db:setup-compliance

# Or use tsx directly
npx tsx scripts/setup-compliance-tables.ts
```

This creates:
- Compliance tables
- Retention policy functions
- Audit logging
- Consent management

## Testing Compliance

### Test Data Export
```bash
curl -X POST http://localhost:3000/api/customer/export-data \
  -H "Content-Type: application/json" \
  -d '{"customerId": "test-uuid", "format": "json"}'
```

### Test Account Deletion Eligibility
```bash
curl http://localhost:3000/api/customer/delete-account?customerId=test-uuid
```

### Test Data Portability
```bash
curl http://localhost:3000/api/customer/data-portability?customerId=test-uuid
```

## Support & Resources

### Internal Contacts
- **Data Protection Officer**: dpo@2seasonsheating.com
- **Security Team**: security@2seasonsheating.com
- **Legal**: legal@2seasonsheating.com

### External Resources
- [GDPR Official Text](https://gdpr-info.eu/)
- [PCI DSS Standards](https://www.pcisecuritystandards.org/)
- [ICO Guidance (UK)](https://ico.org.uk/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)

---

**Last Updated**: October 2025
**Version**: 1.0
**Compliance Officer**: [Name]
**Next Review Date**: January 2026
