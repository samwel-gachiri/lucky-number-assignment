import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiService, ApiError, checkApiHealth, getNetworkStatus } from '../api';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock environment variables
vi.mock('../../types', async () => {
  const actual = await vi.importActual('../../types');
  return {
    ...actual,
  };
});

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('apiService.assignNumber', () => {
    it('should successfully assign a number', async () => {
      const mockResponse = {
        success: true,
        number: 7,
        message: 'Congratulations! Your lucky number is 7!',
        isComplete: false,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await apiService.assignNumber('test-user-123');

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/assign-number?userId=test-user-123',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    it('should handle API errors', async () => {
      const errorResponse = {
        success: false,
        message: 'All numbers assigned',
        error: 'ALL_NUMBERS_ASSIGNED',
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        statusText: 'Conflict',
        json: () => Promise.resolve(errorResponse),
      });

      await expect(apiService.assignNumber('test-user-123')).rejects.toThrow('All numbers assigned');
    });

    it('should retry on network errors', async () => {
      // First two calls fail, third succeeds
      mockFetch
        .mockRejectedValueOnce(new TypeError('Network error'))
        .mockRejectedValueOnce(new TypeError('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ success: true, number: 5 }),
        });

      const promise = apiService.assignNumber('test-user-123');
      
      // Fast-forward timers to skip retry delays
      await vi.runAllTimersAsync();
      
      const result = await promise;

      expect(result.number).toBe(5);
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });

    it('should not retry on client errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: () => Promise.resolve({ message: 'Invalid user ID' }),
      });

      await expect(apiService.assignNumber('invalid')).rejects.toThrow();
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('apiService.checkNumber', () => {
    it('should check existing assignment', async () => {
      const mockResponse = {
        success: true,
        number: 3,
        hasAssignment: true,
        message: 'Your lucky number is 3',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await apiService.checkNumber('test-user-123');

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/check-number/test-user-123',
        expect.objectContaining({ method: 'GET' })
      );
    });

    it('should handle user with no assignment', async () => {
      const mockResponse = {
        success: true,
        hasAssignment: false,
        message: 'No assignment found for this user',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await apiService.checkNumber('new-user');

      expect(result.hasAssignment).toBe(false);
    });
  });

  describe('apiService.getStatus', () => {
    it('should get basic status', async () => {
      const mockResponse = {
        success: true,
        availableCount: 8,
        totalAssigned: 4,
        isComplete: false,
        message: '8 lucky numbers remaining out of 12.',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await apiService.getStatus();

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/status',
        expect.objectContaining({ method: 'GET' })
      );
    });

    it('should get detailed status with options', async () => {
      const mockResponse = {
        success: true,
        availableCount: 8,
        totalAssigned: 4,
        isComplete: false,
        message: '8 lucky numbers remaining out of 12.',
        systemHealth: 'healthy',
        assignedNumbers: [1, 3, 5, 7],
        availableNumbers: [2, 4, 6, 8, 9, 10, 11, 12],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await apiService.getStatus({ 
        includeHealth: true, 
        detailed: true 
      });

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/status?includeHealth=true&detailed=true',
        expect.objectContaining({ method: 'GET' })
      );
    });
  });

  describe('error handling', () => {
    it('should handle timeout errors', async () => {
      mockFetch.mockImplementation(() => 
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 15000)
        )
      );

      const promise = apiService.assignNumber('test-user');
      
      // Fast-forward past timeout
      vi.advanceTimersByTime(15000);
      
      await expect(promise).rejects.toThrow();
    });

    it('should handle malformed JSON responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: () => Promise.reject(new Error('Invalid JSON')),
      });

      await expect(apiService.assignNumber('test-user')).rejects.toThrow();
    });
  });

  describe('utility functions', () => {
    describe('checkApiHealth', () => {
      it('should return true for healthy API', async () => {
        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ success: true }),
        });

        const isHealthy = await checkApiHealth();
        expect(isHealthy).toBe(true);
      });

      it('should return false for unhealthy API', async () => {
        mockFetch.mockRejectedValueOnce(new Error('API down'));

        const isHealthy = await checkApiHealth();
        expect(isHealthy).toBe(false);
      });
    });

    describe('getNetworkStatus', () => {
      it('should return network status', () => {
        // Mock navigator.onLine
        Object.defineProperty(navigator, 'onLine', {
          writable: true,
          value: true,
        });

        const status = getNetworkStatus();
        expect(status.isOnline).toBe(true);
      });
    });
  });

  describe('ApiError', () => {
    it('should create error with correct properties', () => {
      const error = new ApiError('Test error', 400, 'TEST_ERROR');
      
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('TEST_ERROR');
      expect(error.name).toBe('ApiError');
    });
  });
});