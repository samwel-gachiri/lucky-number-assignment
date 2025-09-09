import React, { Component, ErrorInfo, ReactNode } from 'react';
import { handleComponentError, getRecoveryActions } from '../utils/errorHandling';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
  errorDetails?: any;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Use comprehensive error handling
    const errorDetails = handleComponentError(error, errorInfo, 'ErrorBoundary');

    this.setState({
      error,
      errorInfo,
      errorDetails,
    });
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: undefined,
      errorInfo: undefined,
      errorDetails: undefined
    });
  };

  handleReload = () => {
    window.location.reload();
  };

  handleCopyError = () => {
    if (this.state.error && navigator.clipboard) {
      const errorText = `Error: ${this.state.error.message}\nURL: ${window.location.href}\nTime: ${new Date().toISOString()}\nStack: ${this.state.error.stack}`;
      navigator.clipboard.writeText(errorText).then(() => {
        alert('Error details copied to clipboard');
      }).catch(() => {
        console.error('Failed to copy error details');
      });
    }
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
          <div className="w-full max-w-md">
            <div className="bg-white rounded-3xl shadow-2xl p-8 text-center">
              {/* Error Icon */}
              <div className="text-8xl mb-6 animate-bounce-gentle">
                😵
              </div>

              {/* Error Title */}
              <h1 className="text-3xl font-bold text-gray-800 mb-4">
                Oops! Something went wrong
              </h1>

              {/* Error Description */}
              <p className="text-gray-600 mb-6 leading-relaxed">
                We encountered an unexpected error while loading your lucky number.
                Don't worry, your assignment is safe!
              </p>

              {/* Error Details (Development Mode) */}
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <details className="mb-6 text-left">
                  <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900 mb-2">
                    Technical Details (Development)
                  </summary>
                  <div className="bg-gray-50 rounded-lg p-4 text-xs font-mono text-gray-700 overflow-auto max-h-32">
                    <div className="mb-2">
                      <strong>Error:</strong> {this.state.error.message}
                    </div>
                    {this.state.errorInfo && (
                      <div>
                        <strong>Stack:</strong>
                        <pre className="whitespace-pre-wrap mt-1">
                          {this.state.errorInfo.componentStack}
                        </pre>
                      </div>
                    )}
                  </div>
                </details>
              )}

              {/* Action Buttons */}
              <div className="space-y-4">
                {/* Generate recovery actions */}
                {(() => {
                  const recoveryActions = this.state.errorDetails
                    ? getRecoveryActions(this.state.errorDetails, {
                      onRetry: this.handleRetry,
                      onRefresh: this.handleReload,
                    })
                    : [
                      { strategy: 'retry' as const, label: 'Try Again 🔄', action: this.handleRetry, primary: true },
                      { strategy: 'refresh' as const, label: 'Reload Page', action: this.handleReload },
                    ];

                  const primaryAction = recoveryActions.find(action => action.primary);
                  const secondaryActions = recoveryActions.filter(action => !action.primary);

                  return (
                    <>
                      {primaryAction && (
                        <button
                          onClick={primaryAction.action}
                          className="w-full btn-primary"
                        >
                          {primaryAction.label}
                        </button>
                      )}

                      <div className="flex space-x-4">
                        {secondaryActions.map((action, index) => (
                          <button
                            key={index}
                            onClick={action.action}
                            className="flex-1 btn-secondary"
                          >
                            {action.label}
                          </button>
                        ))}

                        <button
                          onClick={this.handleCopyError}
                          className="flex-1 btn-secondary"
                        >
                          Copy Error
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Help Text */}
              <div className="mt-8 pt-6 border-t border-gray-100">
                <p className="text-sm text-gray-500">
                  If the problem persists, try refreshing the page or clearing your browser cache.
                </p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Functional component wrapper for easier usage with hooks
export const ErrorBoundaryWrapper: React.FC<{ children: ReactNode }> = ({
  children
}) => {
  return (
    <ErrorBoundary>
      {children}
    </ErrorBoundary>
  );
};

export default ErrorBoundary;