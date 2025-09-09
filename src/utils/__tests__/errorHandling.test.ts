import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  ErrorCategory,
  ErrorSeverity,
  RecoveryStrategy,
  categorizeError,
  getErrorSeverity,
  getUserMessage,
  isRetryable,
  createErrorInfo,
  getRecoveryActions,
  logError,
  handleComponentError,
  getNetworkErrorMessage,
  createValidationError,
  createTimeoutError,
  createRateLimitError,
} from '../errorHandling';
import { LuckyNumberError } from '../../types';

// Mock console methods
const mockConsole = {
  group: vi.fn(),
  groupEnd: vi.fn(),
  error: vi.fn(),
};

Object.assign(console, mockConsole);

describe('Error Handling Utilities', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('categorizeError', () => {
    it('should categorize LuckyNumberError correctly', () => {
      const networkError = new LuckyNumberError('Network failed', 'NETWORK_ERROR');
      expect(categorizeError(networkError)).toBe(ErrorCategory.NETWORK);

      const validationError = new LuckyNumberError('Invalid ID', 'INVALID_USER_ID');
      expect(categorizeError(validationError)).toBe(ErrorCategory.VALIDATION);

      const serverError = new LuckyNumberError('DB failed', 'DATABASE_ERROR');
      expect(categorizeError(serverError)).toBe(ErrorCategory.SERVER);
    });

    it('should categorize fetch errors as network', () => {
      const fetchError = new TypeError('fetch failed');
      expect(categorizeError(fetchError)).toBe(ErrorCategory.NETWORK);
    });

    it('should categorize by status code', () => {
      const clientError = { statusCode: 400, message: 'Bad request' };
      expect(categorizeError(clientError)).toBe(ErrorCategory.CLIENT);

      const serverError = { statusCode: 500, message: 'Server error' };
      expect(categorizeError(serverError)).toBe(ErrorCategory.SERVER);
    });

    it('should default to unknown for unrecognized errors', () => {
      const unknownError = new Error('Something weird');
      expect(categorizeError(unknownError)).toBe(ErrorCategory.UNKNOWN);
    });
  });

  describe('getErrorSeverity', () => {
    it('should assign correct severity to LuckyNumberError', () => {
      const lowError = new LuckyNumberError('All assigned', 'ALL_NUMBERS_ASSIGNED');
      expect(getErrorSeverity(lowError, ErrorCategory.SERVER)).toBe(ErrorSeverity.LOW);

      const highError = new LuckyNumberError('DB failed', 'DATABASE_ERROR');
      expect(getErrorSeverity(highError, ErrorCategory.SERVER)).toBe(ErrorSeverity.HIGH);
    });

    it('should assign severity based on category', () => {
      const error = new Error('Generic error');
      
      expect(getErrorSeverity(error, ErrorCategory.NETWORK)).toBe(ErrorSeverity.MEDIUM);
      expect(getErrorSeverity(error, ErrorCategory.VALIDATION)).toBe(ErrorSeverity.LOW);
      expect(getErrorSeverity(error, ErrorCategory.SERVER)).toBe(ErrorSeverity.HIGH);
    });
  });

  describe('getUserMessage', () => {
    it('should provide user-friendly messages for LuckyNumberError', () => {
      const networkError = new LuckyNumberError('Fetch failed', 'NETWORK_ERROR');
      const message = getUserMessage(networkError, ErrorCategory.NETWORK);
      expect(message).toContain('internet connection');

      const allAssignedError = new LuckyNumberError('All assigned', 'ALL_NUMBERS_ASSIGNED');
      const assignedMessage = getUserMessage(allAssignedError, ErrorCategory.SERVER);
      expect(assignedMessage).toContain('All lucky numbers have been assigned');
    });

    it('should provide category-based messages for generic errors', () => {
      const error = new Error('Generic error');
      
      const networkMessage = getUserMessage(error, ErrorCategory.NETWORK);
      expect(networkMessage).toContain('Connection problem');

      const serverMessage = getUserMessage(error, ErrorCategory.SERVER);
      expect(serverMessage).toContain('Server error');
    });
  });

  describe('isRetryable', () => {
    it('should correctly identify retryable LuckyNumberError', () => {
      const retryableError = new LuckyNumberError('Network failed', 'NETWORK_ERROR');
      expect(isRetryable(retryableError, ErrorCategory.NETWORK)).toBe(true);

      const nonRetryableError = new LuckyNumberError('All assigned', 'ALL_NUMBERS_ASSIGNED');
      expect(isRetryable(nonRetryableError, ErrorCategory.SERVER)).toBe(false);
    });

    it('should handle retryability by category', () => {
      const error = new Error('Generic error');
      
      expect(isRetryable(error, ErrorCategory.NETWORK)).toBe(true);
      expect(isRetryable(error, ErrorCategory.SERVER)).toBe(true);
      expect(isRetryable(error, ErrorCategory.VALIDATION)).toBe(false);
    });

    it('should not retry 400 client errors', () => {
      const badRequestError = { statusCode: 400, message: 'Bad request' };
      expect(isRetryable(badRequestError, ErrorCategory.CLIENT)).toBe(false);

      const otherClientError = { statusCode: 401, message: 'Unauthorized' };
      expect(isRetryable(otherClientError, ErrorCategory.CLIENT)).toBe(true);
    });
  });

  describe('createErrorInfo', () => {
    it('should create comprehensive error info', () => {
      const error = new LuckyNumberError('Test error', 'TEST_ERROR', 500);
      const context = { userId: 'test-123' };
      
      const errorInfo = createErrorInfo(error, context);
      
      expect(errorInfo.category).toBe(ErrorCategory.UNKNOWN);
      expect(errorInfo.severity).toBe(ErrorSeverity.MEDIUM);
      expect(errorInfo.userMessage).toBe('Test error');
      expect(errorInfo.technicalMessage).toBe('Test error');
      expect(errorInfo.code).toBe('TEST_ERROR');
      expect(errorInfo.statusCode).toBe(500);
      expect(errorInfo.retryable).toBe(true);
      expect(errorInfo.context).toEqual(context);
      expect(errorInfo.timestamp).toBeInstanceOf(Date);
    });
  });

  describe('getRecoveryActions', () => {
    it('should generate appropriate recovery actions', () => {
      const retryableErrorInfo = {
        category: ErrorCategory.NETWORK,
        severity: ErrorSeverity.MEDIUM,
        userMessage: 'Network error',
        technicalMessage: 'Fetch failed',
        code: 'NETWORK_ERROR',
        retryable: true,
        timestamp: new Date(),
      };

      const onRetry = vi.fn();
      const onRefresh = vi.fn();
      
      const actions = getRecoveryActions(retryableErrorInfo, { onRetry, onRefresh });
      
      expect(actions).toHaveLength(2);
      expect(actions[0].strategy).toBe(RecoveryStrategy.RETRY);
      expect(actions[0].primary).toBe(true);
      expect(actions[1].strategy).toBe(RecoveryStrategy.REFRESH);
    });

    it('should not include retry for non-retryable errors', () => {
      const nonRetryableErrorInfo = {
        category: ErrorCategory.VALIDATION,
        severity: ErrorSeverity.LOW,
        userMessage: 'Validation error',
        technicalMessage: 'Invalid input',
        code: 'VALIDATION_ERROR',
        retryable: false,
        timestamp: new Date(),
      };

      const actions = getRecoveryActions(nonRetryableErrorInfo, {});
      
      expect(actions).toHaveLength(1);
      expect(actions[0].strategy).toBe(RecoveryStrategy.REFRESH);
    });

    it('should include fallback for network errors', () => {
      const networkErrorInfo = {
        category: ErrorCategory.NETWORK,
        severity: ErrorSeverity.MEDIUM,
        userMessage: 'Network error',
        technicalMessage: 'Connection failed',
        code: 'NETWORK_ERROR',
        retryable: true,
        timestamp: new Date(),
      };

      const onFallback = vi.fn();
      
      const actions = getRecoveryActions(networkErrorInfo, { onFallback });
      
      expect(actions.some(action => action.strategy === RecoveryStrategy.FALLBACK)).toBe(true);
    });
  });

  describe('logError', () => {
    it('should log error details in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const errorInfo = {
        category: ErrorCategory.NETWORK,
        severity: ErrorSeverity.HIGH,
        userMessage: 'Network error',
        technicalMessage: 'Connection failed',
        code: 'NETWORK_ERROR',
        statusCode: 500,
        retryable: true,
        timestamp: new Date(),
      };

      logError(errorInfo);

      expect(mockConsole.group).toHaveBeenCalledWith('🚨 Error [HIGH]');
      expect(mockConsole.error).toHaveBeenCalledWith('User Message:', 'Network error');
      expect(mockConsole.error).toHaveBeenCalledWith('Technical Message:', 'Connection failed');
      expect(mockConsole.groupEnd).toHaveBeenCalled();

      process.env.NODE_ENV = originalEnv;
    });

    it('should not log in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const errorInfo = {
        category: ErrorCategory.NETWORK,
        severity: ErrorSeverity.HIGH,
        userMessage: 'Network error',
        technicalMessage: 'Connection failed',
        code: 'NETWORK_ERROR',
        retryable: true,
        timestamp: new Date(),
      };

      logError(errorInfo);

      expect(mockConsole.group).not.toHaveBeenCalled();

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('handleComponentError', () => {
    it('should create error info for React component errors', () => {
      const error = new Error('Component crashed');
      const errorInfo = {
        componentStack: '\n    in Component\n    in App',
      };

      const result = handleComponentError(error, errorInfo, 'TestComponent');

      expect(result.technicalMessage).toBe('Component crashed');
      expect(result.context).toEqual({
        componentName: 'TestComponent',
        componentStack: '\n    in Component\n    in App',
        errorBoundary: true,
      });
    });
  });

  describe('utility functions', () => {
    it('should generate network error messages', () => {
      expect(getNetworkErrorMessage(false)).toContain('offline');
      expect(getNetworkErrorMessage(true)).toContain('Network error');
    });

    it('should create validation errors', () => {
      const error = createValidationError('email', 'Invalid format');
      expect(error.message).toContain('Validation failed for email');
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.statusCode).toBe(400);
    });

    it('should create timeout errors', () => {
      const error = createTimeoutError('API call', 5000);
      expect(error.message).toContain('API call timed out after 5000ms');
      expect(error.code).toBe('TIMEOUT_ERROR');
      expect(error.statusCode).toBe(408);
    });

    it('should create rate limit errors', () => {
      const error = createRateLimitError(60);
      expect(error.message).toContain('try again in 60 seconds');
      expect(error.code).toBe('RATE_LIMIT_ERROR');
      expect(error.statusCode).toBe(429);

      const errorNoRetry = createRateLimitError();
      expect(errorNoRetry.message).toContain('try again later');
    });
  });
});