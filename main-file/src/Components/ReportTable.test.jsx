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
