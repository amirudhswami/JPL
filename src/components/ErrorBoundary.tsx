import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: ''
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.'
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('JPL ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      let readableMessage = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed && typeof parsed.error === 'string') {
          readableMessage = parsed.error;
        }
      } catch {
        // Keep plain error message if not JSON
      }

      return (
        <div className="min-h-screen bg-[#070709] text-stone-100 flex items-center justify-center px-6 py-12">
          <div className="max-w-lg w-full bg-[#121218] border border-amber-500/25 rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto mb-5">
              <AlertTriangle className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white mb-2">
              JPL Encountered an Issue
            </h1>
            <p className="text-sm text-stone-400 leading-relaxed mb-6">{readableMessage}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <RotateCcw className="w-4 h-4" />
              Reload JPL Portal
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
