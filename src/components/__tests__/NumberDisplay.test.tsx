import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import NumberDisplay from '../NumberDisplay';

// Mock navigator.share and navigator.clipboard
const mockShare = vi.fn();
const mockClipboard = {
  writeText: vi.fn(),
};

Object.defineProperty(navigator, 'share', {
  value: mockShare,
  writable: true,
});

Object.defineProperty(navigator, 'clipboard', {
  value: mockClipboard,
  writable: true,
});

// Mock window.location.reload
const mockReload = vi.fn();
Object.defineProperty(window.location, 'reload', {
  value: mockReload,
  writable: true,
});

// Mock window.open
const mockOpen = vi.fn();
Object.defineProperty(window, 'open', {
  value: mockOpen,
  writable: true,
});

describe('NumberDisplay Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render the assigned number correctly', () => {
    render(<NumberDisplay number={7} isComplete={false} />);
    
    expect(screen.getByText('Lucky Number 7')).toBeInTheDocument();
    expect(screen.getByLabelText('Lucky number 7')).toBeInTheDocument();
  });

  it('should show completion message when isComplete is true', () => {
    render(<NumberDisplay number={12} isComplete={true} />);
    
    expect(screen.getByText(/You got the final number/)).toBeInTheDocument();
    expect(screen.getByText(/All 12 numbers are now assigned/)).toBeInTheDocument();
  });

  it('should not show completion message when isComplete is false', () => {
    render(<NumberDisplay number={5} isComplete={false} />);
    
    expect(screen.queryByText(/You got the final number/)).not.toBeInTheDocument();
  });

  it('should display congratulations message', () => {
    render(<NumberDisplay number={3} isComplete={false} />);
    
    expect(screen.getByText('Congratulations!')).toBeInTheDocument();
    expect(screen.getByText(/This unique number is yours/)).toBeInTheDocument();
  });

  it('should show current date in footer', () => {
    render(<NumberDisplay number={8} isComplete={false} />);
    
    const currentDate = new Date().toLocaleDateString();
    expect(screen.getByText(new RegExp(currentDate))).toBeInTheDocument();
  });

  describe('Share functionality', () => {
    it('should use navigator.share when available', async () => {
      mockShare.mockResolvedValue(undefined);
      
      render(<NumberDisplay number={4} isComplete={false} />);
      
      const shareButton = screen.getByText(/Share Your Lucky Number/);
      fireEvent.click(shareButton);
      
      await waitFor(() => {
        expect(mockShare).toHaveBeenCalledWith({
          title: 'My Lucky Number',
          text: 'I got lucky number 4! 🍀',
          url: expect.any(String),
        });
      });
    });

    it('should fallback to clipboard when navigator.share is not available', async () => {
      // Remove navigator.share
      Object.defineProperty(navigator, 'share', {
        value: undefined,
        writable: true,
      });
      
      mockClipboard.writeText.mockResolvedValue(undefined);
      
      // Mock alert
      const mockAlert = vi.fn();
      Object.defineProperty(window, 'alert', {
        value: mockAlert,
        writable: true,
      });
      
      render(<NumberDisplay number={6} isComplete={false} />);
      
      const shareButton = screen.getByText(/Share Your Lucky Number/);
      fireEvent.click(shareButton);
      
      await waitFor(() => {
        expect(mockClipboard.writeText).toHaveBeenCalledWith(
          expect.stringContaining('I got lucky number 6! 🍀')
        );
        expect(mockAlert).toHaveBeenCalledWith('Copied to clipboard!');
      });
    });

    it('should handle share cancellation gracefully', async () => {
      mockShare.mockRejectedValue(new Error('Share cancelled'));
      
      render(<NumberDisplay number={9} isComplete={false} />);
      
      const shareButton = screen.getByText(/Share Your Lucky Number/);
      fireEvent.click(shareButton);
      
      await waitFor(() => {
        expect(mockShare).toHaveBeenCalled();
      });
      
      // Should not throw error
    });
  });

  describe('Action buttons', () => {
    it('should reload page when refresh button is clicked', () => {
      render(<NumberDisplay number={2} isComplete={false} />);
      
      const refreshButton = screen.getByText('Refresh');
      fireEvent.click(refreshButton);
      
      expect(mockReload).toHaveBeenCalled();
    });

    it('should open print window when print button is clicked', () => {
      const mockPrintWindow = {
        document: {
          write: vi.fn(),
          close: vi.fn(),
        },
        print: vi.fn(),
      };
      
      mockOpen.mockReturnValue(mockPrintWindow);
      
      render(<NumberDisplay number={11} isComplete={false} />);
      
      const printButton = screen.getByText('Print');
      fireEvent.click(printButton);
      
      expect(mockOpen).toHaveBeenCalledWith('', '_blank');
      expect(mockPrintWindow.document.write).toHaveBeenCalledWith(
        expect.stringContaining('My Lucky Number')
      );
      expect(mockPrintWindow.print).toHaveBeenCalled();
    });
  });

  describe('Number styling', () => {
    it('should apply correct color classes for different numbers', () => {
      const { rerender } = render(<NumberDisplay number={1} isComplete={false} />);
      expect(screen.getByLabelText('Lucky number 1')).toHaveClass('text-red-500');
      
      rerender(<NumberDisplay number={2} isComplete={false} />);
      expect(screen.getByLabelText('Lucky number 2')).toHaveClass('text-blue-500');
      
      rerender(<NumberDisplay number={3} isComplete={false} />);
      expect(screen.getByLabelText('Lucky number 3')).toHaveClass('text-green-500');
    });

    it('should apply correct background classes for different numbers', () => {
      render(<NumberDisplay number={1} isComplete={false} />);
      
      const numberCircle = screen.getByLabelText('Lucky number 1').parentElement;
      expect(numberCircle).toHaveClass('bg-red-50', 'border-red-200');
    });
  });

  describe('Animations', () => {
    it('should have animation classes applied', () => {
      render(<NumberDisplay number={5} isComplete={false} />);
      
      const numberElement = screen.getByLabelText('Lucky number 5');
      expect(numberElement).toHaveClass('animate-scale-in');
    });

    it('should show confetti elements', async () => {
      render(<NumberDisplay number={7} isComplete={false} />);
      
      // Wait for confetti animation to trigger
      await waitFor(() => {
        const confettiElements = document.querySelectorAll('.animate-bounce-gentle');
        expect(confettiElements.length).toBeGreaterThan(0);
      }, { timeout: 1000 });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<NumberDisplay number={10} isComplete={false} />);
      
      expect(screen.getByLabelText('Lucky number 10')).toBeInTheDocument();
    });

    it('should have proper heading structure', () => {
      render(<NumberDisplay number={1} isComplete={false} />);
      
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Congratulations!');
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Lucky Number 1');
    });

    it('should have focusable buttons', () => {
      render(<NumberDisplay number={6} isComplete={false} />);
      
      const shareButton = screen.getByText(/Share Your Lucky Number/);
      const refreshButton = screen.getByText('Refresh');
      const printButton = screen.getByText('Print');
      
      expect(shareButton).toBeVisible();
      expect(refreshButton).toBeVisible();
      expect(printButton).toBeVisible();
      
      // Test keyboard navigation
      shareButton.focus();
      expect(document.activeElement).toBe(shareButton);
    });
  });

  describe('Responsive design', () => {
    it('should have responsive classes', () => {
      render(<NumberDisplay number={8} isComplete={false} />);
      
      const numberElement = screen.getByLabelText('Lucky number 8');
      expect(numberElement).toHaveClass('text-6xl', 'sm:text-5xl');
    });
  });
});