import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ReportTable from './ReportTable';

test('table paginates, sorts equal-time rows and opens the selected report', () => {
  const reports = Array.from({length:12},(_,i)=>({id:'R'+String(i+1).padStart(2,'0'),displayId:'RP-'+String(i+1).padStart(5,'0'),name:'Reporter',location:'Wawa',status:'pending',level:'high',time:'Today',createdAt:1000}));
  const view = jest.fn();
  render(<ReportTable reports={reports} onView={view} />);
  expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(10);
  fireEvent.click(screen.getByRole('button',{name:'Next'}));
  expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(2);
  fireEvent.click(screen.getAllByRole('button',{name:'View report'})[0]);
  expect(view).toHaveBeenCalledWith(reports[10]);
  fireEvent.click(screen.getByRole('button',{name:/Report ID/}));
  fireEvent.click(screen.getAllByRole('button',{name:'View report'})[0]);
  expect(view).toHaveBeenLastCalledWith(reports[0]);
  fireEvent.click(screen.getByRole('button',{name:/Report ID/}));
  fireEvent.click(screen.getAllByRole('button',{name:'View report'})[0]);
  expect(view).toHaveBeenLastCalledWith(reports[11]);
});

test('clean table locations remain linked to the unchanged report for details',()=>{
 const report=Object.freeze({id:'saved',name:'Recorded reporter',location:'Pinned location, Balagtas, Bulacan (14.815531, 120.910252)',status:'approved',level:'high',time:'Recorded time'});const view=jest.fn();render(<ReportTable reports={[report]} onView={view}/>);expect(screen.getByText('Balagtas, Bulacan')).toBeInTheDocument();expect(screen.queryByText(/14\.815531/)).not.toBeInTheDocument();expect(screen.queryByText(/Pinned location/)).not.toBeInTheDocument();expect(screen.getByText('Verified')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'View report'}));expect(view).toHaveBeenCalledWith(report);expect(report.location).toBe('Pinned location, Balagtas, Bulacan (14.815531, 120.910252)');
});

test('displays a readable report ID while opening the original Firestore record', () => {
  const report = { id: 'firestore-report-id', displayId: 'RPT0007', name: 'Reporter', location: 'Wawa', status: 'pending', level: 'high', time: 'Today' };
  const view = jest.fn();
  render(<ReportTable reports={[report]} onView={view} />);
  expect(screen.getByText('RP-00007')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'View report' }));
  expect(view).toHaveBeenCalledWith(report);
});

test('report rows never display the internal document ID when a public reference is pending', () => {
  const report = { id: 'firestore-private-document-id', displayId: undefined, name: 'Reporter', location: 'Wawa', status: 'pending', level: 'high', time: 'Today' };
  render(<ReportTable reports={[report]} onView={jest.fn()} />);
  expect(screen.getByText('Reference pending')).toBeInTheDocument();
  expect(screen.queryByText('firestore-private-document-id')).not.toBeInTheDocument();
});


test('default report pagination uses actual submission dates across the entire filtered list',()=>{
 const reports=Array.from({length:12},(_,i)=>({id:'r'+i,createdAt:{_seconds:i},name:'Resident '+i,location:'Wawa',status:i%2?'resolved':'pending',level:'high',time:'Recorded'}));
 const view=jest.fn();render(<ReportTable reports={reports} onView={view}/>);
 fireEvent.click(screen.getAllByRole('button',{name:'View report'})[0]);expect(view).toHaveBeenLastCalledWith(reports[11]);
 fireEvent.click(screen.getByRole('button',{name:'Next'}));fireEvent.click(screen.getAllByRole('button',{name:'View report'})[0]);expect(view).toHaveBeenLastCalledWith(reports[1]);
});
