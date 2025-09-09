import React, { useState, useEffect } from 'react';

interface NumberDisplayProps {
  number: number;
  isComplete: boolean;
}

const NumberDisplay: React.FC<NumberDisplayProps> = ({ number, isComplete }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    // Trigger entrance animation
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);

    // Trigger confetti animation
    const confettiTimer = setTimeout(() => {
      setShowConfetti(true);
    }, 800);

    return () => {
      clearTimeout(timer);
      clearTimeout(confettiTimer);
    };
  }, []);

  const getNumberColor = (num: number): string => {
    const colors = [
      'text-red-500',    // 1
      'text-blue-500',   // 2
      'text-green-500',  // 3
      'text-yellow-500', // 4
      'text-purple-500', // 5
      'text-pink-500',   // 6
      'text-indigo-500', // 7
      'text-orange-500', // 8
      'text-teal-500',   // 9
      'text-cyan-500',   // 10
      'text-lime-500',   // 11
      'text-rose-500',   // 12
    ];
    return colors[num - 1] || 'text-gray-500';
  };

  const getNumberBg = (num: number): string => {
    const backgrounds = [
      'bg-red-50 border-red-200',    // 1
      'bg-blue-50 border-blue-200',   // 2
      'bg-green-50 border-green-200',  // 3
      'bg-yellow-50 border-yellow-200', // 4
      'bg-purple-50 border-purple-200', // 5
      'bg-pink-50 border-pink-200',   // 6
      'bg-indigo-50 border-indigo-200', // 7
      'bg-orange-50 border-orange-200', // 8
      'bg-teal-50 border-teal-200',   // 9
      'bg-cyan-50 border-cyan-200',   // 10
      'bg-lime-50 border-lime-200',   // 11
      'bg-rose-50 border-rose-200',   // 12
    ];
    return backgrounds[num - 1] || 'bg-gray-50 border-gray-200';
  };

  const shareText = `I got lucky number ${number}! 🍀`;
  const shareUrl = window.location.href;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Lucky Number',
          text: shareText,
          url: shareUrl,
        });
      } catch (error) {
        console.log('Share cancelled or failed');
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        alert('Copied to clipboard!');
      } catch (error) {
        console.error('Failed to copy to clipboard');
      }
    }
  };

  return (
    <div className="text-center relative">
      {/* Confetti Animation */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className={`absolute w-2 h-2 rounded-full animate-bounce-gentle ${
                ['bg-red-400', 'bg-blue-400', 'bg-green-400', 'bg-yellow-400', 'bg-purple-400'][i % 5]
              }`}
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 50}%`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${2 + Math.random() * 2}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Main Card */}
      <div 
        className={`bg-white rounded-3xl shadow-2xl p-8 transform transition-all duration-700 ${
          isVisible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-8 opacity-0 scale-95'
        }`}
      >
        {/* Header */}
        <div className="mb-8">
          <div className="text-6xl mb-4 animate-bounce-gentle">🍀</div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Congratulations!
          </h1>
          <p className="text-gray-600">
            Your lucky number is ready
          </p>
        </div>

        {/* Number Display */}
        <div 
          className={`mx-auto number-circle mb-8 ${
            getNumberBg(number)
          } ${isVisible ? 'animate-glow' : ''} shadow-glow`}
        >
          <span 
            className={`text-6xl sm:text-5xl font-bold ${getNumberColor(number)} animate-scale-in`}
            aria-label={`Lucky number ${number}`}
          >
            {number}
          </span>
        </div>

        {/* Message */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-3">
            Lucky Number {number}
          </h2>
          <p className="text-gray-600 leading-relaxed">
            This unique number is yours! No one else in the world has been assigned this number.
            {isComplete && (
              <span className="block mt-2 text-sm font-medium text-amber-600">
                🎉 You got the final number! All 12 numbers are now assigned.
              </span>
            )}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-4">
          <button
            onClick={handleShare}
            className="w-full btn-primary animate-slide-up"
          >
            Share Your Lucky Number 🎉
          </button>
          
          <div className="flex space-x-4">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 btn-secondary interactive"
            >
              Refresh
            </button>
            
            <button
              onClick={() => {
                const element = document.createElement('div');
                element.innerHTML = `
                  <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px;">
                    <h1 style="color: #333; margin-bottom: 20px;">My Lucky Number</h1>
                    <div style="width: 100px; height: 100px; border-radius: 50%; background: #f0f9ff; border: 3px solid #3b82f6; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px;">
                      <span style="font-size: 48px; font-weight: bold; color: #3b82f6;">${number}</span>
                    </div>
                    <p style="color: #666;">Generated by Lucky Number Assignment System</p>
                  </div>
                `;
                const printWindow = window.open('', '_blank');
                if (printWindow) {
                  printWindow.document.write(element.innerHTML);
                  printWindow.document.close();
                  printWindow.print();
                }
              }}
              className="flex-1 btn-secondary interactive no-print"
            >
              Print
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-gray-100">
          <p className="text-sm text-gray-500">
            Keep this number safe - it's uniquely yours! 
            <span className="block mt-1">
              Generated on {new Date().toLocaleDateString()}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default NumberDisplay;