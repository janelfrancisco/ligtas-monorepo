import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import RegisterCenter from './Register_Centers';
import { centerRegistrationPayload, validateCenter } from '../Functions/Register_Centers';
import { monitoringRecords } from '../data/monitoring';
jest.mock('../Components/CenterLocationPicker',()=>({__esModule:true,default:({onChange})=><button type="button" onClick={()=>onChange({latitude:14.8187,longitude:120.9054})}>Place test pin</button>}));
const valid={centerName:'Test shelter',barangayId:'barangay_borol_1st',location:'School building, Borol 1st',capacity:'200',occupancy:'20',contactPerson:'Center manager',contactNumber:'09171234567',facilities:['Restrooms'],latitude:'14.8187',longitude:'120.9054'};
test('registration sends canonical data consumed by the directory, map and mobile collection',()=>{
 const body=centerRegistrationPayload(valid);expect(body).toEqual({name:'Test shelter',barangayId:'barangay_borol_1st',address:valid.location,capacity:200,occupied:20,contactPerson:'Center manager',contactNumber:valid.contactNumber,facilities:['Restrooms'],latitude:14.8187,longitude:120.9054});
 const records=monitoringRecords({evacuationCenters:[{id:'saved',...body,status:'OPEN'}]});expect(records[0].id).toBe('center:saved');expect(records[0].position).toEqual([14.8187,120.9054]);
});
test('registration preserves a configured capacity of 20,000 without a hidden maximum',()=>{
 const body=centerRegistrationPayload({...valid,capacity:'20000',occupancy:'0'});
 expect(body.capacity).toBe(20000);
 expect(body.occupied).toBe(0);
});
test.each([{barangayId:''},{latitude:'',longitude:''},{latitude:'14.6',longitude:'120.98'},{capacity:'1.5'},{occupancy:'201'},{occupancy:'-1'}])('invalid input is rejected before saving: %p',patch=>{expect(Object.keys(validateCenter({...valid,...patch})).length).toBeGreaterThan(0);});
test('the form keeps pin, coordinates and selected barangay in its submission',async()=>{
 const submit=jest.fn().mockResolvedValue(undefined),close=jest.fn();render(<RegisterCenter onSubmit={submit} onClose={close}/>);
 const labels={centerName:'CENTER NAME',location:'LOCATION',capacity:'CAPACITY',contactPerson:'CONTACT PERSON',contactNumber:'CONTACT NUMBER'};
 Object.entries(labels).forEach(([field,label])=>fireEvent.change(screen.getByLabelText(label),{target:{value:valid[field]}}));
 fireEvent.change(screen.getByLabelText('BARANGAY'),{target:{value:valid.barangayId}});fireEvent.click(screen.getByRole('button',{name:'Place test pin'}));
 expect(screen.getByLabelText('LATITUDE')).toHaveValue(14.8187);expect(screen.getByLabelText('LONGITUDE')).toHaveValue(120.9054);
 fireEvent.click(screen.getByRole('button',{name:'Register Center'}));await waitFor(()=>expect(submit).toHaveBeenCalledWith(expect.objectContaining({barangayId:valid.barangayId,latitude:'14.8187',longitude:'120.9054'})));expect(close).toHaveBeenCalled();
});
