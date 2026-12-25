import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="auth-screen vb-splash">
          <div className="auth-card">
            <div className="auth-badge">VB</div>
            <h2 className="auth-title">Something went wrong</h2>
            <p className="auth-sub">
              A rendering error occurred. Reload to restore VibeBridge.
            </p>
            <button
              type="button"
              className="google-btn"
              onClick={() => window.location.reload()}
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
