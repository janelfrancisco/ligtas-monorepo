import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AddUser, { barangayOptions } from './Add_User';
const fill = () => {
 fireEvent.change(screen.getByLabelText('FULL NAME'),{target:{value:'Test Official'}});
 fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'),{target:{value:'official@example.com'}});
 fireEvent.change(screen.getByLabelText('ROLE'),{target:{value:'DRRM Officer'}});
 fireEvent.change(screen.getByLabelText('STATUS'),{target:{value:'Active'}});
};
test('barangay is a required dropdown with all nine canonical assignments',async()=>{
 const submit=jest.fn().mockResolvedValue(undefined),close=jest.fn();render(<AddUser onSubmit={submit} onClose={close}/>);fill();
 const select=screen.getByRole('combobox',{name:'BARANGAY'});expect(select).toBeRequired();expect(select).toHaveValue('');expect(select.checkValidity()).toBe(false);
 expect(select.options).toHaveLength(10);
 for(const item of barangayOptions){fireEvent.change(select,{target:{value:item.value}});expect(select).toHaveValue(item.value);expect(select.selectedOptions[0].text).toBe(item.label);}
 fireEvent.change(select,{target:{value:'barangay_borol_1st'}});fireEvent.click(screen.getByRole('button',{name:'Add User'}));
 await waitFor(()=>expect(submit).toHaveBeenCalledWith(expect.objectContaining({location:'barangay_borol_1st',name:'Test Official'})));expect(close).toHaveBeenCalled();
});
test('failed creation retains selection and shows the API error',async()=>{
 const close=jest.fn();render(<AddUser onSubmit={jest.fn().mockRejectedValue(new Error('Email already exists'))} onClose={close}/>);fill();
 fireEvent.change(screen.getByLabelText('BARANGAY'),{target:{value:'barangay_san_juan'}});fireEvent.click(screen.getByRole('button',{name:'Add User'}));
 expect(await screen.findByText('Email already exists')).toBeInTheDocument();expect(close).not.toHaveBeenCalled();expect(screen.getByLabelText('BARANGAY')).toHaveValue('barangay_san_juan');
});

