/**
 * Comprehensive error handling utilities
 */

import { LuckyNumberError } from '../types';

/**
 * Error categories for better handling
 */
export enum ErrorCategory {
  NETWORK = 'network',
  VALIDATION = 'validation',
  SERVER = 'server',
  CLIENT = 'client',
  UNKNOWN = 'unknown',
}

/**
 * Error severity levels
 */
export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

/**
 * Enhanced error information
 */
export interface ErrorInfo {
  category: ErrorCategory;
  severity: ErrorSeverity;
  userMessage: string;
  technicalMessage: string;
  code: string;
  statusCode?: number;
  retryable: boolean;
  timestamp: Date;
  context?: Record<string, any>;
}

/**
 * Error recovery strategies
 */
export enum RecoveryStrategy {
  RETRY = 'retry',
  FALLBACK = 'fallback',
  REFRESH = 'refresh',
  REDIRECT = 'redirect',
  NONE = 'none',
}

/**
 * Recovery action definition
 */
export interface RecoveryAction {
  strategy: RecoveryStrategy;
  label: string;
  action: () => void | Promise<void>;
  primary?: boolean;
}

/**
 * Categorize error based on type and properties
 */
export function categorizeError(error: any): ErrorCategory {
  if (error instanceof LuckyNumberError) {
    switch (error.code) {
      case 'NETWORK_ERROR':
      case 'TIMEOUT_ERROR':
        return ErrorCategory.NETWORK;
      case 'INVALID_USER_ID':
      case 'INVALID_IP':
      case 'INVALID_USER_AGENT':
        return ErrorCategory.VALIDATION;
      case 'ALL_NUMBERS_ASSIGNED':
      case 'DATABASE_ERROR':
      case 'ASSIGNMENT_FAILED':
        return ErrorCategory.SERVER;
      default:
        return ErrorCategory.UNKNOWN;
    }
  }

  if (error.name === 'TypeError' && error.message.includes('fetch')) {
    return ErrorCategory.NETWORK;
  }

  if (error.statusCode) {
    if (error.statusCode >= 400 && error.statusCode < 500) {
      return ErrorCategory.CLIENT;
    }
    if (error.statusCode >= 500) {
      return ErrorCategory.SERVER;
    }
  }

  return ErrorCategory.UNKNOWN;
}

/**
 * Determine error severity
 */
export function getErrorSeverity(error: any, category: ErrorCategory): ErrorSeverity {
  if (error instanceof LuckyNumberError) {
    switch (error.code) {
      case 'ALL_NUMBERS_ASSIGNED':
        return ErrorSeverity.LOW; // Expected condition
      case 'NETWORK_ERROR':
      case 'TIMEOUT_ERROR':
        return ErrorSeverity.MEDIUM;
      case 'DATABASE_ERROR':
      case 'ASSIGNMENT_FAILED':
        return ErrorSeverity.HIGH;
      default:
        return ErrorSeverity.MEDIUM;
    }
  }

  switch (category) {
    case ErrorCategory.NETWORK:
      return ErrorSeverity.MEDIUM;
    case ErrorCategory.VALIDATION:
      return ErrorSeverity.LOW;
    case ErrorCategory.SERVER:
      return ErrorSeverity.HIGH;
    case ErrorCategory.CLIENT:
      return ErrorSeverity.MEDIUM;
    default:
      return ErrorSeverity.MEDIUM;
  }
}

/**
 * Generate user-friendly error message
 */
