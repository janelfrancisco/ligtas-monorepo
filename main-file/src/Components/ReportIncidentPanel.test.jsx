import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ReportIncidentPanel from './ReportIncidentPanel';
import { apiRequest } from '../api/client';
jest.mock('../api/client', () => ({ apiRequest: jest.fn() }));
const report = { id: 'anchor', reportType: 'flood', status: 'pending' };
const records = [{ id: 'anchor', type: 'flood', status: 'Pending', location: 'Wawa' }, { id: 'related', type: 'flood', status: 'Pending', location: 'Santol', priority: 'Critical', createdAt: '2026-11-21T02:00:00Z', photoUrl: 'https://example.org/photo.jpg' }, { id: 'other-group', type: 'flood', status: 'Verified', incidentId: 'different', location: 'Other group' }, { id: 'road', type: 'road', status: 'Pending', location: 'Road report' }];
beforeEach(() => { jest.clearAllMocks(); apiRequest.mockResolvedValue([{ id: 'related' }]); });
test('selecting supporting records retains their exact IDs and verifies only after confirmation', async () => {
  const saved = jest.fn(); render(<ReportIncidentPanel report={report} records={records} onSaved={saved} />);
  await screen.findAllByText(/Potentially related/);fireEvent.click(screen.getByText('Manage grouping'));
  expect(screen.queryByText('Other group')).not.toBeInTheDocument(); expect(screen.queryByText('Road report')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Verify & Group Reports' })).toBeDisabled();
  fireEvent.click(screen.getByRole('checkbox', { name: /Santol/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Verify & Group Reports' }));
  expect(apiRequest).toHaveBeenCalledTimes(1);
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Verify & Group', exact: true }));
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('reports/anchor/incident', { method: 'POST', body: { operation: 'group', reportIds: ['anchor', 'related'] } }));
  await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
});
test('ungroup preserves full incident and member IDs and reports backend failures', async () => {
  const grouped = { ...report, incidentId: 'full-incident-identifier', incidentReportCount: 2, incidentReportIds: ['anchor', 'related'] };
  apiRequest.mockImplementation(path => path.endsWith('/related') ? Promise.resolve([]) : Promise.reject(new Error('Incident conflict. Refresh and retry.')));
  const saved = jest.fn(); render(<ReportIncidentPanel report={grouped} records={records} onSaved={saved} />);
  expect(screen.getByTitle('full-incident-identifier')).toHaveTextContent('2 reports');fireEvent.click(screen.getByText('Manage grouping'));
  fireEvent.click(screen.getByRole('button', { name: 'Ungroup Incident' }));
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ungroup', exact: true }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Incident conflict'); expect(saved).not.toHaveBeenCalled();
});

test('a normal data refresh preserves the unfinished report selection',async()=>{
 const saved=jest.fn();const {rerender}=render(<ReportIncidentPanel report={report} records={records} onSaved={saved}/>);
 await screen.findAllByText(/Potentially related/);fireEvent.click(screen.getByText('Manage grouping'));fireEvent.click(screen.getByRole('checkbox',{name:/Santol/}));
 rerender(<ReportIncidentPanel report={{...report,incidentReportIds:[]}} records={[...records]} onSaved={saved}/>);
 expect(screen.getByRole('checkbox',{name:/Santol/})).toBeChecked();expect(screen.getByRole('button',{name:'Verify & Group Reports'})).not.toBeDisabled();
});

test('confirmed supporting reports remain openable after resolution without exposing management controls',()=>{
 const open=jest.fn();const source={...report,status:'resolved',incidentId:'group',incidentReportCount:2,incidentReportIds:['anchor','related']};
 render(<ReportIncidentPanel report={source} records={records} canManage={false} onOpenReport={open}/>);
 expect(screen.getByText('Confirmed group member')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'View report'}));expect(open).toHaveBeenCalledWith(records[1]);expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();expect(screen.queryByText('Manage grouping')).not.toBeInTheDocument();expect(apiRequest).not.toHaveBeenCalledWith(expect.anything(),expect.objectContaining({method:'POST'}));
});
