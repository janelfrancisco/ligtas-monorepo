import AddUser from './Add_User';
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


test('role changes clear the barangay immediately and restore required validation for officials', async () => {
  render(<Request_Access onClose={jest.fn()} onSubmit={jest.fn()} />);
  await screen.findByRole('option', {name:'Barangay Official'});
  const role=screen.getByLabelText('ROLE REQUESTED'), barangay=screen.getByLabelText('BARANGAY');
  expect(barangay).toBeDisabled();
  fireEvent.change(role,{target:{value:'Barangay Official'}});
  expect(barangay).toBeEnabled();expect(barangay).toBeRequired();
  expect(barangay.selectedOptions[0]).toHaveTextContent('Select Barangay');
  fireEvent.change(barangay,{target:{value:'barangay_borol_1st'}});
  fireEvent.change(role,{target:{value:'LGU Staff'}});
  expect(barangay).toHaveValue('');expect(barangay).toBeDisabled();expect(barangay).not.toBeRequired();
  expect(barangay.selectedOptions[0]).toHaveTextContent('Not applicable \u2014 Municipal Level');
  fireEvent.change(role,{target:{value:'Barangay Official'}});
  expect(barangay).toBeEnabled();expect(barangay).toBeRequired();expect(barangay).toHaveValue('');
  expect(barangay.selectedOptions[0]).toHaveTextContent('Select Barangay');
});

test('LGU Staff can submit without a barangay, including after switching from an official role', async () => {
  const onSubmit=jest.fn().mockResolvedValue({displayId:'ACR0010'});
  render(<Request_Access onClose={jest.fn()} onSubmit={onSubmit} />);
  await screen.findByRole('option',{name:'Barangay Official'});
  fillRequest();fireEvent.change(screen.getByLabelText('ROLE REQUESTED'),{target:{value:'LGU Staff'}});
  expect(screen.getByLabelText('POSITION / DESIGNATION')).toHaveValue('');
  fireEvent.change(screen.getByLabelText('POSITION / DESIGNATION'),{target:{value:'MDRRMO Personnel'}});
  expect(screen.getByLabelText('REASON FOR ACCESS').closest('form').checkValidity()).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:'Submit Request'}));
  await waitFor(()=>expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({role:'LGU Staff',barangayId:null,barangay:'',position:'MDRRMO Personnel'})));
  expect(await screen.findByText('Request submitted')).toBeInTheDocument();
});

test('officials cannot bypass barangay validation with a programmatic form submission',async()=>{
 const onSubmit=jest.fn();render(<Request_Access onClose={jest.fn()} onSubmit={onSubmit}/>);
 await screen.findByRole('option',{name:'Barangay Official'});fillRequest();
 fireEvent.change(screen.getByLabelText('ROLE REQUESTED'),{target:{value:'LGU Staff'}});
 fireEvent.change(screen.getByLabelText('ROLE REQUESTED'),{target:{value:'Barangay Official'}});
 fireEvent.change(screen.getByLabelText('POSITION / DESIGNATION'),{target:{value:'Barangay DRRM Committee Member'}});
 fireEvent.submit(screen.getByLabelText('REASON FOR ACCESS').closest('form'));
 expect(screen.getByRole('alert')).toHaveTextContent('Select a valid barangay in Balagtas.');expect(onSubmit).not.toHaveBeenCalled();
});


test.each([['LGU_ADMIN','LGU Staff'],['BARANGAY_OFFICIAL','Barangay Official']])('Request Access matches registration position choices for %s',async(registrationRole,requestRole)=>{
 const registration=render(<AddUser onClose={jest.fn()} onSubmit={jest.fn()} allowedRoles={[registrationRole]}/>);
 const expected=[...screen.getByLabelText('POSITION').options].filter(option=>option.value).map(option=>option.value);
 registration.unmount();
 render(<Request_Access onClose={jest.fn()} onSubmit={jest.fn()}/>);await screen.findByRole('option',{name:'Barangay Official'});
 const position=screen.getByLabelText('POSITION / DESIGNATION');expect(position).toBeDisabled();
 fireEvent.change(screen.getByLabelText('ROLE REQUESTED'),{target:{value:requestRole}});
 expect(position).toBeEnabled();expect(position).toBeRequired();expect([...position.options].filter(option=>option.value).map(option=>option.value)).toEqual(expected);
 fireEvent.change(position,{target:{value:expected[0]}});expect(position).toHaveValue(expected[0]);
 fireEvent.change(screen.getByLabelText('ROLE REQUESTED'),{target:{value:requestRole==='LGU Staff'?'Barangay Official':'LGU Staff'}});
 expect(position).toHaveValue('');expect([...position.options].some(option=>option.value===expected[0])).toBe(false);
});