export function getUserMessage(error: any, category: ErrorCategory): string {
  if (error instanceof LuckyNumberError) {
    switch (error.code) {
      case 'ALL_NUMBERS_ASSIGNED':
        return 'All lucky numbers have been assigned to other users. Thank you for your interest!';
      case 'NETWORK_ERROR':
        return 'Unable to connect to our servers. Please check your internet connection and try again.';
      case 'TIMEOUT_ERROR':
        return 'The request is taking longer than expected. Please try again.';
      case 'INVALID_USER_ID':
        return 'There was an issue with your user identification. Please refresh the page.';
      case 'DATABASE_ERROR':
        return 'We\'re experiencing technical difficulties. Please try again in a few moments.';
      case 'ASSIGNMENT_FAILED':
        return 'Unable to assign your lucky number right now. Please try again.';
      default:
        return error.message || 'An unexpected error occurred. Please try again.';
    }
  }

  switch (category) {
    case ErrorCategory.NETWORK:
      return 'Connection problem. Please check your internet and try again.';
    case ErrorCategory.VALIDATION:
      return 'Invalid information provided. Please refresh the page.';
    case ErrorCategory.SERVER:
      return 'Server error. We\'re working to fix this. Please try again later.';
    case ErrorCategory.CLIENT:
      return 'Request error. Please refresh the page and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

/**
 * Check if error is retryable
 */
export function isRetryable(error: any, category: ErrorCategory): boolean {
  if (error instanceof LuckyNumberError) {
    switch (error.code) {
      case 'ALL_NUMBERS_ASSIGNED':
      case 'INVALID_USER_ID':
      case 'INVALID_IP':
      case 'INVALID_USER_AGENT':
        return false;
      case 'NETWORK_ERROR':
      case 'TIMEOUT_ERROR':
      case 'DATABASE_ERROR':
      case 'ASSIGNMENT_FAILED':
        return true;
      default:
        return true;
    }
  }

  switch (category) {
    case ErrorCategory.NETWORK:
      return true;
    case ErrorCategory.SERVER:
      return true;
    case ErrorCategory.VALIDATION:
      return false;
    case ErrorCategory.CLIENT:
      return error.statusCode !== 400; // Don't retry bad requests
    default:
      return true;
  }
}

/**
 * Create comprehensive error info
 */
export function createErrorInfo(error: any, context?: Record<string, any>): ErrorInfo {
  const category = categorizeError(error);
  const severity = getErrorSeverity(error, category);
  const userMessage = getUserMessage(error, category);
  const retryable = isRetryable(error, category);

  return {
    category,
    severity,
    userMessage,
    technicalMessage: error.message || 'Unknown error',
    code: error.code || 'UNKNOWN_ERROR',
    statusCode: error.statusCode,
    retryable,
    timestamp: new Date(),
    context,
  };
}

/**
 * Generate recovery actions based on error info
 */
export function getRecoveryActions(
  errorInfo: ErrorInfo,
  callbacks: {
    onRetry?: () => void | Promise<void>;
    onRefresh?: () => void;
    onFallback?: () => void | Promise<void>;
  }
): RecoveryAction[] {
  const actions: RecoveryAction[] = [];

  // Always provide refresh option
  actions.push({
    strategy: RecoveryStrategy.REFRESH,
    label: 'Refresh Page',
    action: callbacks.onRefresh || (() => window.location.reload()),
  });

  // Add retry if error is retryable
  if (errorInfo.retryable && callbacks.onRetry) {
    actions.unshift({
      strategy: RecoveryStrategy.RETRY,
      label: 'Try Again',
      action: callbacks.onRetry,
      primary: true,
    });
  }

  // Add fallback for specific scenarios
  if (errorInfo.category === ErrorCategory.NETWORK && callbacks.onFallback) {
    actions.push({
      strategy: RecoveryStrategy.FALLBACK,
      label: 'Use Offline Mode',
      action: callbacks.onFallback,
    });
  }

  return actions;
}

/**
 * Log error for debugging and monitoring
 */
export function logError(errorInfo: ErrorInfo): void {
  const logData = {
    timestamp: errorInfo.timestamp.toISOString(),
    category: errorInfo.category,
    severity: errorInfo.severity,
    code: errorInfo.code,
    statusCode: errorInfo.statusCode,
    message: errorInfo.technicalMessage,
    userAgent: navigator.userAgent,
    url: window.location.href,
    context: errorInfo.context,
  };

  // Console logging for development
  if (process.env.NODE_ENV === 'development') {
    console.group(`🚨 Error [${errorInfo.severity.toUpperCase()}]`);
    console.error('User Message:', errorInfo.userMessage);
    console.error('Technical Message:', errorInfo.technicalMessage);
    console.error('Full Details:', logData);
    console.groupEnd();
  }

  // In production, you would send this to your error monitoring service
  // Example: sendToErrorService(logData);
}

/**
 * Error boundary helper for React components
 */
export function handleComponentError(
  error: Error,
  errorInfo: React.ErrorInfo,
  componentName: string
): ErrorInfo {
  const context = {
    componentName,
    componentStack: errorInfo.componentStack,
    errorBoundary: true,
  };

  const errorInfoObj = createErrorInfo(error, context);
  logError(errorInfoObj);
  
  return errorInfoObj;
}

/**
 * Network status utilities
 */
export function getNetworkErrorMessage(isOnline: boolean): string {
  if (!isOnline) {
    return 'You appear to be offline. Please check your internet connection.';
  }
  return 'Network error. Please check your connection and try again.';
}

/**
 * Validation error helpers
 */
export function createValidationError(field: string, message: string): LuckyNumberError {
  return new LuckyNumberError(
    `Validation failed for ${field}: ${message}`,
    'VALIDATION_ERROR',
    400
  );
}

/**
 * Timeout error helper
 */
export function createTimeoutError(operation: string, timeout: number): LuckyNumberError {
  return new LuckyNumberError(
    `${operation} timed out after ${timeout}ms`,
    'TIMEOUT_ERROR',
    408
  );
}

/**
 * Rate limiting error helper
 */
export function createRateLimitError(retryAfter?: number): LuckyNumberError {
  const message = retryAfter 
    ? `Too many requests. Please try again in ${retryAfter} seconds.`
    : 'Too many requests. Please try again later.';
    
  return new LuckyNumberError(message, 'RATE_LIMIT_ERROR', 429);
}