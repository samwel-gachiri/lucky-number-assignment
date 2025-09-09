/**
 * Validation utilities for data integrity
 */

import { 
  NumberAssignment, 
  ValidationResult, 
  TOTAL_NUMBERS, 
  AVAILABLE_NUMBERS 
} from '../types';

/**
 * Validate if a number is within the valid range (1-12)
 */
export function isValidLuckyNumber(number: number): boolean {
  return Number.isInteger(number) && number >= 1 && number <= TOTAL_NUMBERS;
}

/**
 * Validate user ID format
 */
export function isValidUserId(userId: string): boolean {
  if (!userId || typeof userId !== 'string') {
    return false;
  }
  
  // Should contain at least one hyphen and be reasonable length
  return userId.length >= 10 && userId.length <= 100 && userId.includes('-');
}

/**
 * Validate IP address format (basic validation)
 */
export function isValidIpAddress(ip: string): boolean {
  if (!ip || typeof ip !== 'string') {
    return false;
  }
  
  // Basic IPv4 validation
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  // Basic IPv6 validation (simplified)
  const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
  
  return ipv4Regex.test(ip) || ipv6Regex.test(ip) || ip === 'localhost';
}

/**
 * Validate user agent string
 */
export function isValidUserAgent(userAgent: string): boolean {
  return typeof userAgent === 'string' && userAgent.length > 0 && userAgent.length <= 500;
}

/**
 * Validate date string or Date object
 */
export function isValidDate(date: Date | string): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj instanceof Date && !isNaN(dateObj.getTime());
}

/**
 * Validate NumberAssignment object
 */
export function validateNumberAssignment(assignment: Partial<NumberAssignment>): ValidationResult {
  const errors: string[] = [];

  if (!assignment.userId || !isValidUserId(assignment.userId)) {
    errors.push('Invalid user ID format');
  }

  if (assignment.number === undefined || !isValidLuckyNumber(assignment.number)) {
    errors.push('Invalid lucky number (must be 1-12)');
  }

  if (!assignment.assignedAt || !isValidDate(assignment.assignedAt)) {
    errors.push('Invalid assignment date');
  }

  if (!assignment.ipAddress || !isValidIpAddress(assignment.ipAddress)) {
    errors.push('Invalid IP address');
  }

  if (!assignment.userAgent || !isValidUserAgent(assignment.userAgent)) {
    errors.push('Invalid user agent');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate array of assigned numbers
 */
export function validateAssignedNumbers(numbers: number[]): ValidationResult {
  const errors: string[] = [];

  if (!Array.isArray(numbers)) {
    errors.push('Assigned numbers must be an array');
    return { isValid: false, errors };
  }

  // Check for duplicates
  const uniqueNumbers = new Set(numbers);
  if (uniqueNumbers.size !== numbers.length) {
    errors.push('Duplicate numbers found in assigned numbers');
  }

  // Check if all numbers are valid
  for (const number of numbers) {
    if (!isValidLuckyNumber(number)) {
      errors.push(`Invalid number found: ${number}`);
    }
  }

  // Check if count doesn't exceed total available
  if (numbers.length > TOTAL_NUMBERS) {
    errors.push(`Too many numbers assigned (${numbers.length}/${TOTAL_NUMBERS})`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate that a number is available for assignment
 */
export function isNumberAvailable(number: number, assignedNumbers: number[]): boolean {
  return isValidLuckyNumber(number) && !assignedNumbers.includes(number);
}

/**
 * Get available numbers from assigned numbers list
 */
export function getAvailableNumbers(assignedNumbers: number[]): number[] {
  return AVAILABLE_NUMBERS.filter(num => !assignedNumbers.includes(num));
}

/**
 * Sanitize user input string
 */
export function sanitizeString(input: string, maxLength: number = 100): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return input
    .trim()
    .slice(0, maxLength)
    .replace(/[<>\"'&]/g, ''); // Basic XSS prevention
}

/**
 * Validate API response structure
 */
export function validateApiResponse(response: any, requiredFields: string[]): ValidationResult {
  const errors: string[] = [];

  if (!response || typeof response !== 'object') {
    errors.push('Response must be an object');
    return { isValid: false, errors };
  }

  for (const field of requiredFields) {
    if (!(field in response)) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}