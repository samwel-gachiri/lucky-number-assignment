import { describe, it, expect } from 'vitest';
import {
  isValidLuckyNumber,
  isValidUserId,
  isValidIpAddress,
  isValidUserAgent,
  isValidDate,
  validateNumberAssignment,
  validateAssignedNumbers,
  isNumberAvailable,
  getAvailableNumbers,
  sanitizeString,
  validateApiResponse,
} from '../validation';
import { NumberAssignment } from '../../types';

describe('validation', () => {
  describe('isValidLuckyNumber', () => {
    it('should return true for valid numbers 1-12', () => {
      for (let i = 1; i <= 12; i++) {
        expect(isValidLuckyNumber(i)).toBe(true);
      }
    });

    it('should return false for invalid numbers', () => {
      expect(isValidLuckyNumber(0)).toBe(false);
      expect(isValidLuckyNumber(13)).toBe(false);
      expect(isValidLuckyNumber(-1)).toBe(false);
      expect(isValidLuckyNumber(1.5)).toBe(false);
      expect(isValidLuckyNumber(NaN)).toBe(false);
    });
  });

  describe('isValidUserId', () => {
    it('should return true for valid user IDs', () => {
      expect(isValidUserId('abc123-def456')).toBe(true);
      expect(isValidUserId('fingerprint-uuid-12345')).toBe(true);
    });

    it('should return false for invalid user IDs', () => {
      expect(isValidUserId('')).toBe(false);
      expect(isValidUserId('short')).toBe(false);
      expect(isValidUserId('nohyphen')).toBe(false);
      expect(isValidUserId(null as any)).toBe(false);
      expect(isValidUserId(undefined as any)).toBe(false);
    });
  });

  describe('isValidIpAddress', () => {
    it('should return true for valid IP addresses', () => {
      expect(isValidIpAddress('192.168.1.1')).toBe(true);
      expect(isValidIpAddress('127.0.0.1')).toBe(true);
      expect(isValidIpAddress('localhost')).toBe(true);
      expect(isValidIpAddress('2001:0db8:85a3:0000:0000:8a2e:0370:7334')).toBe(true);
    });

    it('should return false for invalid IP addresses', () => {
      expect(isValidIpAddress('')).toBe(false);
      expect(isValidIpAddress('invalid')).toBe(false);
      expect(isValidIpAddress('256.256.256.256')).toBe(false);
      expect(isValidIpAddress(null as any)).toBe(false);
    });
  });

  describe('isValidUserAgent', () => {
    it('should return true for valid user agents', () => {
      expect(isValidUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe(true);
      expect(isValidUserAgent('Chrome/91.0')).toBe(true);
    });

    it('should return false for invalid user agents', () => {
      expect(isValidUserAgent('')).toBe(false);
      expect(isValidUserAgent('a'.repeat(501))).toBe(false);
      expect(isValidUserAgent(null as any)).toBe(false);
    });
  });

  describe('isValidDate', () => {
    it('should return true for valid dates', () => {
      expect(isValidDate(new Date())).toBe(true);
      expect(isValidDate('2023-01-01')).toBe(true);
      expect(isValidDate('2023-12-31T23:59:59Z')).toBe(true);
    });

    it('should return false for invalid dates', () => {
      expect(isValidDate('invalid-date')).toBe(false);
      expect(isValidDate('')).toBe(false);
      expect(isValidDate(new Date('invalid'))).toBe(false);
    });
  });

  describe('validateNumberAssignment', () => {
    const validAssignment: NumberAssignment = {
      userId: 'test-user-123',
      number: 7,
      assignedAt: new Date(),
      ipAddress: '127.0.0.1',
      userAgent: 'Mozilla/5.0 Test Browser',
    };

    it('should return valid for correct assignment', () => {
      const result = validateNumberAssignment(validAssignment);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return invalid for missing fields', () => {
      const result = validateNumberAssignment({});
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should return invalid for invalid number', () => {
      const invalidAssignment = { ...validAssignment, number: 13 };
      const result = validateNumberAssignment(invalidAssignment);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invalid lucky number (must be 1-12)');
    });
  });

  describe('validateAssignedNumbers', () => {
    it('should return valid for valid number array', () => {
      const result = validateAssignedNumbers([1, 3, 5, 7]);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return invalid for duplicate numbers', () => {
      const result = validateAssignedNumbers([1, 2, 2, 3]);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Duplicate numbers found in assigned numbers');
    });

    it('should return invalid for invalid numbers', () => {
      const result = validateAssignedNumbers([1, 13, 5]);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('Invalid number found: 13'))).toBe(true);
    });

    it('should return invalid for too many numbers', () => {
      const tooMany = Array.from({ length: 15 }, (_, i) => i + 1);
      const result = validateAssignedNumbers(tooMany);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('Too many numbers assigned'))).toBe(true);
    });
  });

  describe('isNumberAvailable', () => {
    it('should return true for available numbers', () => {
      expect(isNumberAvailable(5, [1, 2, 3])).toBe(true);
    });

    it('should return false for assigned numbers', () => {
      expect(isNumberAvailable(2, [1, 2, 3])).toBe(false);
    });

    it('should return false for invalid numbers', () => {
      expect(isNumberAvailable(13, [1, 2, 3])).toBe(false);
    });
  });

  describe('getAvailableNumbers', () => {
    it('should return correct available numbers', () => {
      const assigned = [1, 3, 5];
      const available = getAvailableNumbers(assigned);
      expect(available).toEqual([2, 4, 6, 7, 8, 9, 10, 11, 12]);
    });

    it('should return all numbers when none assigned', () => {
      const available = getAvailableNumbers([]);
      expect(available).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    });

    it('should return empty array when all assigned', () => {
      const allAssigned = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
      const available = getAvailableNumbers(allAssigned);
      expect(available).toEqual([]);
    });
  });

  describe('sanitizeString', () => {
    it('should remove dangerous characters', () => {
      const input = '<script>alert("xss")</script>';
      const result = sanitizeString(input);
      expect(result).toBe('scriptalert(xss)/script');
    });

    it('should trim whitespace', () => {
      const result = sanitizeString('  test  ');
      expect(result).toBe('test');
    });

    it('should limit length', () => {
      const longString = 'a'.repeat(200);
      const result = sanitizeString(longString, 50);
      expect(result.length).toBe(50);
    });
  });

  describe('validateApiResponse', () => {
    it('should return valid for correct response', () => {
      const response = { success: true, message: 'OK' };
      const result = validateApiResponse(response, ['success', 'message']);
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for missing fields', () => {
      const response = { success: true };
      const result = validateApiResponse(response, ['success', 'message']);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Missing required field: message');
    });

    it('should return invalid for non-object response', () => {
      const result = validateApiResponse('not an object', ['success']);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Response must be an object');
    });
  });
});