import { useState, useEffect } from 'react';
import { AppState, LuckyNumberError } from './types';
import { getUserId, storeAssignedNumber, getStoredAssignedNumber } from './utils/userIdentification';
import { apiService, getNetworkStatus, onNetworkStatusChange } from './services/api';
import { createErrorInfo, logError, getNetworkErrorMessage } from './utils/errorHandling';
import NumberDisplay from './components/NumberDisplay';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  const [state, setState] = useState<AppState>({
    isLoading: true,
    assignedNumber: null,
    hasAssignment: false,
    error: null,
    systemStatus: null,
  });

  const [userId] = useState(() => getUserId());
  const [isOnline, setIsOnline] = useState(() => getNetworkStatus().isOnline);

  // Check for existing assignment on load
  useEffect(() => {
    initializeApp();
  }, []);

  // Monitor network status
  useEffect(() => {
    const cleanup = onNetworkStatusChange(setIsOnline);
    return cleanup;
  }, []);

  // Retry when coming back online
  useEffect(() => {
    if (isOnline && state.error && state.error.includes('Network')) {
      handleRetry();
    }
  }, [isOnline]);

  const initializeApp = async () => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      // First check localStorage for quick loading
      const localNumber = getStoredAssignedNumber();
      if (localNumber) {
        // Show cached number immediately, then verify with server
        setState(prev => ({
          ...prev,
          assignedNumber: localNumber,
          hasAssignment: true,
          isLoading: false,
        }));

        // Verify with server in background
        verifyAssignmentInBackground(localNumber);
        return;
      }

      // No local cache, check server
      await checkExistingAssignment();
    } catch (error) {
      handleError(error, { operation: 'initialize_application' });
    }
  };

  const verifyAssignmentInBackground = async (localNumber: number) => {
    try {
      const response = await apiService.checkNumber(userId);

      if (response.success && response.hasAssignment) {
        if (response.number !== localNumber) {
          // Server has different number, update local cache
          setState(prev => ({ ...prev, assignedNumber: response.number || null }));
          if (response.number) {
            storeAssignedNumber(response.number);
          }
        }
      } else {
        // Server says no assignment, but we have local cache
        // This could happen if server data was reset
        console.warn('Local cache mismatch with server');
      }
    } catch (error) {
      // Silently fail background verification
      console.warn('Background verification failed:', error);
    }
  };

  const checkExistingAssignment = async () => {
    try {
      const response = await apiService.checkNumber(userId);

      if (response.success && response.hasAssignment && response.number) {
        setState(prev => ({
          ...prev,
          assignedNumber: response.number!,
          hasAssignment: true,
          isLoading: false,
        }));
        storeAssignedNumber(response.number);

        // Get system status for completeness info
        updateSystemStatus();
      } else {
        // No existing assignment, assign new number
        await assignNewNumber();
      }
    } catch (error) {
      handleError(error, { operation: 'check_existing_assignment' });
    }
  };

  const assignNewNumber = async () => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      const response = await apiService.assignNumber(userId);

      if (response.success && response.number) {
        setState(prev => ({
          ...prev,
          assignedNumber: response.number!,
          hasAssignment: true,
          isLoading: false,
          systemStatus: {
            availableCount: response.isComplete ? 0 : 1, // Approximate
            totalAssigned: response.isComplete ? 12 : 11,
            isComplete: response.isComplete,
          },
        }));
        storeAssignedNumber(response.number);

        // Get accurate system status
        updateSystemStatus();
      } else {
        // Handle case where assignment failed
        setState(prev => ({
          ...prev,
          error: response.message || 'Failed to assign number',
          isLoading: false,
          systemStatus: {
            availableCount: 0,
            totalAssigned: 12,
            isComplete: true,
          },
        }));
      }
    } catch (error) {
      handleError(error, { operation: 'assign_new_number' });
    }
  };

  const updateSystemStatus = async () => {
    try {
      const statusResponse = await apiService.getStatus();

      if (statusResponse.success) {
        setState(prev => ({
          ...prev,
          systemStatus: {
            availableCount: statusResponse.availableCount,
            totalAssigned: statusResponse.totalAssigned,
            isComplete: statusResponse.isComplete,
          },
        }));
      }
    } catch (error) {
      // Don't show error for status update failures
      console.warn('Failed to update system status:', error);
    }
  };

  const handleError = (error: any, context?: Record<string, any>) => {
    // Create comprehensive error info
    const errorInfo = createErrorInfo(error, {
      userId,
      isOnline,
      url: window.location.href,
      timestamp: new Date().toISOString(),
      ...context,
    });

    // Log error for debugging and monitoring
    logError(errorInfo);

    // Special handling for specific error codes
    if (error instanceof LuckyNumberError && error.code === 'ALL_NUMBERS_ASSIGNED') {
      setState(prev => ({
        ...prev,
        error: null,
        isLoading: false,
        hasAssignment: false,
        systemStatus: {
          availableCount: 0,
          totalAssigned: 12,
          isComplete: true,
        },
      }));
      return;
    }

    // Handle network-specific errors
    let errorMessage = errorInfo.userMessage;
    if (!isOnline) {
      errorMessage = getNetworkErrorMessage(false);
    }

    setState(prev => ({
      ...prev,
      error: errorMessage,
      isLoading: false,
    }));
  };

  const handleRetry = () => {
    if (!isOnline) {
      setState(prev => ({
        ...prev,
        error: 'You appear to be offline. Please check your internet connection.',
      }));
      return;
    }

    initializeApp();
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {state.isLoading ? (
            <LoadingSpinner />
          ) : state.error ? (
            <div className="text-center">
              <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
                <div className="text-red-500 text-6xl mb-4">⚠️</div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-4">
                  Oops! Something went wrong
                </h2>
                <p className="text-gray-600 mb-6">{state.error}</p>
                <button
                  onClick={handleRetry}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200"
                >
                  Try Again
                </button>
              </div>
            </div>
          ) : state.hasAssignment && state.assignedNumber ? (
            <NumberDisplay
              number={state.assignedNumber}
              isComplete={state.systemStatus?.isComplete || false}
            />
          ) : (
            <div className="text-center">
              <div className="bg-white rounded-2xl shadow-lg p-8">
                <div className="text-gray-400 text-6xl mb-4">😔</div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-4">
                  All Numbers Assigned
                </h2>
                <p className="text-gray-600">
                  All 12 lucky numbers have been assigned to other users.
                  Thank you for your interest!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;