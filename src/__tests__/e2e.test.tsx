import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../App';

// Mock all the dependencies
const mockApiService = {
  assignNumber: vi.fn(),
  checkNumber: vi.fn(),
  getStatus: vi.fn(),
};

vi.mock('../services/api', () => ({
  apiService: mockApiService,
  getNetworkStatus: () => ({ isOnline: true }),
  onNetworkStatusChange: () => () => { },
}));

const mockGetUserId = vi.fn(() => 'test-user-123');
const mockStoreAssignedNumber = vi.fn();
const mockGetStoredAssignedNumber = vi.fn();

vi.mock('../utils/userIdentification', () => ({
  getUserId: mockGetUserId,
  storeAssignedNumber: mockStoreAssignedNumber,
  getStoredAssignedNumber: mockGetStoredAssignedNumber,
}));

describe('End-to-End User Flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should complete the full flow for a new user', async () => {
    mockGetStoredAssignedNumber.mockReturnValue(null);

    mockApiService.checkNumber.mockResolvedValue({
      success: true,
      hasAssignment: false,
      message: 'No assignment found',
    });

    mockApiService.assignNumber.mockResolvedValue({
      success: true,
      number: 7,
      message: 'Congratulations! Your lucky number is 7!',
      isComplete: false,
    });

    mockApiService.getStatus.mockResolvedValue({
      success: true,
      availableCount: 5,
      totalAssigned: 7,
      isComplete: false,
      message: '5 lucky numbers remaining out of 12.',
    });

    render(<App />);

    expect(screen.getByText(/Finding your lucky number/)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Lucky Number 7')).toBeInTheDocument();
    });

    expect(screen.getByText('Congratulations!')).toBeInTheDocument();
    expect(mockStoreAssignedNumber).toHaveBeenCalledWith(7);
  });

  it('should handle all numbers assigned scenario', async () => {
    mockGetStoredAssignedNumber.mockReturnValue(null);

    mockApiService.checkNumber.mockResolvedValue({
      success: true,
      hasAssignment: false,
      message: 'No assignment found',
    });

    mockApiService.assignNumber.mockRejectedValue({
      message: 'All numbers have been assigned',
      code: 'ALL_NUMBERS_ASSIGNED',
      statusCode: 409,
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('All Numbers Assigned')).toBeInTheDocument();
    });
  });
});