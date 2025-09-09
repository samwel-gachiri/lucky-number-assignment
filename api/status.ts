import { VercelRequest, VercelResponse } from '@vercel/node';
import { kv } from '@vercel/kv';
import { 
  StatusResponse, 
  LuckyNumberError,
  TOTAL_NUMBERS 
} from '../src/types';

/**
 * Redis keys
 */
const REDIS_KEYS = {
  ASSIGNED_NUMBERS: 'assigned_numbers',
} as const;

/**
 * Get system statistics
 */
async function getSystemStats(): Promise<{
  assignedNumbers: number[];
  totalAssigned: number;
  availableCount: number;
  isComplete: boolean;
}> {
  try {
    const assignedNumbers = await kv.get<number[]>(REDIS_KEYS.ASSIGNED_NUMBERS) || [];
    const totalAssigned = assignedNumbers.length;
    const availableCount = TOTAL_NUMBERS - totalAssigned;
    const isComplete = totalAssigned >= TOTAL_NUMBERS;
    
    return {
      assignedNumbers,
      totalAssigned,
      availableCount,
      isComplete,
    };
  } catch (error) {
    console.error('Error retrieving system stats:', error);
    throw new LuckyNumberError('Failed to retrieve system status', 'STATUS_ERROR', 500);
  }
}

/**
 * Check system health
 */
async function checkSystemHealth(): Promise<boolean> {
  try {
    // Simple health check by trying to read from Redis
    await kv.get('health_check');
    return true;
  } catch (error) {
    console.error('System health check failed:', error);
    return false;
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
    const response: StatusResponse = {
      success: false,
      availableCount: 0,
      totalAssigned: 0,
      isComplete: false,
      message: 'Method not allowed',
      error: 'METHOD_NOT_ALLOWED',
    };
    return res.status(405).json(response);
  }
  
  try {
    // Get system statistics
    const stats = await getSystemStats();
    
    // Check system health
    const isHealthy = await checkSystemHealth();
    
    // Determine message based on system state
    let message: string;
    if (stats.isComplete) {
      message = 'All lucky numbers have been assigned!';
    } else if (stats.totalAssigned === 0) {
      message = 'All lucky numbers are available for assignment.';
    } else {
      message = `${stats.availableCount} lucky numbers remaining out of ${TOTAL_NUMBERS}.`;
    }
    
    const response: StatusResponse = {
      success: true,
      availableCount: stats.availableCount,
      totalAssigned: stats.totalAssigned,
      isComplete: stats.isComplete,
      message,
    };
    
    // Add health indicator if requested
    if (req.query.includeHealth === 'true') {
      (response as any).systemHealth = isHealthy ? 'healthy' : 'degraded';
    }
    
    // Add detailed stats if requested
    if (req.query.detailed === 'true') {
      (response as any).assignedNumbers = stats.assignedNumbers.sort((a, b) => a - b);
      (response as any).availableNumbers = Array.from(
        { length: TOTAL_NUMBERS }, 
        (_, i) => i + 1
      ).filter(num => !stats.assignedNumbers.includes(num));
    }
    
    res.status(200).json(response);
    
  } catch (error) {
    console.error('Status endpoint error:', error);
    
    if (error instanceof LuckyNumberError) {
      const response: StatusResponse = {
        success: false,
        availableCount: 0,
        totalAssigned: 0,
        isComplete: false,
        message: error.message,
        error: error.code,
      };
      return res.status(error.statusCode).json(response);
    }
    
    const response: StatusResponse = {
      success: false,
      availableCount: 0,
      totalAssigned: 0,
      isComplete: false,
      message: 'Internal server error',
      error: 'INTERNAL_ERROR',
    };
    
    res.status(500).json(response);
  }
}