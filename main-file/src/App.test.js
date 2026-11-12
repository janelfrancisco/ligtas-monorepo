import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import Login from './Pages/Login';
import { optionalDatabaseRequest, setAccessToken } from './api/client';
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn(),useSearchParams:()=>[new URLSearchParams()]}));
jest.mock('./Pages/Request_Access',()=>()=>null);
jest.mock('./api/client',()=>({databasePaths:{auth:{login:'auth/login',passwordReset:'auth/password-reset'}},optionalDatabaseRequest:jest.fn(),setAccessToken:jest.fn()}));

beforeEach(() => optionalDatabaseRequest.mockReset());
test('login clears the old session and shows a failed request without leaving the form',async()=>{
 optionalDatabaseRequest.mockRejectedValue(new Error('Invalid credentials'));
 render(<Login />);expect(setAccessToken).toHaveBeenCalledWith(null);
  fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'),{target:{value:'test@example.com'}});
 fireEvent.change(screen.getByLabelText('PASSWORD'),{target:{value:'test-password'}});
 fireEvent.submit(screen.getByRole('button',{name:'Login'}).closest('form'));
 expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
 expect(screen.getByRole('button',{name:'Login'})).not.toBeDisabled();
});

test('forgot password replaces the login form, sends the email and returns to login', async () => {
 optionalDatabaseRequest.mockResolvedValue({});
 render(<Login />);
 fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), {target:{value:'official@example.com'}});
 fireEvent.click(screen.getByRole('button', {name:'Forgot Password?'}));
 expect(screen.getByRole('heading', {name:'Reset your password'})).toBeInTheDocument();
 expect(screen.queryByLabelText('PASSWORD')).not.toBeInTheDocument();
 expect(screen.queryByRole('button', {name:'Login'})).not.toBeInTheDocument();
 const resetEmail = screen.getByLabelText('EMAIL ADDRESS');
 expect(resetEmail).toHaveValue('official@example.com');
 expect(resetEmail).toHaveFocus();
 fireEvent.click(screen.getByRole('button', {name:'Send reset link'}));
 expect(await screen.findByRole('status')).toHaveTextContent('a reset link will be sent');
 expect(optionalDatabaseRequest).toHaveBeenCalledWith('auth/password-reset', {method:'POST',body:{email:'official@example.com'}});
 fireEvent.click(screen.getByRole('button', {name:'Back to login'}));
 expect(screen.getByLabelText('EMAIL ADDRESS')).toHaveValue('official@example.com');
 expect(screen.getByLabelText('EMAIL ADDRESS')).toHaveFocus();
 expect(screen.getByLabelText('PASSWORD')).toBeInTheDocument();
});

test('reset errors stay in the reset form and allow another attempt', async () => {
 optionalDatabaseRequest.mockRejectedValue(new Error('Service unavailable'));
 render(<Login />);
 fireEvent.click(screen.getByRole('button', {name:'Forgot Password?'}));
 fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), {target:{value:'official@example.com'}});
 fireEvent.click(screen.getByRole('button', {name:'Send reset link'}));
 expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable');
 expect(screen.getByRole('button', {name:'Send reset link'})).toBeEnabled();
 expect(screen.getByLabelText('EMAIL ADDRESS')).toHaveValue('official@example.com');
});

test('login help opens with guidance, manages keyboard focus and preserves the form', () => {
 render(<Login />);
 expect(screen.getByRole('heading', {name:'LigTAS LGU Dashboard'})).toBeInTheDocument();
 expect(screen.queryByAltText('Globe Icon')).not.toBeInTheDocument();
 const email = screen.getByLabelText('EMAIL ADDRESS');
 fireEvent.change(email, {target:{value:'official@example.com'}});
 fireEvent.change(screen.getByLabelText('PASSWORD'), {target:{value:'saved-password'}});
 const help = screen.getByRole('button', {name:'Login help'});
 fireEvent.click(help);
 const dialog = screen.getByRole('dialog', {name:'Login help'});
 expect(dialog).toHaveAttribute('aria-modal', 'true');
 for (const name of ['Signing in', 'Password recovery', 'Account assistance']) {
  expect(within(dialog).getByRole('heading', {name})).toBeInTheDocument();
 }
 expect(dialog).toHaveTextContent('Contact your LGU system administrator');
 const close = within(dialog).getByRole('button', {name:'Close'});
 expect(close).toHaveFocus();
 expect(document.body.style.overflow).toBe('hidden');
 fireEvent.keyDown(close, {key:'Tab'});
 expect(close).toHaveFocus();
 fireEvent.keyDown(close, {key:'Tab',shiftKey:true});
 expect(close).toHaveFocus();
 fireEvent.keyDown(close, {key:'Escape'});
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 expect(help).toHaveFocus();
 expect(document.body.style.overflow).not.toBe('hidden');
 expect(email).toHaveValue('official@example.com');
 expect(screen.getByLabelText('PASSWORD')).toHaveValue('saved-password');
 fireEvent.click(help);
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', {name:'Close'}));
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 expect(optionalDatabaseRequest).not.toHaveBeenCalled();
});

test('login help is available during password recovery', () => {
 render(<Login />);
 fireEvent.click(screen.getByRole('button', {name:'Forgot Password?'}));
 fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), {target:{value:'official@example.com'}});
 fireEvent.click(screen.getByRole('button', {name:'Login help'}));
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', {name:'Close'}));
 expect(screen.getByRole('heading', {name:'Reset your password'})).toBeInTheDocument();
 expect(screen.getByLabelText('EMAIL ADDRESS')).toHaveValue('official@example.com');
});
