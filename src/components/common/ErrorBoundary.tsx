import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface ErrorBoundaryProps {
  readonly children: ReactNode
}

interface ErrorBoundaryState {
  readonly hasError: boolean
}

/**
 * Catches render-time crashes so a single broken component degrades to a
 * recoverable message instead of unmounting the whole app and leaving a blank
 * page.
 *
 * Still a class component: React provides no hook equivalent of
 * `componentDidCatch`, so this is the one place a class is required.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // The hook a real monitoring service (Sentry, Datadog) would report from.
    console.error('Unhandled render error:', error, errorInfo?.componentStack)
  }

  private readonly handleReload = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="page">
          <div className="state-message state-message--error" role="alert">
            <p className="state-message__title">Something went wrong</p>
            <p className="state-message__description">
              The page could not be displayed. Reloading usually fixes it — your
              trips are saved.
            </p>
            <button
              type="button"
              className="button button--secondary"
              onClick={this.handleReload}
            >
              <span>Reload the app</span>
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
