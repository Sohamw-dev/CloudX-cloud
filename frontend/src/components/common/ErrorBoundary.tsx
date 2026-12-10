import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AppIconTile, TileAlertIcon, TileRefreshIcon } from './AppIcons';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    void error;
    void info;
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-[#0b0d11]">
          <div className="max-w-md rounded-md border border-slate-200 bg-white p-6 shadow-sm dark:border-white/15 dark:bg-[#14171d]">
            <div className="flex items-center gap-3 text-slate-900 dark:text-[#00B8F4]">
              <AppIconTile size="lg">
                <TileAlertIcon className="h-5 w-5" />
              </AppIconTile>
              <h1 className="text-lg font-semibold">Application Error</h1>
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 rounded-sm bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <AppIconTile size="xs">
                <TileRefreshIcon className="h-3.5 w-3.5" />
              </AppIconTile>
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
