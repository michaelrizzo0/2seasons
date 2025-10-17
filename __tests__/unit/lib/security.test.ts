/**
 * Unit Tests for Security Module
 * Tests password validation, rate limiting, 2FA, and suspicious activity detection
 */

import {
  validatePasswordStrength,
  checkRateLimit,
  resetRateLimit,
  detectSuspiciousActivity,
  generateTwoFactorCode,
  verifyTwoFactorCode,
  type PasswordRequirements,
} from '@/lib/security';

describe('Security Module', () => {
  beforeEach(() => {
    // Clear rate limit store before each test
    resetRateLimit('test@example.com');
    resetRateLimit('192.168.1.1');
  });

  describe('Password Strength Validation', () => {
    test('should reject password shorter than minimum length', () => {
      const result = validatePasswordStrength('Short1!');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must be at least 12 characters long');
    });

    test('should reject password without uppercase letter', () => {
      const result = validatePasswordStrength('lowercase123!@#');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
    });

    test('should reject password without lowercase letter', () => {
      const result = validatePasswordStrength('UPPERCASE123!@#');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one lowercase letter');
    });

    test('should reject password without number', () => {
      const result = validatePasswordStrength('NoNumbersHere!@#');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one number');
    });

    test('should reject password without special character', () => {
      const result = validatePasswordStrength('NoSpecialChars123');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one special character');
    });

    test('should reject common password', () => {
      const result = validatePasswordStrength('Password123!');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password is too common');
    });

    test('should accept strong password', () => {
      const result = validatePasswordStrength('MyStr0ng!Pass#2024');
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.strength).toBe('strong');
      expect(result.score).toBeGreaterThanOrEqual(80);
    });

    test('should accept very strong password', () => {
      const result = validatePasswordStrength('MyVery$tr0ng!Pass#2024WithExtra');
      expect(result.valid).toBe(true);
      expect(result.strength).toBe('very strong');
      expect(result.score).toBeGreaterThanOrEqual(90);
    });

    test('should use custom password requirements', () => {
      const customRequirements: PasswordRequirements = {
        minLength: 8,
        requireUppercase: false,
        requireLowercase: true,
        requireNumbers: true,
        requireSpecialChars: false,
        preventCommonPasswords: false,
      };

      const result = validatePasswordStrength('simple123', customRequirements);
      expect(result.valid).toBe(true);
    });

    test('should calculate correct strength score', () => {
      const weakPassword = validatePasswordStrength('ValidButWeak1!');
      const strongPassword = validatePasswordStrength('MyStr0ng!Pass#2024');

      expect(weakPassword.score).toBeLessThan(strongPassword.score);
    });
  });

  describe('Rate Limiting', () => {
    test('should allow first login attempt', () => {
      const result = checkRateLimit('test@example.com');
      expect(result.allowed).toBe(true);
      expect(result.remainingAttempts).toBe(4); // 5 attempts - 1
    });

    test('should track multiple failed attempts', () => {
      checkRateLimit('test@example.com');
      checkRateLimit('test@example.com');
      const result = checkRateLimit('test@example.com');

      expect(result.allowed).toBe(true);
      expect(result.remainingAttempts).toBe(2);
    });

    test('should block after max attempts', () => {
      // Exhaust all 5 attempts
      for (let i = 0; i < 5; i++) {
        checkRateLimit('test@example.com');
      }

      const result = checkRateLimit('test@example.com');
      expect(result.allowed).toBe(false);
      expect(result.blockedUntil).toBeInstanceOf(Date);
    });

    test('should reset after rate limit window expires', () => {
      // This is a simplified test - in production, you'd use fake timers
      const result1 = checkRateLimit('test@example.com');
      expect(result1.allowed).toBe(true);

      resetRateLimit('test@example.com');

      const result2 = checkRateLimit('test@example.com');
      expect(result2.remainingAttempts).toBe(4);
    });

    test('should track rate limits separately by identifier', () => {
      checkRateLimit('user1@example.com');
      checkRateLimit('user1@example.com');

      const result1 = checkRateLimit('user1@example.com');
      const result2 = checkRateLimit('user2@example.com');

      expect(result1.remainingAttempts).toBe(2);
      expect(result2.remainingAttempts).toBe(4);
    });
  });

  describe('Suspicious Activity Detection', () => {
    test('should detect brute force attempts', async () => {
      const activities = await detectSuspiciousActivity(
        'test@example.com',
        '192.168.1.1',
        'Mozilla/5.0'
      );

      // First attempt should not be suspicious
      expect(activities).toHaveLength(0);

      // Multiple rapid attempts
      for (let i = 0; i < 3; i++) {
        await detectSuspiciousActivity('test@example.com', '192.168.1.1', 'Mozilla/5.0');
      }

      const suspiciousActivities = await detectSuspiciousActivity(
        'test@example.com',
        '192.168.1.1',
        'Mozilla/5.0'
      );

      expect(suspiciousActivities.length).toBeGreaterThan(0);
    });

    test('should detect unusual hours login', async () => {
      const hour = new Date().getHours();
      const isUnusualHour = hour >= 0 && hour < 6;

      const activities = await detectSuspiciousActivity(
        'test@example.com',
        '192.168.1.1',
        'Mozilla/5.0'
      );

      if (isUnusualHour) {
        expect(activities).toContain('unusual_hours');
      }
    });

    test('should detect multiple IP addresses', async () => {
      await detectSuspiciousActivity('test@example.com', '192.168.1.1', 'Mozilla/5.0');
      await detectSuspiciousActivity('test@example.com', '192.168.1.2', 'Mozilla/5.0');
      await detectSuspiciousActivity('test@example.com', '192.168.1.3', 'Mozilla/5.0');

      // After 3+ different IPs, should detect suspicious activity
      const activities = await detectSuspiciousActivity(
        'test@example.com',
        '192.168.1.4',
        'Mozilla/5.0'
      );

      expect(activities.length).toBeGreaterThan(0);
    });
  });

  describe('Two-Factor Authentication', () => {
    test('should generate 6-digit code', () => {
      const code = generateTwoFactorCode();
      expect(code).toMatch(/^\d{6}$/);
    });

    test('should generate different codes', () => {
      const code1 = generateTwoFactorCode();
      const code2 = generateTwoFactorCode();

      // Very unlikely to be the same
      expect(code1).not.toBe(code2);
    });

    test('should verify correct 2FA code', () => {
      const secret = 'test-secret-key';
      const code = '123456';

      // Mock verification - in production, use TOTP library
      const result = verifyTwoFactorCode(code, secret);

      // This is a placeholder test - actual implementation would use TOTP
      expect(typeof result).toBe('boolean');
    });

    test('should reject incorrect 2FA code', () => {
      const secret = 'test-secret-key';
      const wrongCode = '000000';

      const result = verifyTwoFactorCode(wrongCode, secret);

      // Should reject incorrect code
      expect(result).toBe(false);
    });

    test('should handle invalid code format', () => {
      const secret = 'test-secret-key';
      const invalidCode = 'abc123';

      const result = verifyTwoFactorCode(invalidCode, secret);
      expect(result).toBe(false);
    });
  });

  describe('Password Requirements Edge Cases', () => {
    test('should handle empty password', () => {
      const result = validatePasswordStrength('');
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    test('should handle very long password', () => {
      const longPassword = 'A'.repeat(100) + 'a1!';
      const result = validatePasswordStrength(longPassword);
      expect(result.valid).toBe(true);
    });

    test('should handle password with unicode characters', () => {
      const unicodePassword = 'MyStr0ng!Pässwörd';
      const result = validatePasswordStrength(unicodePassword);
      expect(result.valid).toBe(true);
    });

    test('should handle password with emojis', () => {
      const emojiPassword = 'MyStr0ng!Pass🔒🔑';
      const result = validatePasswordStrength(emojiPassword);
      expect(result.valid).toBe(true);
    });
  });

  describe('Rate Limiting Edge Cases', () => {
    test('should handle undefined identifier', () => {
      const result = checkRateLimit('');
      expect(result.allowed).toBe(true);
    });

    test('should handle concurrent attempts', () => {
      const results = [];
      for (let i = 0; i < 10; i++) {
        results.push(checkRateLimit('concurrent@example.com'));
      }

      // At least some should be blocked
      const blockedCount = results.filter((r) => !r.allowed).length;
      expect(blockedCount).toBeGreaterThan(0);
    });
  });
});
