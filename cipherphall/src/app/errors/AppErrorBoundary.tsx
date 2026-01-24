import { Component, ReactNode } from "react";

type AppErrorBoundaryState = {
  hasError: boolean;
  error: Error | null;
};

type AppErrorBoundaryProps = {
  children: ReactNode;
};

class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: unknown) {
    console.error("AppErrorBoundary caught error", error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div className="error-boundary__card">
            <h1>System Fault</h1>
            <p>
              The console hit an unexpected fault. Reload to reinitialize the
              shell.
            </p>
            <div className="error-boundary__details">
              {this.state.error?.message ?? "Unknown error"}
            </div>
            <button
              className="error-boundary__button"
              type="button"
              onClick={this.handleReload}
            >
              Reload Shell
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default AppErrorBoundary;
