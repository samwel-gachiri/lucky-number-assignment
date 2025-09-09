import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  generateUUID,
  createBrowserFingerprint,
  hashFingerprint,
  getUserId,
  validateFingerprint,
  storeAssignedNumber,
  getStoredAssignedNumber,
  clearUserData,
} from '../userIdentification';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock navigator and screen
Object.defineProperty(window, 'navigator', {
  value: {
    userAgent: 'Mozilla/5.0 (Test Browser)',
    language: 'en-US',
    platform: 'Test Platform',
  },
});

Object.defineProperty(window, 'screen', {
  value: {
    width: 1920,
    height: 1080,
  },
});

// Mock Intl
Object.defineProperty(window, 'Intl', {
  value: {
    DateTimeFormat: () => ({
      resolvedOptions: () => ({ timeZone: 'America/New_York' }),
    }),
  },
});

describe('userIdentification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateUUID', () => {
    it('should generate a valid UUID v4 format', () => {
      const uuid = generateUUID();
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(uuid).toMatch(uuidRegex);
    });

    it('should generate unique UUIDs', () => {
      const uuid1 = generateUUID();
      const uuid2 = generateUUID();
      expect(uuid1).not.toBe(uuid2);
    });
  });

  describe('createBrowserFingerprint', () => {
    it('should create a fingerprint with all required properties', () => {
      const fingerprint = createBrowserFingerprint();
      
      expect(fingerprint).toHaveProperty('userAgent');
      expect(fingerprint).toHaveProperty('screenResolution');
      expect(fingerprint).toHaveProperty('timezone');
      expect(fingerprint).toHaveProperty('language');
      expect(fingerprint).toHaveProperty('platform');
    });

    it('should return consistent fingerprint for same browser', () => {
      const fingerprint1 = createBrowserFingerprint();
      const fingerprint2 = createBrowserFingerprint();
      expect(fingerprint1).toEqual(fingerprint2);
    });
  });

  describe('hashFingerprint', () => {
    it('should generate consistent hash for same fingerprint', () => {
      const fingerprint = createBrowserFingerprint();
      const hash1 = hashFingerprint(fingerprint);
      const hash2 = hashFingerprint(fingerprint);
      expect(hash1).toBe(hash2);
    });

    it('should generate different hashes for different fingerprints', () => {
      const fingerprint1 = createBrowserFingerprint();
      const fingerprint2 = { ...fingerprint1, userAgent: 'Different Browser' };
      
      const hash1 = hashFingerprint(fingerprint1);
      const hash2 = hashFingerprint(fingerprint2);
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('getUserId', () => {
    it('should return existing user ID from localStorage', () => {
      const existingId = 'existing-user-id';
      localStorageMock.getItem.mockReturnValue(existingId);
      
      const userId = getUserId();
      expect(userId).toBe(existingId);
      expect(localStorageMock.getItem).toHaveBeenCalledWith('lucky_number_user_id');
    });

    it('should create new user ID when none exists', () => {
      localStorageMock.getItem.mockReturnValue(null);
      
      const userId = getUserId();
      expect(userId).toBeTruthy();
      expect(userId).toContain('-');
      expect(localStorageMock.setItem).toHaveBeenCalledWith('lucky_number_user_id', userId);
    });

    it('should handle localStorage errors gracefully', () => {
      localStorageMock.getItem.mockReturnValue(null);
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('Storage error');
      });
      
      const userId = getUserId();
      expect(userId).toBeTruthy();
    });
  });

  describe('validateFingerprint', () => {
    it('should return false when no stored fingerprint exists', () => {
      localStorageMock.getItem.mockReturnValue(null);
      
      const isValid = validateFingerprint();
      expect(isValid).toBe(false);
    });

    it('should return true for matching fingerprint', () => {
      const fingerprint = createBrowserFingerprint();
      localStorageMock.getItem.mockReturnValue(JSON.stringify(fingerprint));
      
      const isValid = validateFingerprint();
      expect(isValid).toBe(true);
    });

    it('should handle JSON parse errors gracefully', () => {
      localStorageMock.getItem.mockReturnValue('invalid-json');
      
      const isValid = validateFingerprint();
      expect(isValid).toBe(false);
    });
  });

  describe('storeAssignedNumber and getStoredAssignedNumber', () => {
    it('should store and retrieve assigned number', () => {
      const number = 7;
      localStorageMock.getItem.mockReturnValue('7');
      
      storeAssignedNumber(number);
      const retrieved = getStoredAssignedNumber();
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith('lucky_number_assigned', '7');
      expect(retrieved).toBe(7);
    });

    it('should return null when no number is stored', () => {
      localStorageMock.getItem.mockReturnValue(null);
      
      const retrieved = getStoredAssignedNumber();
      expect(retrieved).toBe(null);
    });

    it('should handle storage errors gracefully', () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('Storage error');
      });
      localStorageMock.getItem.mockImplementation(() => {
        throw new Error('Storage error');
      });
      
      storeAssignedNumber(5);
      const retrieved = getStoredAssignedNumber();
      expect(retrieved).toBe(null);
    });
  });

  describe('clearUserData', () => {
    it('should remove all stored user data', () => {
      clearUserData();
      
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('lucky_number_user_id');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('lucky_number_fingerprint');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('lucky_number_assigned');
    });

    it('should handle removal errors gracefully', () => {
      localStorageMock.removeItem.mockImplementation(() => {
        throw new Error('Removal error');
      });
      
      expect(() => clearUserData()).not.toThrow();
    });
  });
});