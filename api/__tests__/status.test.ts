import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VercelRequest, VercelResponse } from '@vercel/node';

// Mock @vercel/kv
const mockKv = {
  get: vi.fn(),
};

vi.mock('@vercel/kv', () => ({
  kv: mockKv,
}));

// Import after mocking
import handler from '../status';

describe('status API', () => {
  let req: Partial<VercelRequest>;
  let res: Partial<VercelResponse>;

  beforeEach(() => {
    vi.clearAllMocks();
    
    req = {
      method: 'GET',
      query: {},
    };

    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      setHeader: vi.fn().mockReturnThis(),
      end: vi.fn().mockReturnThis(),
    };
  });

  it('should handle OPTIONS request', async () => {
    req.method = 'OPTIONS';
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.end).toHaveBeenCalled();
  });

  it('should return 405 for unsupported methods', async () => {
    req.method = 'POST';
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'METHOD_NOT_ALLOWED',
      })
    );
  });

  it('should return correct status when no numbers assigned', async () => {
    mockKv.get.mockResolvedValueOnce([]); // assigned_numbers
    mockKv.get.mockResolvedValueOnce(null); // health_check
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        availableCount: 12,
        totalAssigned: 0,
        isComplete: false,
        message: 'All lucky numbers are available for assignment.',
      })
    );
  });

  it('should return correct status when some numbers assigned', async () => {
    mockKv.get.mockResolvedValueOnce([1, 3, 5]); // assigned_numbers
    mockKv.get.mockResolvedValueOnce(null); // health_check
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        availableCount: 9,
        totalAssigned: 3,
        isComplete: false,
        message: '9 lucky numbers remaining out of 12.',
      })
    );
  });

  it('should return correct status when all numbers assigned', async () => {
    const allNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    mockKv.get.mockResolvedValueOnce(allNumbers); // assigned_numbers
    mockKv.get.mockResolvedValueOnce(null); // health_check
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        availableCount: 0,
        totalAssigned: 12,
        isComplete: true,
        message: 'All lucky numbers have been assigned!',
      })
    );
  });

  it('should include health status when requested', async () => {
    req.query = { includeHealth: 'true' };
    mockKv.get.mockResolvedValueOnce([1, 2]); // assigned_numbers
    mockKv.get.mockResolvedValueOnce(null); // health_check (successful)
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        systemHealth: 'healthy',
      })
    );
  });

  it('should include detailed stats when requested', async () => {
    req.query = { detailed: 'true' };
    mockKv.get.mockResolvedValueOnce([3, 1, 5]); // assigned_numbers
    mockKv.get.mockResolvedValueOnce(null); // health_check
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        assignedNumbers: [1, 3, 5], // Should be sorted
        availableNumbers: [2, 4, 6, 7, 8, 9, 10, 11, 12],
      })
    );
  });

  it('should handle database errors gracefully', async () => {
    mockKv.get.mockRejectedValue(new Error('Database error'));
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'STATUS_ERROR',
      })
    );
  });

  it('should detect unhealthy system', async () => {
    req.query = { includeHealth: 'true' };
    mockKv.get.mockResolvedValueOnce([1]); // assigned_numbers
    mockKv.get.mockRejectedValueOnce(new Error('Health check failed')); // health_check fails
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        systemHealth: 'degraded',
      })
    );
  });

  it('should set CORS headers', async () => {
    mockKv.get.mockResolvedValue([]);
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET, OPTIONS');
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'Content-Type');
  });
});