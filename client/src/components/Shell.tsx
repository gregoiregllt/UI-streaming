import { useState, useEffect } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { moduleRegistry } from '../runtime/module-registry';
import { ErrorDisplay } from './ErrorDisplay';
import { UserInput } from './UserInput';
import { CodePreview } from './CodePreview';
import { ErrorBoundary } from './ErrorBoundary';

export function Shell() {
  // Connect via proxy - Vite will forward /ws to ws://localhost:8080
  const { state, sendRequest } = useWebSocket('ws://localhost:3000/ws');
  const [currentComponent, setCurrentComponent] = useState<React.ComponentType | null>(null);
  const [showCode, setShowCode] = useState(false);

  useEffect(() => {
    // Subscribe to component updates from registry
    const unsubscribe = moduleRegistry.subscribe(() => {
      const entry = moduleRegistry.getCurrentComponent();
      if (entry) {
        setCurrentComponent(() => entry.component);
      }
    });

    // Initialize with current component if any
    const entry = moduleRegistry.getCurrentComponent();
    if (entry) {
      setCurrentComponent(() => entry.component);
    }

    return unsubscribe;
  }, []);

  const Component = currentComponent;

  const getStatusMessage = () => {
    switch (state.status) {
      case 'thinking':
        return 'Thinking...';
      case 'generating':
        return 'Generating component...';
      case 'retrying':
        return `Retrying (${state.currentAttempt}/${state.maxAttempts})...`;
      case 'complete':
        return 'Complete!';
      case 'failed':
        return 'Failed';
      case 'timeout':
        return 'Timeout';
      default:
        return null;
    }
  };

  const statusMessage = getStatusMessage();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Streaming UI</h1>
            <p className="text-sm text-gray-500">AI-powered React component generator</p>
          </div>
          <div className="flex items-center gap-4">
            {state.connected ? (
              <span className="flex items-center text-sm text-green-600">
                <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
                Connected
              </span>
            ) : (
              <span className="flex items-center text-sm text-red-600">
                <span className="w-2 h-2 bg-red-600 rounded-full mr-2"></span>
                Disconnected
              </span>
            )}
            <button
              onClick={() => setShowCode(!showCode)}
              className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              {showCode ? 'Hide Code' : 'Show Code'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Status Bar */}
        {statusMessage && state.status !== 'idle' && (
          <div className="mb-4 px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center">
              {state.status !== 'complete' && state.status !== 'failed' && state.status !== 'timeout' && (
                <svg
                  className="animate-spin h-5 w-5 text-blue-600 mr-3"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              )}
              <span className="text-blue-700 font-medium">{statusMessage}</span>
            </div>
          </div>
        )}

        {/* Error Display */}
        {state.error && (
          <ErrorDisplay
            error={state.error}
            attempt={state.currentAttempt}
            maxAttempts={state.maxAttempts}
          />
        )}

        {/* Component Render Area */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-6 min-h-[400px]">
          {Component ? (
            <ErrorBoundary
              fallback={(error) => (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <h3 className="text-red-800 font-bold mb-2">Runtime Error:</h3>
                  <pre className="text-sm text-red-700 whitespace-pre-wrap font-mono">
                    {error.message}
                  </pre>
                  {error.stack && (
                    <details className="mt-2">
                      <summary className="text-sm text-red-600 cursor-pointer">
                        Stack trace
                      </summary>
                      <pre className="text-xs text-red-600 mt-2 whitespace-pre-wrap font-mono">
                        {error.stack}
                      </pre>
                    </details>
                  )}
                </div>
              )}
            >
              <Component />
            </ErrorBoundary>
          ) : (
            <div className="text-gray-400 text-center py-16">
              <svg
                className="mx-auto h-12 w-12 text-gray-300 mb-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                />
              </svg>
              <p className="text-lg">No component loaded</p>
              <p className="text-sm mt-2">Enter a prompt below to generate a React component</p>
            </div>
          )}
        </div>

        {/* Code Preview */}
        {showCode && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Source Code</h2>
            <CodePreview />
          </div>
        )}

        {/* User Input */}
        <UserInput
          onSubmit={sendRequest}
          disabled={!state.connected}
          status={state.status}
        />
      </main>
    </div>
  );
}
