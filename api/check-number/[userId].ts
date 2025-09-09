import { VercelRequest, VercelResponse } from '@vercel/node';
import { kv } from '@vercel/kv';
import { 
  CheckNumberResponse, 
  RedisAssignment, 
  LuckyNumberError 
} from '../../src/types';
import { isValidUserId } from '../../src/utils/validation';

/**
 * Redis keys
 */
const REDIS_KEYS = {
  USER_ASSIGNMENT: (userId: string) => `user:${userId}`,
} as const;

/**
 * Get user assignment from Redis
 */
async function getUserAssignment(userId: string): Promise<RedisAssignment | null> {
  try {
    const assignment = await kv.get<RedisAssignment>(REDIS_KEYS.USER_ASSIGNMENT(userId));
    return assignment;
  } catch (error) {
    console.error('Error retrieving user assignment:', error);
    throw new LuckyNumberError('Failed to retrieve assignment', 'RETRIEVAL_ERROR', 500);
  }
}

/**
 * Main API handler
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'GET') {
    const response: CheckNumberResponse = {
      success: false,
      hasAssignment: false,
      message: 'Method not allowed',
      error: 'METHOD_NOT_ALLOWED',
    };
    return res.status(405).json(response);
  }
  
  try {
    // Get userId from URL parameter
    const { userId } = req.query;
    
    if (!userId || typeof userId !== 'string') {
      const response: CheckNumberResponse = {
        success: false,
        hasAssignment: false,
        message: 'User ID is required',
        error: 'MISSING_USER_ID',
      };
      return res.status(400).json(response);
    }
    
    // Validate user ID format
    if (!isValidUserId(userId)) {
      const response: CheckNumberResponse = {
        success: false,
        hasAssignment: false,
        message: 'Invalid user ID format',
        error: 'INVALID_USER_ID',
      };
      return res.status(400).json(response);
    }
    
    // Get user assignment
    const assignment = await getUserAssignment(userId);
    
    if (assignment) {
      const response: CheckNumberResponse = {
        success: true,
        number: assignment.number,
        hasAssignment: true,
        message: `Your lucky number is ${assignment.number}`,
      };
      return res.status(200).json(response);
    } else {
      const response: CheckNumberResponse = {
        success: true,
        hasAssignment: false,
        message: 'No assignment found for this user',
      };
      return res.status(200).json(response);
    }
    
  } catch (error) {
    console.error('Check number error:', error);
    
    if (error instanceof LuckyNumberError) {
      const response: CheckNumberResponse = {
        success: false,
        hasAssignment: false,
        message: error.message,
        error: error.code,
      };
      return res.status(error.statusCode).json(response);
    }
    
    const response: CheckNumberResponse = {
      success: false,
      hasAssignment: false,
      message: 'Internal server error',
      error: 'INTERNAL_ERROR',
    };
    
    res.status(500).json(response);
  }
}