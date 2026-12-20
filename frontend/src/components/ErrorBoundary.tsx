import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

/** Catches unexpected render errors so the page never goes completely blank. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('GiveTogether crashed while rendering:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="crash-screen" role="alert">
          <p className="eyebrow">Something went wrong</p>
          <h1>GiveTogether hit an unexpected snag.</h1>
          <p>
            Your data is safe. Reload the page to get back to donations, requests, and deliveries.
          </p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => window.location.reload()}
          >
            Reload GiveTogether
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
