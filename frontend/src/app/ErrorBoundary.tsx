import React from 'react';
import { Link } from 'react-router-dom';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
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
