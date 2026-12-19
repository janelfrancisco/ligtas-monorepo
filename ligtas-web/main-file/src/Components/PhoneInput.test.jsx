import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import PhoneInput from './PhoneInput';
function Form() { const [phone, setPhone] = useState(''); return <form><PhoneInput aria-label="Phone" name="phone" required value={phone} onChange={event=>setPhone(event.target.value)} /><output>{phone}</output></form>; }
test('typing or pasting phone values stores only eleven digits and retains a leading zero',()=>{
 render(<Form/>); const input=screen.getByLabelText('Phone');
 fireEvent.change(input,{target:{value:'09ab17 123-4567 890'}});expect(input).toHaveValue('09171234567');expect(input.form.checkValidity()).toBe(true);
 fireEvent.change(input,{target:{value:'0917'}});expect(input.form.checkValidity()).toBe(false);
 fireEvent.change(input,{target:{value:'letters'}});expect(input).toHaveValue('');expect(input.form.checkValidity()).toBe(false);
 expect(input).toHaveAttribute('inputmode','numeric');expect(input).toHaveAttribute('maxlength','11');
});
test('optional phone accepts blank but rejects a short number',()=>{
 render(<PhoneInput aria-label="Optional phone"/>);const input=screen.getByLabelText('Optional phone');expect(input.checkValidity()).toBe(true);
 fireEvent.change(input,{target:{value:'123'}});expect(input.checkValidity()).toBe(false);
});
