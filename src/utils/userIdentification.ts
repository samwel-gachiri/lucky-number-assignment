/**
 * User identification utilities for browser fingerprinting and unique ID generation
 */

export interface BrowserFingerprint {
  userAgent: string;
  screenResolution: string;
  timezone: string;
  language: string;
  platform: string;
}

/**
 * Generate a simple UUID v4
 */
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Create browser fingerprint for user identification
 */
export function createBrowserFingerprint(): BrowserFingerprint {
  return {
    userAgent: navigator.userAgent,
    screenResolution: `${screen.width}x${screen.height}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    language: navigator.language,
    platform: navigator.platform,
  };
}

/**
 * Generate a hash from browser fingerprint
 */
export function hashFingerprint(fingerprint: BrowserFingerprint): string {
  const combined = Object.values(fingerprint).join('|');
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

/**
 * Storage keys for localStorage
 */
const STORAGE_KEYS = {
  USER_ID: 'lucky_number_user_id',
  FINGERPRINT: 'lucky_number_fingerprint',
  ASSIGNED_NUMBER: 'lucky_number_assigned',
} as const;

/**
 * Get or create a unique user identifier
 */
export function getUserId(): string {
  // Try to get existing user ID from localStorage
  const existingUserId = localStorage.getItem(STORAGE_KEYS.USER_ID);
  if (existingUserId) {
    return existingUserId;
  }

  // Create new user ID based on fingerprint + UUID
  const fingerprint = createBrowserFingerprint();
  const fingerprintHash = hashFingerprint(fingerprint);
  const uuid = generateUUID();
  const userId = `${fingerprintHash}-${uuid}`;

  // Store in localStorage
  try {
    localStorage.setItem(STORAGE_KEYS.USER_ID, userId);
    localStorage.setItem(STORAGE_KEYS.FINGERPRINT, JSON.stringify(fingerprint));
  } catch (error) {
    console.warn('Failed to store user ID in localStorage:', error);
  }

  return userId;
}

/**
 * Get stored browser fingerprint
 */
export function getStoredFingerprint(): BrowserFingerprint | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.FINGERPRINT);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.warn('Failed to retrieve fingerprint from localStorage:', error);
    return null;
  }
}

/**
 * Check if current browser matches stored fingerprint
 */
export function validateFingerprint(): boolean {
  const stored = getStoredFingerprint();
  if (!stored) return false;

  const current = createBrowserFingerprint();
  
  // Allow some flexibility for screen resolution and user agent changes
  return (
    stored.timezone === current.timezone &&
    stored.language === current.language &&
    stored.platform === current.platform
  );
}

/**
 * Store assigned number locally
 */
export function storeAssignedNumber(number: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ASSIGNED_NUMBER, number.toString());
  } catch (error) {
    console.warn('Failed to store assigned number:', error);
  }
}

/**
 * Get locally stored assigned number
 */
export function getStoredAssignedNumber(): number | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.ASSIGNED_NUMBER);
    return stored ? parseInt(stored, 10) : null;
  } catch (error) {
    console.warn('Failed to retrieve assigned number:', error);
    return null;
  }
}

/**
 * Clear all stored user data
 */
export function clearUserData(): void {
  try {
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  } catch (error) {
    console.warn('Failed to clear user data:', error);
  }
}