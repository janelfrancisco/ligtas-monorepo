import React from 'react'
import { render, screen } from '@testing-library/react'
import AdminProfileWindow from './Profile_Window.jsx'
import { formatJoinedDate } from '../Functions/Profile_Window.js'

const renderProfile = createdAt => render(
  <AdminProfileWindow onClose={jest.fn()} profile={{ name: 'Admin User', createdAt }} />,
)

const joinedValue = () => screen.getByTestId('joined-date')

describe('Admin profile Joined date', () => {
  test.each([undefined, null, '', 'not-a-date', {}, { seconds: 'invalid' }])(
    'returns Not recorded for missing or invalid values (%s)', value => {
      expect(formatJoinedDate(value)).toBe('Not recorded')
    },
  )

  test('renders Not recorded instead of Invalid Date for an invalid account timestamp', () => {
    renderProfile('not-a-date')
    expect(joinedValue()).toHaveTextContent('Not recorded')
    expect(joinedValue()).not.toHaveTextContent('Invalid Date')
  })

  test('formats ISO strings and Firebase Timestamp values', () => {
    const isoDate = '2026-11-08T00:00:00.000Z'
    const { unmount } = renderProfile(isoDate)
    expect(joinedValue()).toHaveTextContent(new Date(isoDate).toLocaleDateString())
    unmount()

    const firebaseDate = new Date('2026-11-09T00:00:00.000Z')
    renderProfile({ toDate: () => firebaseDate })
    expect(joinedValue()).toHaveTextContent(firebaseDate.toLocaleDateString())
  })
})
