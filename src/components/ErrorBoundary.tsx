import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'Ocurrió un inconveniente al cargar la aplicación.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        friendly = 'No pudimos sincronizar los datos en este momento. Intentá recargar la página.';
      }
    } catch {
      if (error.message) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#14100E] text-[#F5EFE6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1D1714] border border-[rgba(255,248,238,0.12)] rounded-2xl p-7 text-center space-y-4">
            <h1 className="font-display text-2xl font-semibold text-[#F5EFE6]">
              Restaurante y Parrillada Los Hermanos
            </h1>
            <p className="text-sm text-[#A39689] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] text-sm font-semibold text-[#F5EFE6] transition-colors cursor-pointer"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
