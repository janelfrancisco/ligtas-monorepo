import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ReportsAnalytics from './Reports_Analytics';
import { useDatabaseResource } from '../data/useDatabaseResource';
import { downloadCsv } from '../data/table';
import { populated, empty } from '../data/reportAnalytics.fixture.json';

jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn(), useSearchParams: () => [new URLSearchParams()], NavLink: ({ children }) => <span>{children}</span> }));
jest.mock('./Profile_Overlay', () => () => null);
jest.mock('./Notification', () => () => null);
jest.mock('../api/useEmergencyMode', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('../data/useDatabaseResource', () => ({ useDatabaseResource: jest.fn() }));
jest.mock('../data/table', () => ({ downloadCsv: jest.fn() }));
const resource = (data, overrides = {}) => ({ data, loading: false, error: null, refresh: jest.fn(), ...overrides });
beforeEach(() => { useDatabaseResource.mockReset(); downloadCsv.mockClear(); });

test('the original page headings, sections and export labels are preserved without new controls', () => {
  useDatabaseResource.mockReturnValue(resource(populated));
  render(<ReportsAnalytics />);
  expect(screen.getByRole('heading', {name:'Reports & Analytics'})).toBeInTheDocument();
  expect(screen.getByRole('heading', {name:'Most Affected Roads'})).toBeInTheDocument();
  expect(screen.getByRole('heading', {name:'Most Reported Barangays'})).toBeInTheDocument();
  expect(screen.getByRole('button', {name:'Export CSV'})).toBeEnabled();
  expect(screen.getByRole('button', {name:'Export PDF'})).toBeEnabled();
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', {name:/Refresh analytics/})).not.toBeInTheDocument();
});

test('the page binds backend-prepared cards, rankings and chart paths directly', () => {
  useDatabaseResource.mockReturnValue(resource(populated));
  const {container}=render(<ReportsAnalytics />);
  expect(screen.getByRole('heading',{name:'66.7%'})).toBeInTheDocument();
  expect(screen.getByText('2 of 3 verified or resolved')).toBeInTheDocument();
  expect(screen.getAllByText('45m').length).toBeGreaterThan(0);
  expect(container.querySelector('.ra-peak-line')).toHaveAttribute('d',populated.presentation.charts.peak.line);
  expect(container.querySelector('.ra-approved-line')).toHaveAttribute('d',populated.presentation.charts.trend.approved);
  expect(container.querySelector('.ra-status-donut')).toHaveAttribute('aria-label','2 Approved, 1 Pending, 0 Denied');
  expect(screen.queryByText('247')).not.toBeInTheDocument();
  expect(useDatabaseResource.mock.calls.at(-1)[0]).toBe('analytics/reports');
  expect(useDatabaseResource.mock.calls.at(-1)[1]).toBeNull();
});

test('original export buttons use the same backend dataset and retain PDF printing', () => {
  useDatabaseResource.mockReturnValue(resource(populated));
  const print=jest.spyOn(window,'print').mockImplementation(()=>{});
  render(<ReportsAnalytics />);
  fireEvent.click(screen.getByRole('button',{name:'Export CSV'}));
  expect(downloadCsv).toHaveBeenCalledWith('ligtas-analytics.csv',populated.presentation.csvRows);
  fireEvent.click(screen.getByRole('button',{name:'Export PDF'}));
  expect(print).toHaveBeenCalledTimes(1); print.mockRestore();
});

test('loading and failed requests never fall back to the original sample numbers', () => {
  useDatabaseResource.mockReturnValue(resource(null,{loading:true}));
  const {rerender}=render(<ReportsAnalytics />);
  expect(screen.queryByText('247')).not.toBeInTheDocument();
  expect(screen.queryByText('1h 24m')).not.toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Export CSV'})).toBeDisabled();
  useDatabaseResource.mockReturnValue(resource(null,{error:new Error('Backend offline')}));
  rerender(<ReportsAnalytics />);
  expect(screen.getByRole('alert')).toHaveTextContent('Backend offline');
  expect(screen.getByRole('button',{name:'Export PDF'})).toBeDisabled();
});

test('a failed update retains the last response with a visible status and disables exports', () => {
  useDatabaseResource.mockReturnValue(resource(populated,{error:new Error('Connection lost')}));
  render(<ReportsAnalytics />);
  expect(screen.getByRole('heading',{name:'66.7%'})).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Showing the last successfully loaded records');
  expect(screen.getByRole('button',{name:'Export CSV'})).toBeDisabled();
});

test('empty backend results keep zero totals and unrecorded durations in the original cards', () => {
  useDatabaseResource.mockReturnValue(resource(empty));
  render(<ReportsAnalytics />);
  expect(screen.getByRole('heading',{name:'0'})).toBeInTheDocument();
  expect(screen.getAllByText('Not recorded').length).toBeGreaterThan(0);
  expect(screen.queryByText('NaN%')).not.toBeInTheDocument();
  expect(screen.queryByText('247')).not.toBeInTheDocument();
});
