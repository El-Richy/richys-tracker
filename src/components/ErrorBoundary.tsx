import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto grid min-h-screen max-w-[430px] content-center gap-5 px-[18px]">
          <div>
            <h1>Algo salió mal</h1>
            <p className="mt-2 break-words text-text-secondary">{this.state.error?.message || 'Error desconocido'}</p>
          </div>
          <button type="button" onClick={() => window.location.reload()} className="btn btn-go">Recargar</button>
        </div>
      );
    }

    return this.props.children;
  }
}