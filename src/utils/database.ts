/**
 * Database utility functions for Redis operations
 * Note: This is for client-side reference only. Actual Redis operations happen in API endpoints.
 */

import { 
  RedisAssignment, 
  NumberAssignment,
  LuckyNumberError 
} from '../types';

/**
 * Convert NumberAssignment to Redis format
 */
export function toRedisAssignment(assignment: NumberAssignment): RedisAssignment {
  return {
    userId: assignment.userId,
    number: assignment.number,
    assignedAt: assignment.assignedAt.toISOString(),
    ipAddress: assignment.ipAddress,
    userAgent: assignment.userAgent,
  };
}

/**
 * Convert Redis format to NumberAssignment
 */
export function fromRedisAssignment(redisAssignment: RedisAssignment): NumberAssignment {
  return {
    userId: redisAssignment.userId,
    number: redisAssignment.number,
    assignedAt: new Date(redisAssignment.assignedAt),
    ipAddress: redisAssignment.ipAddress,
    userAgent: redisAssignment.userAgent,
  };
}

/**
 * Redis key generators
 */
export const RedisKeys = {
  ASSIGNMENTS: 'assignments',
  ASSIGNED_NUMBERS: 'assigned_numbers',
  USER_ASSIGNMENT: (userId: string) => `user:${userId}`,
  ASSIGNMENT_LOCK: 'assignment_lock',
  SYSTEM_STATE: 'system_state',
  HEALTH_CHECK: 'health_check',
} as const;

/**
 * Error handling utilities for database operations
 */
export class DatabaseError extends LuckyNumberError {
  constructor(message: string, originalError?: Error) {
    super(message, 'DATABASE_ERROR', 500);
    if (originalError) {
      this.stack = originalError.stack;
    }
  }
}

/**
 * Retry configuration for database operations
 */
export const RetryConfig = {
  MAX_RETRIES: 3,
  BASE_DELAY: 100, // milliseconds
  MAX_DELAY: 1000, // milliseconds
  BACKOFF_FACTOR: 2,
} as const;

/**
 * Calculate retry delay with exponential backoff
 */
export function calculateRetryDelay(attempt: number): number {
  const delay = RetryConfig.BASE_DELAY * Math.pow(RetryConfig.BACKOFF_FACTOR, attempt);
  return Math.min(delay, RetryConfig.MAX_DELAY);
}

/**
 * Generic retry wrapper for database operations
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = RetryConfig.MAX_RETRIES
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxRetries - 1) {
        throw new DatabaseError(`Operation failed after ${maxRetries} attempts`, lastError);
      }
      
      const delay = calculateRetryDelay(attempt);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw new DatabaseError('Retry logic failed unexpectedly', lastError!);
}

/**
 * Connection health check utility
 */
export interface HealthCheckResult {
  isHealthy: boolean;
  latency?: number;
  error?: string;
}

/**
 * Validate Redis connection (for server-side use)
 */
export async function validateConnection(kvClient: any): Promise<HealthCheckResult> {
  const startTime = Date.now();
  
  try {
    await kvClient.set(RedisKeys.HEALTH_CHECK, Date.now().toString(), { ex: 60 });
    const latency = Date.now() - startTime;
    
    return {
      isHealthy: true,
      latency,
    };
  } catch (error) {
    return {
      isHealthy: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Atomic operation helpers
 */
export interface AtomicOperationResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Simulate atomic number assignment (for testing)
 */
export function simulateAtomicAssignment(
  availableNumbers: number[],
  assignedNumbers: number[]
): AtomicOperationResult<number> {
  // Check for race condition
  const stillAvailable = availableNumbers.filter(num => !assignedNumbers.includes(num));
  
  if (stillAvailable.length === 0) {
    return {
      success: false,
      error: 'No numbers available',
    };
  }
  
  // Select random number
  const randomIndex = Math.floor(Math.random() * stillAvailable.length);
  const selectedNumber = stillAvailable[randomIndex];
  
  return {
    success: true,
    data: selectedNumber,
  };
}

/**
 * Data consistency validation
 */
export interface ConsistencyCheckResult {
  isConsistent: boolean;
  issues: string[];
}

/**
 * Validate data consistency
 */
export function validateDataConsistency(
  assignedNumbers: number[],
  assignments: Map<string, NumberAssignment>
): ConsistencyCheckResult {
  const issues: string[] = [];
  
  // Check for duplicate numbers in assigned list
  const uniqueAssigned = new Set(assignedNumbers);
  if (uniqueAssigned.size !== assignedNumbers.length) {
    issues.push('Duplicate numbers found in assigned numbers list');
  }
  
  // Check if assignment numbers match assigned numbers list
  const assignmentNumbers = Array.from(assignments.values()).map(a => a.number);
  const assignmentSet = new Set(assignmentNumbers);
  
  if (assignmentSet.size !== assignmentNumbers.length) {
    issues.push('Duplicate numbers found in assignments');
  }
  
  // Check if assigned numbers match assignment numbers
  for (const num of assignedNumbers) {
    if (!assignmentNumbers.includes(num)) {
      issues.push(`Number ${num} in assigned list but no corresponding assignment`);
    }
  }
  
  for (const num of assignmentNumbers) {
    if (!assignedNumbers.includes(num)) {
      issues.push(`Assignment for number ${num} but not in assigned list`);
    }
  }
  
  return {
    isConsistent: issues.length === 0,
    issues,
  };
}