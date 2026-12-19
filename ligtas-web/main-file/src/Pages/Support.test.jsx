import React from 'react';
import { render, screen } from '@testing-library/react';
import Support from './Support';
import { useDatabaseResource } from '../data/useDatabaseResource';
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn(),useSearchParams:()=>[new URLSearchParams()],NavLink:({children})=><span>{children}</span>}));
jest.mock('./Profile_Overlay',()=>()=>null);
jest.mock('./Notification',()=>()=>null);
jest.mock('../api/useEmergencyMode',()=>({useEmergencyMode:()=>({isEmergencyActive:false,toggleEmergency:jest.fn()})}));
jest.mock('../data/useDatabaseResource',()=>({useDatabaseResource:jest.fn()}));
const resource=data=>({data,loading:false,error:null,refresh:jest.fn()});

test('support renders the real hotline API shape rather than requiring missing UI arrays',()=>{
  useDatabaseResource.mockReturnValue(resource({hotlines:[{id:'1',name:'Saved agency',number:'(044) 123-4567'}]}));
  render(<Support/>);
  expect(screen.getByRole('heading',{name:'Support Center'})).toBeInTheDocument();
  expect(screen.getByRole('link',{name:'(044) 123-4567'})).toHaveAttribute('href','tel:0441234567');
  expect(screen.getByText(/LGU Admin records resolution after coordinating with the official/)).toBeInTheDocument();
  expect(screen.queryByText('support@ligtas.gov.ph')).not.toBeInTheDocument();
});

test.each([null,undefined,{}, {hotlines:null}, {hotlines:[null,{}, {name:'Incomplete'}]}])('missing or malformed support data never crashes the page: %p',data=>{
  useDatabaseResource.mockReturnValue(resource(data));
  render(<Support/>);
  expect(screen.getByRole('heading',{name:'Support Center'})).toBeInTheDocument();
  expect(screen.getByRole('link',{name:/View current monitoring data/})).toHaveAttribute('href','/Dashboard');
});

test('failed contact loads show a retry without displaying invented hotline details',()=>{
  useDatabaseResource.mockReturnValue({...resource(null),error:new Error('Offline')});
  render(<Support/>);
  expect(screen.getByRole('alert')).toHaveTextContent('Unable to load emergency contacts');
  expect(screen.getByRole('button',{name:'Retry'})).toBeInTheDocument();
});
