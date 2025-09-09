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
import handler from '../check-number/[userId]';

describe('check-number API', () => {
  let req: Partial<VercelRequest>;
  let res: Partial<VercelResponse>;

  beforeEach(() => {
    vi.clearAllMocks();
    
    req = {
      method: 'GET',
      query: { userId: 'test-user-123' },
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

  it('should return error when userId is missing', async () => {
    req.query = {};
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        hasAssignment: false,
        error: 'MISSING_USER_ID',
      })
    );
  });

  it('should return error for invalid userId format', async () => {
    req.query = { userId: 'invalid' };
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        hasAssignment: false,
        error: 'INVALID_USER_ID',
      })
    );
  });

  it('should return assignment when user has one', async () => {
    const assignment = {
      userId: 'test-user-123',
      number: 7,
      assignedAt: '2023-01-01T00:00:00Z',
      ipAddress: '127.0.0.1',
      userAgent: 'Test Browser',
    };

    mockKv.get.mockResolvedValue(assignment);
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        number: 7,
        hasAssignment: true,
        message: 'Your lucky number is 7',
      })
    );
  });

  it('should return no assignment when user has none', async () => {
    mockKv.get.mockResolvedValue(null);
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        hasAssignment: false,
        message: 'No assignment found for this user',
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
        hasAssignment: false,
        error: 'RETRIEVAL_ERROR',
      })
    );
  });

  it('should set CORS headers', async () => {
    mockKv.get.mockResolvedValue(null);
    
    await handler(req as VercelRequest, res as VercelResponse);
    
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET, OPTIONS');
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'Content-Type');
  });
});