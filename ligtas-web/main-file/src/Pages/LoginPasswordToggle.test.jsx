import React from 'react';import {render,screen,fireEvent,waitFor} from '@testing-library/react';import Login from './Login';
import { optionalDatabaseRequest } from '../api/client';
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn()}));jest.mock('../api/client',()=>({databasePaths:{auth:{}},optionalDatabaseRequest:jest.fn(),setAccessToken:jest.fn(),setSessionUser:jest.fn()}));
test('login uses one keyboard-accessible password visibility control',()=>{render(<Login/>);const input=screen.getByLabelText('PASSWORD');expect(input).toHaveAttribute('type','password');expect(screen.getAllByRole('button',{name:'Show password'})).toHaveLength(1);fireEvent.click(screen.getByRole('button',{name:'Show password'}));expect(input).toHaveAttribute('type','text');fireEvent.click(screen.getByRole('button',{name:'Hide password'}));expect(input).toHaveAttribute('type','password');});

test('login validates fields inline and marks rejected credentials', async () => {
  optionalDatabaseRequest.mockReset();
  render(<Login/>);
  fireEvent.click(screen.getByRole('button', { name: 'Login', exact: true }));
  const email = screen.getByLabelText('EMAIL ADDRESS');
  const password = screen.getByLabelText('PASSWORD');
  expect(email).toHaveAttribute('aria-invalid', 'true');
  expect(password).toHaveAttribute('aria-invalid', 'true');
  expect(optionalDatabaseRequest).not.toHaveBeenCalled();
  fireEvent.change(email, { target: { value: 'staff@example.test' } });
  fireEvent.change(password, { target: { value: 'incorrect' } });
  optionalDatabaseRequest.mockRejectedValueOnce(Object.assign(new Error('Invalid email or password.'), { status: 401 }));
  fireEvent.click(screen.getByRole('button', { name: 'Login', exact: true }));
  await waitFor(() => expect(password).toHaveAttribute('aria-invalid', 'true'));
  expect(email).toHaveAttribute('aria-describedby', 'identifier-error');
  expect(password).toHaveAttribute('aria-describedby', 'password-error');
});

test('unknown reset email shows an error beside the email field', async () => {
  optionalDatabaseRequest.mockReset();
  optionalDatabaseRequest.mockRejectedValueOnce(new Error('No registered account uses this email address.'));
  render(<Login/>);
  fireEvent.click(screen.getByRole('button', { name: 'Forgot Password?' }));
  const email = screen.getByLabelText('EMAIL ADDRESS');
  fireEvent.change(email, { target: { value: 'unknown@example.test' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
  await screen.findByText('No registered account uses this email address.');
  expect(email).toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
