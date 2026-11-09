import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import SettingsErrorBoundary from './SettingsErrorBoundary.jsx'

const mockFailure = { current: true }
function SettingsChild() {
  if (mockFailure.current) throw new Error('settings render failure')
  return <h1>Settings interface</h1>
}

test('a Settings render error is logged and shown with a retry control instead of a blank page', () => {
  mockFailure.current = true
  const log = jest.spyOn(console, 'error').mockImplementation(() => {})
  render(<SettingsErrorBoundary><SettingsChild /></SettingsErrorBoundary>)
  expect(screen.getByRole('alert')).toHaveTextContent('Settings could not be displayed')
  expect(log).toHaveBeenCalledWith(expect.stringContaining('Settings render failed.'), expect.any(Error), expect.any(String))

  mockFailure.current = false
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(screen.getByRole('heading', { name: 'Settings interface' })).toBeInTheDocument()
  log.mockRestore()
})
