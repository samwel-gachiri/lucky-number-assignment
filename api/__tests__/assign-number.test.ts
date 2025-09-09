import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VercelRequest, VercelResponse } from '@vercel/node';

// Mock @vercel/kv
const mockKv = {
  get: vi.fn(),
  set: vi.fn(),
  pipeline: vi.fn(() => ({
    set: vi.fn(),
    exec: vi.fn(),
  })),
};

vi.mock('@vercel/kv', () => ({
  kv: mockKv,
}));

// Import after mocking
import handler from '../assign-number';

describe('assign-number API', () => {
  let req: Partial<VercelRequest>;
  let res: Partial<VercelResponse>;

  beforeEach(() => {
    vi.clearAllMocks();
    
    req = {
      method: 'GET',
      query: { userId: 'test-user-123' },
      headers: {
        'user-agent': 'Mozilla/5.0 Test Browser',
        'x-forwarded-for': '127.0.0.1',
      },
      connection: { remoteAddress: '127.0.0.1' },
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
    req.method = 'DELETE';
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'METHOD_NOT_ALLOWED',
      })
    );
  });

  it('should return existing assignment if user already has one', async () => {
    const existingAssignment = {
      userId: 'test-user-123',
      number: 7,
      assignedAt: '2023-01-01T00:00:00Z',
      ipAddress: '127.0.0.1',
      userAgent: 'Test Browser',
    };

    mockKv.get.mockResolvedValueOnce(existingAssignment);
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        number: 7,
        message: expect.stringContaining('already have lucky number 7'),
      })
    );
  });

  it('should assign new number for new user', async () => {
    // Mock no existing assignment
    mockKv.get.mockResolvedValueOnce(null);
    // Mock assigned numbers (empty)
    mockKv.get.mockResolvedValueOnce([]);
    
    // Mock pipeline operations
    const mockPipeline = {
      set: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue([]),
    };
    mockKv.pipeline.mockReturnValue(mockPipeline);
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        number: expect.any(Number),
        message: expect.stringContaining('Congratulations'),
      })
    );
  });

  it('should return error when all numbers are assigned', async () => {
    // Mock no existing assignment
    mockKv.get.mockResolvedValueOnce(null);
    // Mock all numbers assigned
    mockKv.get.mockResolvedValueOnce([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'ALL_NUMBERS_ASSIGNED',
        isComplete: true,
      })
    );
  });

  it('should return error for invalid user ID', async () => {
    req.query = { userId: 'invalid' };
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'INVALID_USER_ID',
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
        error: 'INTERNAL_ERROR',
      })
    );
  });

  it('should set CORS headers', async () => {
    mockKv.get.mockResolvedValue(null);
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'Content-Type');
  });
});