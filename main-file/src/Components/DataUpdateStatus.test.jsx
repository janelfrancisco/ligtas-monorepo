import React from 'react';
import {render,screen} from '@testing-library/react';
import DataUpdateStatus,{dataConnectionState} from './DataUpdateStatus';
const now=Date.parse('2026-11-10T17:18:32Z');
const resource={lastSuccessfulAt:now,autoRefreshEnabled:true,loading:false,error:null};
test('shows Manila retrieval time without seconds and puts refresh details in a tooltip',()=>{
 const {container}=render(<DataUpdateStatus resource={resource}/>);
 expect(screen.getByText('Balagtas, Bulacan')).toBeInTheDocument();expect(screen.getByText('1:18 AM')).toBeInTheDocument();
 expect(container.querySelector('time')).toHaveAttribute('datetime',new Date(now).toISOString());
 expect(screen.getByRole('status')).toHaveAttribute('title',expect.stringContaining('Data refreshes every 15 seconds'));
 expect(screen.queryByText('Data refreshes every 15 seconds')).not.toBeInTheDocument();
});
test('green live status requires recent successful retrieval and active visible polling',()=>{
 expect(dataConnectionState(resource,{now})).toBe('Live');expect(dataConnectionState({...resource,lastSuccessfulAt:null},{now})).toBe('Unavailable');
 expect(dataConnectionState(resource,{now:now+45001})).toBe('Connection Delayed');expect(dataConnectionState(resource,{now,visible:false})).toBe('Updates Paused');
 expect(dataConnectionState({...resource,autoRefreshEnabled:false},{now})).toBe('Updated');
});
test('errors and network loss never present a live connection or a new retrieval time',()=>{
 expect(dataConnectionState({...resource,error:new Error('Unavailable')},{now})).toBe('Connection Delayed');
 expect(dataConnectionState({...resource,lastSuccessfulAt:null,error:new Error('Unavailable')},{now})).toBe('Offline');
 expect(dataConnectionState(resource,{now,online:false})).toBe('Offline');
 const {container}=render(<DataUpdateStatus resource={{...resource,error:new Error('Unavailable')}}/>);expect(screen.getByText('Connection Delayed')).toBeInTheDocument();expect(container.querySelector('.is-live')).toBeNull();expect(container.querySelector('time')).toHaveAttribute('datetime',new Date(now).toISOString());
});
