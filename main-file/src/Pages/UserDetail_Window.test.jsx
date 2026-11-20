import React from 'react';
import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import UserDetails from './UserDetail_Window';
const person={id:'staff',name:'Staff member',email:'staff@example.test',role:'LGU Admin',backendRole:'LGU_ADMIN',status:'Active',phone:'09171234567'};
test('changing account access waits for confirmation, and cancel prevents saving',async()=>{
 const save=jest.fn();render(<UserDetails mode="edit" person={person} onSave={save} onClose={jest.fn()} canManage/>);
 fireEvent.change(screen.getByLabelText('Account status'),{target:{value:'Inactive'}});
 fireEvent.click(screen.getByRole('button',{name:'Save Changes'}));expect(save).not.toHaveBeenCalled();
 fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Cancel'}));expect(save).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Save Changes'}));fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Save changes',exact:true}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith(expect.objectContaining({status:'Inactive',phone:'09171234567'})));
});
test('phone edits accept only eleven numeric characters and a short number cannot save',()=>{
 const save=jest.fn();render(<UserDetails mode="edit" person={person} onSave={save} onClose={jest.fn()} canManage/>);
 const phone=screen.getByLabelText('Phone number');fireEvent.change(phone,{target:{value:'09ab17-123-4567xxx999'}});expect(phone).toHaveValue('09171234567');
 fireEvent.change(phone,{target:{value:'0917'}});fireEvent.click(screen.getByRole('button',{name:'Save Changes'}));expect(save).not.toHaveBeenCalled();
});

test('municipality and system accounts omit barangay in details and editing', () => {
  const {rerender}=render(<UserDetails mode="edit" person={{...person,barangayId:'barangay_longos'}} onSave={jest.fn()} onClose={jest.fn()} canManage/>);
  expect(screen.queryByLabelText('Barangay')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Role'),{target:{value:'BARANGAY_OFFICIAL'}});
  expect(screen.getByLabelText('Barangay')).toBeRequired();
  fireEvent.change(screen.getByLabelText('Role'),{target:{value:'LGU_ADMIN'}});
  expect(screen.queryByLabelText('Barangay')).not.toBeInTheDocument();
  rerender(<UserDetails mode="view" person={{...person,backendRole:'SUPER_ADMIN'}} onClose={jest.fn()}/>);
  expect(screen.queryByText('Barangay')).not.toBeInTheDocument();
});
