import React from 'react'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { PreferencesProvider, usePreferences } from './PreferencesContext.jsx'

function PreferenceProbe() {
  const { updatePreferences } = usePreferences()
  return <>
    <button type="button" onClick={() => updatePreferences({ language: 'Filipino' })}>Use Filipino</button>
    <p data-testid="translated-label">Active</p>
    <p data-testid="account-name" data-no-translate>Active</p>
  </>
}

test('language changes translate interface labels and preserve marked account data', async () => {
  const root = document.createElement('div')
  root.id = 'root'
  document.body.appendChild(root)
  const rendered = render(<PreferencesProvider><PreferenceProbe /></PreferencesProvider>, { container: root })

  fireEvent.click(rendered.getByRole('button', { name: 'Use Filipino' }))
  await waitFor(() => expect(rendered.getByTestId('translated-label')).toHaveTextContent('Aktibo'))
  expect(rendered.getByTestId('account-name')).toHaveTextContent('Active')

  rendered.unmount()
  root.remove()
})
