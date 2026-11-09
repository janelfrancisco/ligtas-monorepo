import React from 'react'
import './SettingsErrorBoundary.css'

export default class SettingsErrorBoundary extends React.Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Settings render failed.', error, info.componentStack)
  }

  retry = () => this.setState({ error: null })

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="settings-render-error" role="alert">
        <section>
          <h1>Settings could not be displayed</h1>
          <p>Unable to display Settings. Try again.</p>
          <button type="button" onClick={this.retry}>Try again</button>
        </section>
      </main>
    )
  }
}
