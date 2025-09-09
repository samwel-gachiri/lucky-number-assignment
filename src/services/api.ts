/**
 * API service layer with automatic retry logic and error handling
 */

import { 
  AssignNumberResponse, 
  CheckNumberResponse, 
  StatusResponse,
  LuckyNumberError 
} from '../types';

/**
 * API configuration
 */
const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || '',
  TIMEOUT: 10000, // 10 seconds
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 second
} as const;

/**
 * HTTP error class
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Retry configuration
 */
interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffFactor: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: API_CONFIG.MAX_RETRIES,
  baseDelay: API_CONFIG.RETRY_DELAY,
  maxDelay: 10000,
  backoffFactor: 2,
};

/**
 * Calculate exponential backoff delay
 */
function calculateDelay(attempt: number, config: RetryConfig): number {
  const delay = config.baseDelay * Math.pow(config.backoffFactor, attempt);
  return Math.min(delay, config.maxDelay);
}

/**
 * Sleep utility
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Check if error is retryable
 */
function isRetryableError(error: any): boolean {
  if (error instanceof ApiError) {
    // Retry on server errors (5xx) and some client errors
    return error.statusCode >= 500 || error.statusCode === 429 || error.statusCode === 408;
  }
  
  // Retry on network errors
  return error.name === 'TypeError' || error.message.includes('fetch');
}

/**
 * Generic fetch wrapper with timeout
 */
async function fetchWithTimeout(
  url: string, 
  options: RequestInit = {}, 
  timeout: number = API_CONFIG.TIMEOUT
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

/**
 * Generic API request with retry logic
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG
): Promise<T> {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  let lastError: Error | undefined;
  
  for (let attempt = 0; attempt <= retryConfig.maxRetries; attempt++) {
    try {
      const response = await fetchWithTimeout(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new ApiError(
          errorData.message || `HTTP ${response.status}: ${response.statusText}`,
          response.status,
          errorData.error
        );
      }
      
      const data = await response.json();
      return data as T;
      
    } catch (error) {
      lastError = error as Error;
      
      // Don't retry on the last attempt or non-retryable errors
      if (attempt === retryConfig.maxRetries || !isRetryableError(error)) {
        break;
      }
      
      // Wait before retrying
      const delay = calculateDelay(attempt, retryConfig);
      await sleep(delay);
      
      console.warn(`API request failed (attempt ${attempt + 1}/${retryConfig.maxRetries + 1}), retrying in ${delay}ms:`, error);
    }
  }
  
  // Convert to LuckyNumberError for consistency
  if (lastError && lastError instanceof ApiError) {
    throw new LuckyNumberError(lastError.message, lastError.code || 'API_ERROR', lastError.statusCode);
  }
  
  throw new LuckyNumberError(
    'Network error: Please check your connection and try again',
    'NETWORK_ERROR',
    0
  );
}

/**
 * API service functions
 */
export const apiService = {
  /**
   * Assign a number to a user
   */
  async assignNumber(userId: string): Promise<AssignNumberResponse> {
    return apiRequest<AssignNumberResponse>(
      `/api/assign-number?userId=${encodeURIComponent(userId)}`,
      { method: 'GET' }
    );
  },

  /**
   * Check if user has an existing assignment
   */
  async checkNumber(userId: string): Promise<CheckNumberResponse> {
    return apiRequest<CheckNumberResponse>(
      `/api/check-number/${encodeURIComponent(userId)}`,
      { method: 'GET' }
    );
  },

  /**
   * Get system status
   */
  async getStatus(options?: { includeHealth?: boolean; detailed?: boolean }): Promise<StatusResponse> {
    const params = new URLSearchParams();
    if (options?.includeHealth) params.set('includeHealth', 'true');
    if (options?.detailed) params.set('detailed', 'true');
    
    const query = params.toString();
    const endpoint = `/api/status${query ? `?${query}` : ''}`;
    
    return apiRequest<StatusResponse>(endpoint, { method: 'GET' });
  },
};

/**
 * Request interceptor for adding common headers
 */
export function addRequestInterceptor(_interceptor: (options: RequestInit) => RequestInit): void {
  // This would be implemented if we were using a more sophisticated HTTP client
  console.warn('Request interceptors not implemented in this simple fetch wrapper');
}

/**
 * Response interceptor for handling common response patterns
 */
export function addResponseInterceptor<T>(
  _interceptor: (response: T) => T
): void {
  // This would be implemented if we were using a more sophisticated HTTP client
  console.warn('Response interceptors not implemented in this simple fetch wrapper');
}

/**
 * Utility to check API health
 */
export async function checkApiHealth(): Promise<boolean> {
  try {
    await apiService.getStatus({ includeHealth: true });
    return true;
  } catch (error) {
    console.error('API health check failed:', error);
    return false;
  }
}

/**
 * Utility to get network status
 */
export function getNetworkStatus(): {
  isOnline: boolean;
  connectionType?: string;
} {
  return {
    isOnline: navigator.onLine,
    connectionType: (navigator as any).connection?.effectiveType,
  };
}

/**
 * Event listener for network status changes
 */
export function onNetworkStatusChange(callback: (isOnline: boolean) => void): () => void {
  const handleOnline = () => callback(true);
  const handleOffline = () => callback(false);
  
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  
  // Return cleanup function
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}