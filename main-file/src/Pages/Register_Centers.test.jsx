import { apiRequest } from '../api/client';
jest.mock('../api/client',()=>({apiRequest:jest.fn().mockResolvedValue({id:'barangay_borol_1st'})}));
import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import RegisterCenter from './Register_Centers';
import { centerRegistrationPayload, validateCenter } from '../Functions/Register_Centers';
import { monitoringRecords } from '../data/monitoring';
jest.mock('../Components/CenterLocationPicker',()=>({__esModule:true,default:({onChange})=><button type="button" onClick={()=>onChange({latitude:14.8187,longitude:120.9054})}>Place test pin</button>}));
beforeEach(()=>apiRequest.mockResolvedValue({id:'barangay_borol_1st'}));
const valid={centerName:'Test shelter',barangayId:'barangay_borol_1st',location:'School building, Borol 1st',capacity:'200',availability:'Available',contactPerson:'Center manager',contactNumber:'09171234567',facilities:['Restrooms'],latitude:'14.8187',longitude:'120.9054'};
test('registration sends canonical data consumed by the directory, map and mobile collection',()=>{
 const body=centerRegistrationPayload(valid);expect(body).toEqual({name:'Test shelter',barangayId:'barangay_borol_1st',address:valid.location,capacity:200,availability:'Available',contactPerson:'Center manager',contactNumber:valid.contactNumber,facilities:['Restrooms'],latitude:14.8187,longitude:120.9054});
 const records=monitoringRecords({evacuationCenters:[{id:'saved',...body,status:'OPEN'}]});expect(records[0].id).toBe('center:saved');expect(records[0].position).toEqual([14.8187,120.9054]);
});
test('registration preserves a configured capacity of 20,000 without a hidden maximum',()=>{
 const body=centerRegistrationPayload({...valid,capacity:'20000',occupancy:'0'});
 expect(body.capacity).toBe(20000);
 expect(body).not.toHaveProperty('occupied');
});
test.each([{barangayId:''},{latitude:'',longitude:''},{latitude:'14.6',longitude:'120.98'},{capacity:'1.5'},{availability:'Full'}])('invalid input is rejected before saving: %p',patch=>{expect(Object.keys(validateCenter({...valid,...patch})).length).toBeGreaterThan(0);});
test('the form keeps pin, coordinates and selected barangay in its submission',async()=>{
 const submit=jest.fn().mockResolvedValue(undefined),close=jest.fn();render(<RegisterCenter onSubmit={submit} onClose={close}/>);
 const labels={centerName:'CENTER NAME',location:'LOCATION',capacity:'MAXIMUM CAPACITY',contactPerson:'CONTACT PERSON (OPTIONAL)',contactNumber:'CONTACT NUMBER (OPTIONAL)'};
 Object.entries(labels).forEach(([field,label])=>fireEvent.change(screen.getByLabelText(label),{target:{value:valid[field]}}));
 fireEvent.click(screen.getByRole('button',{name:'Place test pin'}));
 await waitFor(()=>expect(screen.getByLabelText('BARANGAY')).toHaveValue(valid.barangayId));
 fireEvent.click(screen.getByRole('button',{name:'Register Center'}));await waitFor(()=>expect(submit).toHaveBeenCalledWith(expect.objectContaining({barangayId:valid.barangayId,latitude:'14.8187',longitude:'120.9054'})));expect(close).toHaveBeenCalled();
});

test('contacts are optional, occupancy is not editable and availability defaults to Available',()=>{expect(validateCenter({...valid,contactPerson:'',contactNumber:''})).toEqual({});render(<RegisterCenter onClose={jest.fn()}/>);expect(screen.queryByLabelText('CURRENT OCCUPANCY')).not.toBeInTheDocument();expect(screen.getByLabelText('AVAILABILITY STATUS')).toHaveValue('Available');expect(screen.getByRole('button',{name:'Cancel'})).toBeInTheDocument();});
