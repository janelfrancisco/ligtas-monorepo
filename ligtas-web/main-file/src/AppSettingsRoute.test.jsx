import React from 'react'
import { render, screen } from '@testing-library/react'
import App from './App.js'

jest.mock('react-router-dom', () => {
  const ReactRuntime = jest.requireActual('react')
  const Route = () => null
  const findRoute = (nodes, path) => ReactRuntime.Children.toArray(nodes).reduce((found, node) => {
    if (found || node.type !== Route) return found
    if (node.props.path === path) return node.props.element
    return node.props.children ? findRoute(node.props.children, path) : null
  }, null)
  return {
    BrowserRouter: ({ children }) => children,
    Navigate: () => null,
    Outlet: () => null,
    Route,
    Routes: ({ children }) => findRoute(children, globalThis.location.pathname),
    NavLink: ({ to, children, ...props }) => ReactRuntime.createElement('a', { href: to, ...props }, children),
    useNavigate: () => jest.fn(),
  }
})
jest.mock('./api/client.js', () => ({ getAccessToken: () => 'test-session-token' }))
jest.mock('./Pages/Settings.jsx', () => ({ __esModule: true, default: () => jest.requireActual('react').createElement('h1', null, 'Settings route component') }))
jest.mock('./Pages/Login.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./Pages/Dashboard.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./Pages/Map_Monitoring.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./Pages/Reports_Management.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./Pages/Alerts_Management.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./Pages/Evacuation_Centers.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./Pages/User_Management.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./Pages/Audit_logs.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./Pages/Support.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./Pages/Reports_Analytics.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./Components/RequestNotice.jsx', () => ({ __esModule: true, default: () => null }))
jest.mock('./contexts/PreferencesContext.jsx', () => ({ PreferencesProvider: ({ children }) => children }))
jest.mock('./Components/SettingsErrorBoundary.jsx', () => ({ __esModule: true, default: ({ children }) => children }))

afterEach(() => window.history.replaceState({}, '', '/'))

test('the authenticated app route renders Settings on direct navigation and remount', () => {
  window.history.replaceState({}, '', '/Settings')
  const firstRender = render(<App />)
  expect(screen.getByRole('heading', { name: 'Settings route component' })).toBeInTheDocument()
  firstRender.unmount()

  window.history.replaceState({}, '', '/Settings')
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Settings route component' })).toBeInTheDocument()
})
