import React from 'react';

interface LoadingSpinnerProps {
  message?: string;
  size?: 'small' | 'medium' | 'large';
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message = "Finding your lucky number...",
  size = 'large'
}) => {
  const getSizeClasses = () => {
    switch (size) {
      case 'small':
        return {
          container: 'p-4',
          spinner: 'w-8 h-8',
          text: 'text-sm',
          emoji: 'text-2xl',
        };
      case 'medium':
        return {
          container: 'p-6',
          spinner: 'w-12 h-12',
          text: 'text-base',
          emoji: 'text-4xl',
        };
      case 'large':
      default:
        return {
          container: 'p-8',
          spinner: 'w-16 h-16',
          text: 'text-lg',
          emoji: 'text-6xl',
        };
    }
  };

  const sizeClasses = getSizeClasses();

  return (
    <div className="text-center">
      <div className={`card ${sizeClasses.container} animate-slide-down`}>
        {/* Animated Emoji */}
        <div className={`${sizeClasses.emoji} mb-6 animate-wiggle`}>
          🎲
        </div>

        {/* Main Spinner */}
        <div className="relative mb-6 flex justify-center">
          {/* Outer Ring */}
          <div
            className={`${sizeClasses.spinner} border-4 border-gray-200 rounded-full animate-spin shadow-glow`}
            style={{ borderTopColor: '#3b82f6' }}
          />

          {/* Inner Ring */}
          <div
            className={`absolute top-2 left-2 ${size === 'small' ? 'w-4 h-4' : size === 'medium' ? 'w-8 h-8' : 'w-12 h-12'
              } border-2 border-purple-200 rounded-full animate-spin shadow-glow-purple`}
            style={{
              borderTopColor: '#8b5cf6',
              animationDirection: 'reverse',
              animationDuration: '1.5s'
            }}
          />
        </div>

        {/* Loading Message */}
        <div className="space-y-3">
          <h2 className={`font-semibold text-gray-800 ${sizeClasses.text}`}>
            {message}
          </h2>

          {/* Animated Dots */}
          <div className="loading-dots">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="loading-dot"
                style={{
                  animationDelay: `${i * 0.2}s`,
                  animationDuration: '1s',
                }}
              />
            ))}
          </div>
        </div>

        {/* Progress Indicators */}
        <div className="mt-6 space-y-2">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Checking availability</span>
            <span>🔍</span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full animate-pulse"
              style={{
                width: '100%',
                animation: 'progress 2s ease-in-out infinite',
              }}
            />
          </div>
        </div>

        {/* Fun Loading Messages */}
        <div className="mt-4">
          <p className="text-sm text-gray-500 animate-pulse">
            Shuffling the cosmic dice... ✨
          </p>
        </div>
      </div>

      {/* Floating Elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute text-2xl opacity-30 animate-float"
            style={{
              left: `${10 + (i * 15)}%`,
              top: `${20 + (i % 3) * 20}%`,
              animationDelay: `${i * 0.5}s`,
              animationDuration: `${3 + (i % 2)}s`,
            }}
          >
            {['🍀', '⭐', '🎯', '🎪', '🎨', '🎭'][i]}
          </div>
        ))}
      </div>


    </div>
  );
};

export default LoadingSpinner;