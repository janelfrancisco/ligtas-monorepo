import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ReportTable from './ReportTable';

test('table paginates, sorts and opens the selected report', () => {
  const reports = Array.from({length:12},(_,i)=>({id:'R'+(i+1),name:'Reporter',location:'Wawa',status:'pending',level:'high',time:'Today'}));
  const view = jest.fn();
  render(<ReportTable reports={reports} onView={view} />);
  expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(10);
  fireEvent.click(screen.getByRole('button',{name:'Next'}));
  expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(2);
  fireEvent.click(screen.getAllByRole('button',{name:'View report'})[0]);
  expect(view).toHaveBeenCalledWith(reports[10]);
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
  expect(screen.getByText('RPT0007')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'View report' }));
  expect(view).toHaveBeenCalledWith(report);
});
