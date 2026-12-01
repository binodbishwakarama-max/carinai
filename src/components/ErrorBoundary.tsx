import * as React from "react"

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallbackTitle?: string
  fallbackMessage?: string
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

/** Isolates unexpected rendering or GSAP animation failures from taking down the entire page. */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, message: "" }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "An unexpected rendering error occurred.",
    }
  }

  componentDidCatch(error: Error) {
    if (typeof console !== "undefined") {
      console.error("[Cairn ErrorBoundary]", error)
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="cnl-error-box" role="alert">
          <h3>{this.props.fallbackTitle || "Section unavailable"}</h3>
          <p>{this.props.fallbackMessage || this.state.message}</p>
          <button
            type="button"
            className="cnl-pill"
            onClick={() => this.setState({ hasError: false, message: "" })}
          >
            <span className="cnl-roll" data-t="Retry">
              <span>Retry</span>
            </span>
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
