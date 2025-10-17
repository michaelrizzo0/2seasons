/**
 * Unit Tests for Data Protection Module
 * Tests GDPR compliance, PCI DSS, encryption, and data retention
 */

import {
  encryptData,
  decryptData,
  hashSensitiveData,
  maskCardNumber,
  validateCardNumber,
  getCardType,
  exportCustomerDataJSON,
  recordConsent,
  hasConsent,
  revokeConsent,
} from '@/lib/data-protection';

describe('Data Protection Module', () => {
  describe('Data Encryption', () => {
    test('should encrypt and decrypt data correctly', () => {
      const originalData = 'Sensitive information';
      const encrypted = encryptData(originalData);

      expect(encrypted).toHaveProperty('encrypted');
      expect(encrypted).toHaveProperty('iv');
      expect(encrypted).toHaveProperty('authTag');

      const decrypted = decryptData(encrypted);
      expect(decrypted).toBe(originalData);
    });

    test('should produce different encrypted values for same input', () => {
      const data = 'Test data';
      const encrypted1 = encryptData(data);
      const encrypted2 = encryptData(data);

      // IV should be different, making encrypted values different
      expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
      expect(encrypted1.iv).not.toBe(encrypted2.iv);

      // But both should decrypt to same value
      expect(decryptData(encrypted1)).toBe(data);
      expect(decryptData(encrypted2)).toBe(data);
    });

    test('should handle empty string encryption', () => {
      const encrypted = encryptData('');
      const decrypted = decryptData(encrypted);
      expect(decrypted).toBe('');
    });

    test('should handle long text encryption', () => {
      const longText = 'A'.repeat(10000);
      const encrypted = encryptData(longText);
      const decrypted = decryptData(encrypted);
      expect(decrypted).toBe(longText);
    });

    test('should handle unicode characters', () => {
      const unicode = 'Hello 世界 🌍';
      const encrypted = encryptData(unicode);
      const decrypted = decryptData(encrypted);
      expect(decrypted).toBe(unicode);
    });

    test('should throw error for invalid encrypted data', () => {
      const invalid = {
        encrypted: 'invalid',
        iv: 'invalid',
        authTag: 'invalid',
      };

      expect(() => decryptData(invalid)).toThrow();
    });
  });

  describe('One-Way Hashing', () => {
    test('should create consistent hash for same input', () => {
      const data = 'Test data';
      const hash1 = hashSensitiveData(data);
      const hash2 = hashSensitiveData(data);

      expect(hash1).toBe(hash2);
    });

    test('should create different hashes for different inputs', () => {
      const hash1 = hashSensitiveData('Data 1');
      const hash2 = hashSensitiveData('Data 2');

      expect(hash1).not.toBe(hash2);
    });

    test('should create fixed-length hash', () => {
      const hash1 = hashSensitiveData('Short');
      const hash2 = hashSensitiveData('A'.repeat(1000));

      expect(hash1.length).toBe(hash2.length);
    });

    test('should handle empty string', () => {
      const hash = hashSensitiveData('');
      expect(hash).toBeTruthy();
      expect(hash.length).toBeGreaterThan(0);
    });
  });

  describe('PCI DSS - Card Number Validation', () => {
    test('should validate correct Visa card', () => {
      expect(validateCardNumber('4111111111111111')).toBe(true);
      expect(validateCardNumber('4012888888881881')).toBe(true);
    });

    test('should validate correct Mastercard', () => {
      expect(validateCardNumber('5555555555554444')).toBe(true);
      expect(validateCardNumber('5105105105105100')).toBe(true);
    });

    test('should validate correct American Express', () => {
      expect(validateCardNumber('378282246310005')).toBe(true);
      expect(validateCardNumber('371449635398431')).toBe(true);
    });

    test('should validate correct Discover', () => {
      expect(validateCardNumber('6011111111111117')).toBe(true);
      expect(validateCardNumber('6011000990139424')).toBe(true);
    });

    test('should reject invalid card number (Luhn check)', () => {
      expect(validateCardNumber('4111111111111112')).toBe(false);
      expect(validateCardNumber('1234567890123456')).toBe(false);
    });

    test('should reject card number with non-digits', () => {
      expect(validateCardNumber('4111-1111-1111-1111')).toBe(false);
      expect(validateCardNumber('4111 1111 1111 1111')).toBe(false);
    });

    test('should reject empty or too short card number', () => {
      expect(validateCardNumber('')).toBe(false);
      expect(validateCardNumber('123')).toBe(false);
    });

    test('should reject too long card number', () => {
      expect(validateCardNumber('41111111111111111111')).toBe(false);
    });
  });

  describe('PCI DSS - Card Type Detection', () => {
    test('should detect Visa', () => {
      expect(getCardType('4111111111111111')).toBe('Visa');
      expect(getCardType('4012888888881881')).toBe('Visa');
    });

    test('should detect Mastercard', () => {
      expect(getCardType('5555555555554444')).toBe('Mastercard');
      expect(getCardType('5105105105105100')).toBe('Mastercard');
    });

    test('should detect American Express', () => {
      expect(getCardType('378282246310005')).toBe('American Express');
      expect(getCardType('371449635398431')).toBe('American Express');
    });

    test('should detect Discover', () => {
      expect(getCardType('6011111111111117')).toBe('Discover');
      expect(getCardType('6011000990139424')).toBe('Discover');
    });

    test('should return Unknown for invalid card', () => {
      expect(getCardType('1234567890123456')).toBe('Unknown');
      expect(getCardType('0000000000000000')).toBe('Unknown');
    });
  });

  describe('PCI DSS - Card Masking', () => {
    test('should mask card number correctly', () => {
      const masked = maskCardNumber('4111111111111111');
      expect(masked).toBe('************1111');
    });

    test('should preserve last 4 digits', () => {
      const masked = maskCardNumber('5555555555554444');
      expect(masked.slice(-4)).toBe('4444');
    });

    test('should handle short card numbers', () => {
      const masked = maskCardNumber('1234');
      expect(masked).toBe('1234');
    });

    test('should handle American Express', () => {
      const masked = maskCardNumber('378282246310005');
      expect(masked).toBe('***********0005');
    });

    test('should handle card number with spaces', () => {
      const masked = maskCardNumber('4111 1111 1111 1111');
      // Should strip spaces and mask
      expect(masked).toMatch(/\*+1111/);
    });
  });

  describe('GDPR - Consent Management', () => {
    test('should record consent', async () => {
      const consent = {
        customerId: 'test-customer-id',
        consentType: 'marketing' as const,
        granted: true,
        version: '1.0',
        grantedAt: new Date(),
        ipAddress: '192.168.1.1',
      };

      // This would normally interact with database
      // For unit test, we're testing the function signature
      await expect(recordConsent(consent)).resolves.not.toThrow();
    });

    test('should check consent status', async () => {
      const hasMarketingConsent = await hasConsent('test-customer-id', 'marketing');
      expect(typeof hasMarketingConsent).toBe('boolean');
    });

    test('should revoke consent', async () => {
      await expect(revokeConsent('test-customer-id', 'marketing')).resolves.not.toThrow();
    });
  });

  describe('GDPR - Data Export', () => {
    test('should export customer data as JSON', async () => {
      const customerId = 'test-customer-id';

      // Mock the export function
      // In a real test, you'd mock the database calls
      const exportedData = await exportCustomerDataJSON(customerId);

      expect(exportedData).toHaveProperty('personalInfo');
      expect(exportedData).toHaveProperty('exportedAt');
      expect(exportedData).toHaveProperty('gdprCompliance');
    });

    test('should include GDPR metadata in export', async () => {
      const exportedDataJSON = await exportCustomerDataJSON('test-customer-id');
      const exportedData = JSON.parse(exportedDataJSON);

      expect(exportedData.gdprCompliance).toHaveProperty('article');
      expect(exportedData.gdprCompliance.article).toBe('15');
    });

    test('should sanitize sensitive payment data', async () => {
      const exportedDataJSON = await exportCustomerDataJSON('test-customer-id');
      const exportedData = JSON.parse(exportedDataJSON);

      // Payment data should be masked
      if (exportedData.paymentMethods) {
        exportedData.paymentMethods.forEach((payment: { cardNumber?: string }) => {
          if (payment.cardNumber) {
            expect(payment.cardNumber).toMatch(/\*/);
          }
        });
      }
    });
  });

  describe('Edge Cases', () => {
    test('should handle null values in encryption', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect(() => encryptData(null as any)).toThrow();
    });

    test('should handle undefined values in encryption', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect(() => encryptData(undefined as any)).toThrow();
    });

    test('should handle special characters in card validation', () => {
      expect(validateCardNumber('4111@1111#1111$1111')).toBe(false);
    });

    test('should handle very long strings in hashing', () => {
      const veryLongString = 'A'.repeat(1000000);
      const hash = hashSensitiveData(veryLongString);
      expect(hash).toBeTruthy();
    });
  });

  describe('Security Properties', () => {
    test('encrypted data should not contain original plaintext', () => {
      const plaintext = 'secret password';
      const encrypted = encryptData(plaintext);

      expect(encrypted.encrypted).not.toContain(plaintext);
      expect(encrypted.iv).not.toContain(plaintext);
      expect(encrypted.authTag).not.toContain(plaintext);
    });

    test('hash should be one-way (irreversible)', () => {
      const original = 'sensitive data';
      const hash = hashSensitiveData(original);

      // Hash should be completely different from original
      expect(hash).not.toContain(original);
      expect(hash.length).toBeGreaterThan(original.length);
    });

    test('masked card should not reveal full number', () => {
      const fullCard = '4111111111111111';
      const masked = maskCardNumber(fullCard);

      // Should only show last 4 digits
      const visibleDigits = masked.replace(/\*/g, '');
      expect(visibleDigits.length).toBe(4);
    });
  });
});
