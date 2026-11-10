import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Request_Access from './Request_Access';
import { optionalDatabaseRequest } from '../api/client.js';

jest.mock('../api/client.js', () => ({
  databasePaths: { auth: { accessRequestOptions: 'access-requests/options' } },
  optionalDatabaseRequest: jest.fn(),
}));

const options = {
  roles: [
    { value: 'Barangay Official', label: 'Barangay Official' },
    { value: 'LGU Staff', label: 'LGU Staff' },
  ],
  barangays: [{ id: 'barangay_borol_1st', name: 'Borol 1st', label: 'Barangay Borol 1st' }],
};

beforeEach(() => optionalDatabaseRequest.mockResolvedValue(options));

function fillRequest() {
  fireEvent.change(screen.getByLabelText('FULL NAME'), { target: { value: '  Juan Dela Cruz ' } });
  fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), { target: { value: ' JUAN@example.test ' } });
  fireEvent.change(screen.getByLabelText('PHONE NUMBER'), { target: { value: '09170000000' } });
  fireEvent.change(screen.getByLabelText('ROLE REQUESTED'), { target: { value: 'Barangay Official' } });
  fireEvent.change(screen.getByLabelText('BARANGAY'), { target: { value: 'barangay_borol_1st' } });
  fireEvent.change(screen.getByLabelText('POSITION / DESIGNATION'), { target: { value: 'Barangay DRRM Committee Member' } });
  fireEvent.change(screen.getByLabelText('REASON FOR ACCESS'), { target: { value: 'Coordinate barangay preparedness.' } });
}

test('loads official role and barangay options and submits normalized request data', async () => {
  const onSubmit = jest.fn().mockResolvedValue({ id: 'request-doc', displayId: 'ACR0008' });
  render(<Request_Access onClose={jest.fn()} onSubmit={onSubmit} />);
  await screen.findByRole('option', { name: 'Barangay Official' });
  expect(optionalDatabaseRequest).toHaveBeenCalledWith('access-requests/options', expect.objectContaining({ signal: expect.any(AbortSignal) }));

  fillRequest();
  fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));

  await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({
    fullName: 'Juan Dela Cruz',
    email: 'juan@example.test',
    phone: '09170000000',
    position: 'Barangay DRRM Committee Member',
    barangayId: 'barangay_borol_1st',
    barangay: 'Borol 1st',
    role: 'Barangay Official',
    reason: 'Coordinate barangay preparedness.',
  }));
  expect(await screen.findByRole('status')).toHaveTextContent('Request submitted');
  expect(screen.getByText('ACR0008')).toBeInTheDocument();
});

test('duplicate clicks submit once and request failures remain visible for correction', async () => {
  let resolveRequest;
  const onSubmit = jest.fn(() => new Promise(resolve => { resolveRequest = resolve; }));
  const view = render(<Request_Access onClose={jest.fn()} onSubmit={onSubmit} />);
  await screen.findByRole('option', { name: 'Barangay Official' });
  fillRequest();
  const form = screen.getByLabelText('REASON FOR ACCESS').closest('form');
  fireEvent.submit(form);
  fireEvent.submit(form);
  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  resolveRequest({ displayId: 'ACR0009' });
  expect(await screen.findByText('Request submitted')).toBeInTheDocument();

  view.unmount();
  const retrySubmit = jest.fn().mockRejectedValueOnce(new Error('A pending request already exists.'));
  render(<Request_Access onClose={jest.fn()} onSubmit={retrySubmit} />);
  await screen.findByRole('option', { name: 'Barangay Official' });
  fillRequest();
  fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('A pending request already exists.');
});

test('option loading failure gives the applicant a retry and prevents invalid submission', async () => {
  optionalDatabaseRequest.mockRejectedValueOnce(new Error('Barangay list unavailable.'));
  render(<Request_Access onClose={jest.fn()} onSubmit={jest.fn()} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Barangay list unavailable.');
  expect(screen.getByRole('button', { name: 'Submit Request' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await screen.findByRole('option', { name: 'Barangay Official' });
  expect(screen.getByRole('button', { name: 'Submit Request' })).toBeEnabled();
});
