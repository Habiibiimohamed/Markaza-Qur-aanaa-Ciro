import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Portal ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F2F5F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-gray-200 rounded-xl p-8 text-center">
            <h1 className="text-xl font-semibold text-[#0B2545] mb-2">
              Rakkoon uumameera / Something went wrong
            </h1>
            <p className="text-sm text-[#6B7280] mb-6 leading-relaxed">
              Fuula kana irra deebi’aa banaa yookaan gara fuula jalqabaatti deebi’aa.
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  Object.keys(sessionStorage).forEach((k) => {
                    if (k.startsWith('markaza_chunk_reload_')) {
                      sessionStorage.removeItem(k);
                    }
                  });
                } catch {
                  // ignore storage errors
                }
                this.setState({ hasError: false, errorMessage: '' });
                window.location.hash = '#/';
                window.location.reload();
              }}
              className="px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-medium hover:bg-[#071A33] transition-colors min-h-[44px]"
            >
              Irra Deebi’ii Bani / Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
