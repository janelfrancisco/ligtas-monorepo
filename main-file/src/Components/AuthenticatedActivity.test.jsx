import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import AuthenticatedActivity from './AuthenticatedActivity.jsx';
import { apiRequest, getAccessToken } from '../api/client.js';

jest.mock('../api/client.js', () => ({
  apiRequest: jest.fn(),
  getAccessToken: jest.fn(),
}));

beforeEach(() => {
  apiRequest.mockReset().mockResolvedValue(null);
  getAccessToken.mockReset().mockReturnValue('valid-token');
});

test('only genuine foreground interaction triggers throttled activity tracking', async () => {
  render(<AuthenticatedActivity />);
  fireEvent.pointerDown(window);
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('users/activity', { method: 'POST', timeoutMs: 8000 }));
  fireEvent.keyDown(window, { key: 'x' });
  fireEvent.pointerDown(window);
  expect(apiRequest).toHaveBeenCalledTimes(1);
});

test('anonymous browser interactions do not submit account activity', () => {
  getAccessToken.mockReturnValue(null);
  render(<AuthenticatedActivity />);
  fireEvent.pointerDown(window);
  fireEvent.keyDown(window, { key: 'x' });
  expect(apiRequest).not.toHaveBeenCalled();
});
