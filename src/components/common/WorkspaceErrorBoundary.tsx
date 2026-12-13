import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '../ui';

interface WorkspaceErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string;
}

interface WorkspaceErrorBoundaryState {
  error: Error | null;
}

export class WorkspaceErrorBoundary extends Component<
  WorkspaceErrorBoundaryProps,
  WorkspaceErrorBoundaryState
> {
  state: WorkspaceErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): WorkspaceErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(prevProps: WorkspaceErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is captured in state for user-visible recovery UI.
  }

  private handleRetry = () => {
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    const message = this.state.error.message?.trim() || 'Unexpected rendering error.';

    return (
      <main
        role="alert"
        className="flex min-w-0 flex-1 items-center justify-center bg-zinc-950 p-6"
      >
        <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-zinc-900/80 p-6 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-zinc-100">
            Something went wrong
          </h2>
          <p className="mt-1.5 break-words text-xs leading-relaxed text-zinc-400">
            {message}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={this.handleRetry}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Try again
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
            >
              Reload page
            </Button>
          </div>
        </div>
      </main>
    );
  }
}
