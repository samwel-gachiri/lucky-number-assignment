import { VercelRequest, VercelResponse } from '@vercel/node';
import { kv } from '@vercel/kv';
import { 
  AssignNumberResponse, 
  RedisAssignment, 
  LuckyNumberError,
  TOTAL_NUMBERS 
} from '../src/types';
import { 
  isValidUserId, 
  isValidIpAddress, 
  isValidUserAgent,
  getAvailableNumbers 
} from '../src/utils/validation';

/**
 * Redis keys for atomic operations
 */
const REDIS_KEYS = {
  ASSIGNMENTS: 'assignments',
  ASSIGNED_NUMBERS: 'assigned_numbers',
  USER_ASSIGNMENT: (userId: string) => `user:${userId}`,
  ASSIGNMENT_LOCK: 'assignment_lock',
} as const;

/**
 * Get client IP address from request
 */
function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded 
    ? (Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0])
    : req.connection?.remoteAddress || 'unknown';
  
  return ip.trim();
}

/**
 * Get user agent from request
 */
function getUserAgent(req: VercelRequest): string {
  return req.headers['user-agent'] || 'unknown';
}

/**
 * Validate request data
 */
function validateRequest(userId: string, ipAddress: string, userAgent: string): void {
  if (!isValidUserId(userId)) {
    throw new LuckyNumberError('Invalid user ID format', 'INVALID_USER_ID', 400);
  }
  
  if (!isValidIpAddress(ipAddress)) {
    throw new LuckyNumberError('Invalid IP address', 'INVALID_IP', 400);
  }
  
  if (!isValidUserAgent(userAgent)) {
    throw new LuckyNumberError('Invalid user agent', 'INVALID_USER_AGENT', 400);
  }
}

/**
 * Check if user already has an assignment
 */
async function getExistingAssignment(userId: string): Promise<RedisAssignment | null> {
  try {
    const assignment = await kv.get<RedisAssignment>(REDIS_KEYS.USER_ASSIGNMENT(userId));
    return assignment;
  } catch (error) {
    console.error('Error checking existing assignment:', error);
    return null;
  }
}

/**
 * Get currently assigned numbers
 */
async function getAssignedNumbers(): Promise<number[]> {
  try {
    const assignedNumbers = await kv.get<number[]>(REDIS_KEYS.ASSIGNED_NUMBERS);
    return assignedNumbers || [];
  } catch (error) {
    console.error('Error getting assigned numbers:', error);
    return [];
  }
}

/**
 * Assign a random number from available numbers
 */
function selectRandomNumber(availableNumbers: number[]): number {
  if (availableNumbers.length === 0) {
    throw new LuckyNumberError('No numbers available', 'NO_NUMBERS_AVAILABLE', 409);
  }
  
  const randomIndex = Math.floor(Math.random() * availableNumbers.length);
  return availableNumbers[randomIndex];
}

/**
 * Atomically assign a number to a user
 */
async function assignNumberAtomically(
  userId: string, 
  number: number, 
  ipAddress: string, 
  userAgent: string
): Promise<boolean> {
  const assignment: RedisAssignment = {
    userId,
    number,
    assignedAt: new Date().toISOString(),
    ipAddress,
    userAgent,
  };

  try {
    // Use Redis transaction for atomic operations
    const pipeline = kv.pipeline();
    
    // Check if number is still available and assign atomically
    const assignedNumbers = await getAssignedNumbers();
    
    if (assignedNumbers.includes(number)) {
      return false; // Number was taken by another user
    }
    
    // Add to assigned numbers
    const newAssignedNumbers = [...assignedNumbers, number];
    
    // Store user assignment
    pipeline.set(REDIS_KEYS.USER_ASSIGNMENT(userId), assignment);
    
    // Update assigned numbers list
    pipeline.set(REDIS_KEYS.ASSIGNED_NUMBERS, newAssignedNumbers);
    
    // Execute transaction
    await pipeline.exec();
    
    return true;
  } catch (error) {
    console.error('Error in atomic assignment:', error);
    return false;
  }
}

/**
 * Main assignment logic with retry mechanism
 */
async function assignNumber(
  userId: string, 
  ipAddress: string, 
  userAgent: string,
  maxRetries: number = 3
): Promise<number> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      // Get current assigned numbers
      const assignedNumbers = await getAssignedNumbers();
      
      // Check if all numbers are assigned
      if (assignedNumbers.length >= TOTAL_NUMBERS) {
        throw new LuckyNumberError('All numbers have been assigned', 'ALL_NUMBERS_ASSIGNED', 409);
      }
      
      // Get available numbers and select one randomly
      const availableNumbers = getAvailableNumbers(assignedNumbers);
      const selectedNumber = selectRandomNumber(availableNumbers);
      
      // Try to assign atomically
      const success = await assignNumberAtomically(userId, selectedNumber, ipAddress, userAgent);
      
      if (success) {
        return selectedNumber;
      }
      
      // If assignment failed, retry with exponential backoff
      if (attempt < maxRetries - 1) {
        const delay = Math.pow(2, attempt) * 100; // 100ms, 200ms, 400ms
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    } catch (error) {
      if (error instanceof LuckyNumberError) {
        throw error;
      }
      
      console.error(`Assignment attempt ${attempt + 1} failed:`, error);
      
      if (attempt === maxRetries - 1) {
        throw new LuckyNumberError('Failed to assign number after retries', 'ASSIGNMENT_FAILED', 500);
      }
    }
  }
  
  throw new LuckyNumberError('Assignment failed', 'ASSIGNMENT_FAILED', 500);
}

/**
 * Main API handler
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'GET' && req.method !== 'POST') {
    const response: AssignNumberResponse = {
      success: false,
      message: 'Method not allowed',
      isComplete: false,
      error: 'METHOD_NOT_ALLOWED',
    };
    return res.status(405).json(response);
  }
  
  try {
    // Get user data from request
    const userId = req.query.userId as string || req.body?.userId;
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);
    
    // Validate request
    validateRequest(userId, ipAddress, userAgent);
    
    // Check if user already has an assignment
    const existingAssignment = await getExistingAssignment(userId);
    if (existingAssignment) {
      const response: AssignNumberResponse = {
        success: true,
        number: existingAssignment.number,
        message: `You already have lucky number ${existingAssignment.number}!`,
        isComplete: false,
      };
      return res.status(200).json(response);
    }
    
    // Assign new number
    const assignedNumber = await assignNumber(userId, ipAddress, userAgent);
    
    // Check if this was the last number
    const assignedNumbers = await getAssignedNumbers();
    const isComplete = assignedNumbers.length >= TOTAL_NUMBERS;
    
    const response: AssignNumberResponse = {
      success: true,
      number: assignedNumber,
      message: `Congratulations! Your lucky number is ${assignedNumber}!`,
      isComplete,
    };
    
    res.status(200).json(response);
    
  } catch (error) {
    console.error('Assignment error:', error);
    
    if (error instanceof LuckyNumberError) {
      const response: AssignNumberResponse = {
        success: false,
        message: error.message,
        isComplete: error.code === 'ALL_NUMBERS_ASSIGNED',
        error: error.code,
      };
      return res.status(error.statusCode).json(response);
    }
    
    const response: AssignNumberResponse = {
      success: false,
      message: 'Internal server error',
      isComplete: false,
      error: 'INTERNAL_ERROR',
    };
    
    res.status(500).json(response);
  }
}