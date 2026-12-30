import { Component } from "react";

// Without this, any render error (or a page chunk that fails to load after a deploy) leaves a blank screen.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container py-5 text-center" role="alert">
        <h4>Something went wrong on this page.</h4>
        <button type="button" className="btn btn-navy mt-3" onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}
