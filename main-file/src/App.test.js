import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Login from './Pages/Login';
import { optionalDatabaseRequest, setAccessToken } from './api/client';
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn(),useSearchParams:()=>[new URLSearchParams()]}));
jest.mock('./Pages/Request_Access',()=>()=>null);
jest.mock('./api/client',()=>({databasePaths:{auth:{login:'auth/login'}},optionalDatabaseRequest:jest.fn(),setAccessToken:jest.fn()}));
test('login clears the old session and shows a failed request without leaving the form',async()=>{
 optionalDatabaseRequest.mockRejectedValue(new Error('Invalid credentials'));
 render(<Login />);expect(setAccessToken).toHaveBeenCalledWith(null);
 fireEvent.change(screen.getByLabelText('OFFICIAL IDENTIFIER'),{target:{value:'test@example.com'}});
 fireEvent.change(screen.getByLabelText('SECURE KEY'),{target:{value:'test-password'}});
 fireEvent.submit(screen.getByRole('button',{name:/LOGIN/}).closest('form'));
 expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
 expect(screen.getByRole('button',{name:/LOGIN/})).not.toBeDisabled();
});
