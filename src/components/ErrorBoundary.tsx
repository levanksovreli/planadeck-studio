import React from 'react';
import { AlertCircle, RotateCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  variant?: 'full' | 'workspace';
  resetKey?: string | null;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[PlanaDeck ErrorBoundary]', error, info);
  }

  handleReset = (): void => {
    if (this.props.onReset) {
      this.setState({ hasError: false, errorMessage: '' });
      this.props.onReset();
      return;
    }
    this.handleReload();
  };

  handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      const isWorkspace = this.props.variant === 'workspace';
      return (
        <div
          className={`flex items-center justify-center px-4 text-slate-900 dark:text-slate-100 ${
            isWorkspace
              ? 'py-16'
              : 'min-h-screen bg-[#FAFAFA] dark:bg-slate-950'
          }`}
        >
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-sm dark:border-rose-900/60 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              <div className="min-w-0">
                <h1 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Something went wrong
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  PlanaDeck Studio encountered an unexpected error while
                  rendering your workspace.
                </p>
                {this.state.errorMessage && (
                  <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] text-rose-700 dark:border-slate-800 dark:bg-slate-950 dark:text-rose-300">
                    {this.state.errorMessage}
                  </pre>
                )}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              {this.props.onReset && (
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <span>Return to Workspaces</span>
                </button>
              )}
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <RotateCw className="h-3.5 w-3.5 shrink-0" />
                <span>Reload Workspace</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
