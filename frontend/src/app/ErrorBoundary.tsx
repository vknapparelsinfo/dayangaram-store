import React from 'react';
import { Link } from 'react-router-dom';
import { captureAppError } from '../lib/monitoring';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    captureAppError(error, {
      boundary: 'root',
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="page paper">
          <div className="content">
            <h1>Something went wrong</h1>
            <p>Please reload the page or return to the storefront.</p>
            <div className="buyActions" style={{ marginTop: '1rem' }}>
              <button
                type="button"
                className="cta dark"
                onClick={() => window.location.reload()}
              >
                Reload
              </button>
              <Link
                to="/"
                className="cta outline"
                onClick={() => this.setState({ hasError: false })}
              >
                Home
              </Link>
            </div>
          </div>
        </section>
      );
    }
    return this.props.children;
  }
}
