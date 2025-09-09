import { describe, it, expect, vi } from 'vitest';
import {
  toRedisAssignment,
  fromRedisAssignment,
  calculateRetryDelay,
  withRetry,
  validateConnection,
  simulateAtomicAssignment,
  validateDataConsistency,
  DatabaseError,
  RetryConfig,
} from '../database';
import { NumberAssignment } from '../../types';

describe('database utilities', () => {
  describe('Redis format conversion', () => {
    const sampleAssignment: NumberAssignment = {
      userId: 'test-user-123',
      number: 7,
      assignedAt: new Date('2023-01-01T00:00:00Z'),
      ipAddress: '127.0.0.1',
      userAgent: 'Test Browser',
    };

    it('should convert NumberAssignment to Redis format', () => {
      const redisAssignment = toRedisAssignment(sampleAssignment);
      
      expect(redisAssignment).toEqual({
        userId: 'test-user-123',
        number: 7,
        assignedAt: '2023-01-01T00:00:00.000Z',
        ipAddress: '127.0.0.1',
        userAgent: 'Test Browser',
      });
    });

    it('should convert Redis format to NumberAssignment', () => {
      const redisAssignment = {
        userId: 'test-user-123',
        number: 7,
        assignedAt: '2023-01-01T00:00:00.000Z',
        ipAddress: '127.0.0.1',
        userAgent: 'Test Browser',
      };
      
      const assignment = fromRedisAssignment(redisAssignment);
      
      expect(assignment).toEqual(sampleAssignment);
    });

    it('should handle round-trip conversion correctly', () => {
      const redisFormat = toRedisAssignment(sampleAssignment);
      const backToOriginal = fromRedisAssignment(redisFormat);
      
      expect(backToOriginal).toEqual(sampleAssignment);
    });
  });

  describe('retry logic', () => {
    it('should calculate correct retry delays', () => {
      expect(calculateRetryDelay(0)).toBe(100);
      expect(calculateRetryDelay(1)).toBe(200);
      expect(calculateRetryDelay(2)).toBe(400);
      expect(calculateRetryDelay(10)).toBe(RetryConfig.MAX_DELAY); // Should cap at max
    });

    it('should succeed on first attempt', async () => {
      const operation = vi.fn().mockResolvedValue('success');
      
      const result = await withRetry(operation);
      
      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(1);
    });

    it('should retry on failure and eventually succeed', async () => {
      const operation = vi.fn()
        .mockRejectedValueOnce(new Error('First failure'))
        .mockRejectedValueOnce(new Error('Second failure'))
        .mockResolvedValue('success');
      
      const result = await withRetry(operation);
      
      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(3);
    });

    it('should throw DatabaseError after max retries', async () => {
      const operation = vi.fn().mockRejectedValue(new Error('Persistent failure'));
      
      await expect(withRetry(operation, 2)).rejects.toThrow(DatabaseError);
      expect(operation).toHaveBeenCalledTimes(2);
    });
  });

  describe('connection validation', () => {
    it('should return healthy status for successful connection', async () => {
      const mockKv = {
        set: vi.fn().mockResolvedValue(true),
      };
      
      const result = await validateConnection(mockKv);
      
      expect(result.isHealthy).toBe(true);
      expect(result.latency).toBeTypeOf('number');
      expect(result.latency).toBeGreaterThanOrEqual(0);
    });

    it('should return unhealthy status for failed connection', async () => {
      const mockKv = {
        set: vi.fn().mockRejectedValue(new Error('Connection failed')),
      };
      
      const result = await validateConnection(mockKv);
      
      expect(result.isHealthy).toBe(false);
      expect(result.error).toBe('Connection failed');
    });
  });

  describe('atomic assignment simulation', () => {
    it('should successfully assign available number', () => {
      const availableNumbers = [1, 3, 5, 7];
      const assignedNumbers = [2, 4, 6];
      
      const result = simulateAtomicAssignment(availableNumbers, assignedNumbers);
      
      expect(result.success).toBe(true);
      expect(result.data).toBeTypeOf('number');
      expect(availableNumbers).toContain(result.data);
    });

    it('should fail when no numbers available', () => {
      const availableNumbers = [1, 2];
      const assignedNumbers = [1, 2, 3, 4];
      
      const result = simulateAtomicAssignment(availableNumbers, assignedNumbers);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('No numbers available');
    });

    it('should handle race condition correctly', () => {
      const availableNumbers = [5, 6];
      const assignedNumbers = [1, 2, 3, 4, 5]; // 5 was assigned after check
      
      const result = simulateAtomicAssignment(availableNumbers, assignedNumbers);
      
      expect(result.success).toBe(true);
      expect(result.data).toBe(6); // Only 6 should be available
    });
  });

  describe('data consistency validation', () => {
    it('should pass validation for consistent data', () => {
      const assignedNumbers = [1, 3, 5];
      const assignments = new Map([
        ['user1', { userId: 'user1', number: 1, assignedAt: new Date(), ipAddress: '127.0.0.1', userAgent: 'test' }],
        ['user2', { userId: 'user2', number: 3, assignedAt: new Date(), ipAddress: '127.0.0.1', userAgent: 'test' }],
        ['user3', { userId: 'user3', number: 5, assignedAt: new Date(), ipAddress: '127.0.0.1', userAgent: 'test' }],
      ]);
      
      const result = validateDataConsistency(assignedNumbers, assignments);
      
      expect(result.isConsistent).toBe(true);
      expect(result.issues).toHaveLength(0);
    });

    it('should detect duplicate numbers in assigned list', () => {
      const assignedNumbers = [1, 3, 3, 5]; // Duplicate 3
      const assignments = new Map();
      
      const result = validateDataConsistency(assignedNumbers, assignments);
      
      expect(result.isConsistent).toBe(false);
      expect(result.issues).toContain('Duplicate numbers found in assigned numbers list');
    });

    it('should detect missing assignment for assigned number', () => {
      const assignedNumbers = [1, 3, 5];
      const assignments = new Map([
        ['user1', { userId: 'user1', number: 1, assignedAt: new Date(), ipAddress: '127.0.0.1', userAgent: 'test' }],
        ['user2', { userId: 'user2', number: 3, assignedAt: new Date(), ipAddress: '127.0.0.1', userAgent: 'test' }],
        // Missing assignment for number 5
      ]);
      
      const result = validateDataConsistency(assignedNumbers, assignments);
      
      expect(result.isConsistent).toBe(false);
      expect(result.issues).toContain('Number 5 in assigned list but no corresponding assignment');
    });

    it('should detect assignment without corresponding assigned number', () => {
      const assignedNumbers = [1, 3];
      const assignments = new Map([
        ['user1', { userId: 'user1', number: 1, assignedAt: new Date(), ipAddress: '127.0.0.1', userAgent: 'test' }],
        ['user2', { userId: 'user2', number: 3, assignedAt: new Date(), ipAddress: '127.0.0.1', userAgent: 'test' }],
        ['user3', { userId: 'user3', number: 5, assignedAt: new Date(), ipAddress: '127.0.0.1', userAgent: 'test' }], // 5 not in assigned list
      ]);
      
      const result = validateDataConsistency(assignedNumbers, assignments);
      
      expect(result.isConsistent).toBe(false);
      expect(result.issues).toContain('Assignment for number 5 but not in assigned list');
    });
  });

  describe('DatabaseError', () => {
    it('should create error with correct properties', () => {
      const originalError = new Error('Original error');
      const dbError = new DatabaseError('Database operation failed', originalError);
      
      expect(dbError.message).toBe('Database operation failed');
      expect(dbError.code).toBe('DATABASE_ERROR');
      expect(dbError.statusCode).toBe(500);
      expect(dbError.stack).toBe(originalError.stack);
    });

    it('should work without original error', () => {
      const dbError = new DatabaseError('Database operation failed');
      
      expect(dbError.message).toBe('Database operation failed');
      expect(dbError.code).toBe('DATABASE_ERROR');
      expect(dbError.statusCode).toBe(500);
    });
  });
});