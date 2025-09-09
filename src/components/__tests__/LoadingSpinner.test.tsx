import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import LoadingSpinner from '../LoadingSpinner';

describe('LoadingSpinner Component', () => {
  it('should render with default props', () => {
    render(<LoadingSpinner />);
    
    expect(screen.getByText(/Finding your lucky number/)).toBeInTheDocument();
    expect(screen.getByText('🎲')).toBeInTheDocument();
  });

  it('should render with custom message', () => {
    const customMessage = 'Loading your data...';
    render(<LoadingSpinner message={customMessage} />);
    
    expect(screen.getByText(customMessage)).toBeInTheDocument();
  });

  it('should render with different sizes', () => {
    const { rerender } = render(<LoadingSpinner size="small" />);
    
    // Check if small size classes are applied
    const container = screen.getByText('🎲').closest('div');
    expect(container).toHaveClass('p-4');
    
    rerender(<LoadingSpinner size="medium" />);
    const mediumContainer = screen.getByText('🎲').closest('div');
    expect(mediumContainer).toHaveClass('p-6');
    
    rerender(<LoadingSpinner size="large" />);
    const largeContainer = screen.getByText('🎲').closest('div');
    expect(largeContainer).toHaveClass('p-8');
  });

  it('should have animated elements', () => {
    render(<LoadingSpinner />);
    
    // Check for animated emoji
    const emoji = screen.getByText('🎲');
    expect(emoji).toHaveClass('animate-wiggle');
    
    // Check for loading dots
    const loadingDots = document.querySelectorAll('.loading-dot');
    expect(loadingDots).toHaveLength(3);
    
    loadingDots.forEach(dot => {
      expect(dot).toHaveClass('animate-bounce');
    });
  });

  it('should have spinner elements with correct animations', () => {
    render(<LoadingSpinner />);
    
    // Check for main spinner
    const spinners = document.querySelectorAll('.animate-spin');
    expect(spinners.length).toBeGreaterThanOrEqual(2); // Outer and inner rings
  });

  it('should display progress indicators', () => {
    render(<LoadingSpinner />);
    
    expect(screen.getByText('Checking availability')).toBeInTheDocument();
    expect(screen.getByText('🔍')).toBeInTheDocument();
    
    // Check for progress bar
    const progressBar = document.querySelector('.bg-gradient-to-r.from-blue-500.to-purple-600');
    expect(progressBar).toBeInTheDocument();
  });

  it('should show fun loading message', () => {
    render(<LoadingSpinner />);
    
    expect(screen.getByText(/Shuffling the cosmic dice/)).toBeInTheDocument();
    expect(screen.getByText('✨')).toBeInTheDocument();
  });

  it('should have floating elements', () => {
    render(<LoadingSpinner />);
    
    // Check for floating emoji elements
    const floatingElements = document.querySelectorAll('.animate-float');
    expect(floatingElements.length).toBeGreaterThan(0);
    
    // Check that they contain the expected emojis
    const expectedEmojis = ['🍀', '⭐', '🎯', '🎪', '🎨', '🎭'];
    const foundEmojis = Array.from(floatingElements).map(el => el.textContent);
    
    expectedEmojis.forEach(emoji => {
      expect(foundEmojis).toContain(emoji);
    });
  });

  it('should have proper styling classes', () => {
    render(<LoadingSpinner />);
    
    // Check main container styling
    const mainContainer = screen.getByText('🎲').closest('.card');
    expect(mainContainer).toHaveClass('animate-slide-down');
    
    // Check for shadow effects
    const spinnerElements = document.querySelectorAll('.shadow-glow, .shadow-glow-purple');
    expect(spinnerElements.length).toBeGreaterThan(0);
  });

  it('should be accessible', () => {
    render(<LoadingSpinner />);
    
    // Check for proper heading structure
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toHaveTextContent(/Finding your lucky number/);
    
    // Check that loading state is communicated
    expect(screen.getByText(/Finding your lucky number/)).toBeInTheDocument();
  });

  it('should handle different size configurations correctly', () => {
    const { rerender } = render(<LoadingSpinner size="small" />);
    
    // Small size should have smaller spinner
    let spinner = document.querySelector('.w-8.h-8');
    expect(spinner).toBeInTheDocument();
    
    rerender(<LoadingSpinner size="medium" />);
    spinner = document.querySelector('.w-12.h-12');
    expect(spinner).toBeInTheDocument();
    
    rerender(<LoadingSpinner size="large" />);
    spinner = document.querySelector('.w-16.h-16');
    expect(spinner).toBeInTheDocument();
  });

  it('should have responsive design elements', () => {
    render(<LoadingSpinner />);
    
    // Check that elements have responsive classes or are designed to work on mobile
    const container = document.querySelector('.card');
    expect(container).toBeInTheDocument();
    
    // Floating elements should be positioned relatively
    const floatingElements = document.querySelectorAll('.animate-float');
    floatingElements.forEach(element => {
      expect(element).toHaveClass('absolute');
    });
  });
});