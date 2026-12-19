import React from 'react'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { PreferencesProvider, usePreferences } from './PreferencesContext.jsx'

function PreferenceProbe() {
  const { updatePreferences, preferences } = usePreferences()
  return <>
    <button type="button" onClick={() => updatePreferences({ language: 'Filipino' })}>Use Filipino</button>
    <button type="button" onClick={() => updatePreferences({ theme: !preferences.theme })}>Toggle theme</button>
    <p data-testid="translated-label">Active</p>
    <p data-testid="account-name" data-no-translate>Active</p>
  </>
}

test('language changes translate interface labels and preserve marked account data', async () => {
  const root = document.createElement('div')
  root.id = 'root'
  document.body.appendChild(root)
  const view = render(
    <PreferencesProvider><PreferenceProbe /></PreferencesProvider>,
    { container: root },
  )

  fireEvent.click(view.getByRole('button', { name: 'Use Filipino' }))
  await waitFor(() => expect(view.getByTestId('translated-label')).toHaveTextContent('Aktibo'))
  expect(view.getByTestId('account-name')).toHaveTextContent('Active')

  view.unmount()
  root.remove()
})

test('theme changes apply immediately, persist, and restore after provider remount', async () => {
  localStorage.removeItem('ligtas.preferences.current')
  document.documentElement.dataset.theme = 'light'
  const root = document.createElement('div')
  root.id = 'root'
  document.body.appendChild(root)
  let view = render(
    <PreferencesProvider><PreferenceProbe /></PreferencesProvider>,
    { container: root },
  )

  fireEvent.click(view.getByRole('button', { name: 'Toggle theme' }))
  await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'))
  expect(JSON.parse(localStorage.getItem('ligtas.preferences.current')).theme).toBe(true)

  view.unmount()
  root.remove()
  const restoredRoot = document.createElement('div')
  restoredRoot.id = 'root'
  document.body.appendChild(restoredRoot)
  view = render(
    <PreferencesProvider><PreferenceProbe /></PreferencesProvider>,
    { container: restoredRoot },
  )
  await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'))

  fireEvent.click(view.getByRole('button', { name: 'Toggle theme' }))
  await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'))
  expect(JSON.parse(localStorage.getItem('ligtas.preferences.current')).theme).toBe(false)

  view.unmount()
  restoredRoot.remove()
})
