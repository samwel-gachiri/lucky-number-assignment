import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import App from '../App';

// Mock the API service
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

// Mock user identification
const mockGetUserId = vi.fn(() => 'test-user-123');
const mockStoreAssignedNumber = vi.fn();
const mockGetStoredAssignedNumber = vi.fn();

vi.mock('../utils/userIdentification', () => ({
  getUserId: mockGetUserId,
  storeAssignedNumber: mockStoreAssignedNumber,
  getStoredAssignedNumber: mockGetStoredAssignedNumber,
}));

describe('Assignment Flow Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('New User Flow', () => {
    it('should assign new number to user without existing assignment', async () => {
      // Mock no local storage
      mockGetStoredAssignedNumber.mockReturnValue(null);

      // Mock no existing assignment
      mockApiService.checkNumber.mockResolvedValue({
        success: true,
        hasAssignment: false,
        message: 'No assignment found',
      });

      // Mock successful assignment
      mockApiService.assignNumber.mockResolvedValue({
        success: true,
        number: 7,
        message: 'Congratulations! Your lucky number is 7!',
        isComplete: false,
      });

      // Mock status update
      mockApiService.getStatus.mockResolvedValue({
        success: true,
        availableCount: 5,
        totalAssigned: 7,
        isComplete: false,
        message: '5 lucky numbers remaining out of 12.',
      });

      render(<App />);

      // Should show loading initially
      expect(screen.getByText(/Finding your lucky number/)).toBeInTheDocument();

      // Wait for assignment to complete
      await waitFor(() => {
        expect(screen.getByText('Lucky Number 7')).toBeInTheDocument();
      });

      // Verify API calls
      expect(mockApiService.checkNumber).toHaveBeenCalledWith('test-user-123');
      expect(mockApiService.assignNumber).toHaveBeenCalledWith('test-user-123');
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

      expect(screen.getByText(/All 12 lucky numbers have been assigned/)).toBeInTheDocument();
    });
  });

  describe('Existing User Flow', () => {
    it('should show cached number immediately and verify with server', async () => {
      // Mock local storage has number
      mockGetStoredAssignedNumber.mockReturnValue(5);

      // Mock server verification
      mockApiService.checkNumber.mockResolvedValue({
        success: true,
        hasAssignment: true,
        number: 5,
        message: 'Your lucky number is 5',
      });

      render(<App />);

      // Should show cached number immediately (no loading)
      await waitFor(() => {
        expect(screen.getByText('Lucky Number 5')).toBeInTheDocument();
      });

      // Should still verify with server in background
      await waitFor(() => {
        expect(mockApiService.checkNumber).toHaveBeenCalledWith('test-user-123');
      });
    });

    it('should update cached number if server has different value', async () => {
      mockGetStoredAssignedNumber.mockReturnValue(5);

      // Server has different number
      mockApiService.checkNumber.mockResolvedValue({
        success: true,
        hasAssignment: true,
        number: 8,
        message: 'Your lucky number is 8',
      });

      render(<App />);

      // Should initially show cached number
      await waitFor(() => {
        expect(screen.getByText('Lucky Number 5')).toBeInTheDocument();
      });

      // Should update to server number
      await waitFor(() => {
        expect(screen.getByText('Lucky Number 8')).toBeInTheDocument();
      });

      expect(mockStoreAssignedNumber).toHaveBeenCalledWith(8);
    });

    it('should show existing assignment from server when no cache', async () => {
      mockGetStoredAssignedNumber.mockReturnValue(null);

      mockApiService.checkNumber.mockResolvedValue({
        success: true,
        hasAssignment: true,
        number: 3,
        message: 'Your lucky number is 3',
      });

      mockApiService.getStatus.mockResolvedValue({
        success: true,
        availableCount: 9,
        totalAssigned: 3,
        isComplete: false,
        message: '9 lucky numbers remaining out of 12.',
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Lucky Number 3')).toBeInTheDocument();
      });

      expect(mockStoreAssignedNumber).toHaveBeenCalledWith(3);
    });
  });

  describe('Error Handling', () => {
    it('should show error message and retry button on network failure', async () => {
      mockGetStoredAssignedNumber.mockReturnValue(null);

      mockApiService.checkNumber.mockRejectedValue(new Error('Network error'));

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Oops! Something went wrong')).toBeInTheDocument();
      });

      expect(screen.getByText('Try Again')).toBeInTheDocument();
    });

    it('should retry assignment flow when retry button is clicked', async () => {
      mockGetStoredAssignedNumber.mockReturnValue(null);

      // First call fails
      mockApiService.checkNumber.mockRejectedValueOnce(new Error('Network error'));

      // Second call succeeds
      mockApiService.checkNumber.mockResolvedValueOnce({
        success: true,
        hasAssignment: false,
        message: 'No assignment found',
      });

      mockApiService.assignNumber.mockResolvedValue({
        success: true,
        number: 9,
        message: 'Congratulations! Your lucky number is 9!',
        isComplete: false,
      });

      render(<App />);

      // Wait for error state
      await waitFor(() => {
        expect(screen.getByText('Try Again')).toBeInTheDocument();
      });

      // Click retry
      fireEvent.click(screen.getByText('Try Again'));

      // Should show loading again
      expect(screen.getByText(/Finding your lucky number/)).toBeInTheDocument();

      // Should eventually show assigned number
      await waitFor(() => {
        expect(screen.getByText('Lucky Number 9')).toBeInTheDocument();
      });
    });


  });

  describe('System Status Integration', () => {
    it('should show completion message when user gets final number', async () => {
      mockGetStoredAssignedNumber.mockReturnValue(null);

      mockApiService.checkNumber.mockResolvedValue({
        success: true,
        hasAssignment: false,
        message: 'No assignment found',
      });

      mockApiService.assignNumber.mockResolvedValue({
        success: true,
        number: 12,
        message: 'Congratulations! Your lucky number is 12!',
        isComplete: true, // This is the final number
      });

      mockApiService.getStatus.mockResolvedValue({
        success: true,
        availableCount: 0,
        totalAssigned: 12,
        isComplete: true,
        message: 'All lucky numbers have been assigned!',
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Lucky Number 12')).toBeInTheDocument();
      });

      // Should show completion message
      expect(screen.getByText(/You got the final number/)).toBeInTheDocument();
    });
  });

  describe('User Actions', () => {
    it('should handle share functionality', async () => {
      mockGetStoredAssignedNumber.mockReturnValue(4);

      mockApiService.checkNumber.mockResolvedValue({
        success: true,
        hasAssignment: true,
        number: 4,
        message: 'Your lucky number is 4',
      });

      // Mock navigator.share
      const mockShare = vi.fn();
      Object.defineProperty(navigator, 'share', {
        value: mockShare,
        writable: true,
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Lucky Number 4')).toBeInTheDocument();
      });

      const shareButton = screen.getByText(/Share Your Lucky Number/);
      fireEvent.click(shareButton);

      expect(mockShare).toHaveBeenCalledWith({
        title: 'My Lucky Number',
        text: 'I got lucky number 4! 🍀',
        url: expect.any(String),
      });
    });

    it('should handle refresh functionality', async () => {
      mockGetStoredAssignedNumber.mockReturnValue(6);

      mockApiService.checkNumber.mockResolvedValue({
        success: true,
        hasAssignment: true,
        number: 6,
        message: 'Your lucky number is 6',
      });

      // Mock window.location.reload
      const mockReload = vi.fn();
      Object.defineProperty(window.location, 'reload', {
        value: mockReload,
        writable: true,
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Lucky Number 6')).toBeInTheDocument();
      });

      const refreshButton = screen.getByText('Refresh');
      fireEvent.click(refreshButton);

      expect(mockReload).toHaveBeenCalled();
    });
  });
});