import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // Hook for future telemetry (e.g. Sentry); avoid exposing stack traces to end users.
    console.error('Unhandled UI error:', error, info?.componentStack)
  }

  handleReload = () => {
    this.setState({ hasError: false })
    window.location.reload()
  }

  handleHome = () => {
    this.setState({ hasError: false })
    window.location.assign('/')
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 px-6 text-slate-100">
        <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl" role="alert">
          <h1 className="text-xl font-semibold text-white">Something went wrong</h1>
          <p className="mt-3 text-sm text-slate-300">
            The interface encountered an unexpected error. Your session and saved data were not deleted.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400"
            >
              Reload page
            </button>
            <button
              type="button"
              onClick={this.handleHome}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              Return home
            </button>
          </div>
        </section>
      </main>
    )
  }
}
