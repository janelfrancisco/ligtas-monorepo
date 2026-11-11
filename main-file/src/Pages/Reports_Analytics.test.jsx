import { reportStatusDistribution } from '../data/reportAnalytics';
import React from 'react';
import {fireEvent,render,screen,within} from '@testing-library/react';
import ReportsAnalytics from './Reports_Analytics';import {useDatabaseResource} from '../data/useDatabaseResource';import {downloadCsv} from '../data/table';import {populated,empty} from '../data/reportAnalytics.fixture.json';
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn(),useSearchParams:()=>[new URLSearchParams()],NavLink:({children})=><span>{children}</span>}));
jest.mock('./Profile_Overlay',()=>()=>null);jest.mock('./Notification',()=>()=>null);jest.mock('../api/useEmergencyMode',()=>({useEmergencyMode:()=>({isEmergencyActive:false,toggleEmergency:jest.fn()})}));jest.mock('../data/useDatabaseResource',()=>({useDatabaseResource:jest.fn()}));jest.mock('../data/table',()=>({downloadCsv:jest.fn()}));
const resource=(data,overrides={})=>({data,loading:false,error:null,refresh:jest.fn(),...overrides});beforeEach(()=>{useDatabaseResource.mockReset();downloadCsv.mockClear();});
test('analytics follows the five requested rows and removes peak and resolution panels',()=>{
 useDatabaseResource.mockReturnValue(resource(populated));render(<ReportsAnalytics/>);const headings=['Monthly Report Trends','Most Reported Barangays','Most Affected Roads','Evacuees by Barangay','Evacuation Center Utilization','Average Verification Time'];headings.forEach(name=>expect(screen.getByRole('heading',{name})).toBeInTheDocument());expect(screen.queryByText('Peak Reporting Time')).not.toBeInTheDocument();expect(screen.queryByText('Average Resolution Time')).not.toBeInTheDocument();const summary=screen.getByRole('region',{name:'Summary metrics'});expect(within(summary).getAllByRole('article')).toHaveLength(4);for(const [,label,value] of populated.overview.metrics){expect(within(summary).getByText(label)).toBeInTheDocument();expect(within(summary).getByRole('heading',{name:value})).toBeInTheDocument();}
});
test('charts bind prepared flood observations, canonical status counts and current evacuation data',()=>{
 useDatabaseResource.mockReturnValue(resource(populated));render(<ReportsAnalytics/>);expect(screen.getByLabelText('Monthly report trends chart')).toBeInTheDocument();expect(screen.getByRole('img',{name:reportStatusDistribution(populated.overview.statusLegend).description})).toBeInTheDocument();expect(screen.getByRole('img',{name:/Current evacuees by barangay: Wawa: 3, Santol: 1/})).toBeInTheDocument();expect(screen.getByText('25%')).toBeInTheDocument();expect(screen.getAllByText('45m').length).toBeGreaterThan(0);expect(useDatabaseResource.mock.calls.at(-1)[0]).toBe('analytics/reports');
});
test('CSV exports the visible flood and evacuation dataset while PDF retains printing',()=>{
 useDatabaseResource.mockReturnValue(resource(populated));const print=jest.spyOn(window,'print').mockImplementation(()=>{});render(<ReportsAnalytics/>);fireEvent.click(screen.getByRole('button',{name:'Export CSV'}));expect(downloadCsv).toHaveBeenCalledWith('ligtas-analytics.csv',populated.overview.csvRows);fireEvent.click(screen.getByRole('button',{name:'Export PDF'}));expect(print).toHaveBeenCalledTimes(1);print.mockRestore();
});
test('loading and failed analytics never display sample metrics',()=>{
 useDatabaseResource.mockReturnValue(resource(null,{loading:true}));const {rerender}=render(<ReportsAnalytics/>);expect(screen.queryByText('247')).not.toBeInTheDocument();expect(screen.getByRole('button',{name:'Export CSV'})).toBeDisabled();useDatabaseResource.mockReturnValue(resource(null,{error:new Error('Backend offline')}));rerender(<ReportsAnalytics/>);expect(screen.getByRole('alert')).toHaveTextContent('Backend offline');expect(screen.getByRole('button',{name:'Export PDF'})).toBeDisabled();
});
test('failed updates retain the previous analytics with a visible warning',()=>{
 useDatabaseResource.mockReturnValue(resource(populated,{error:new Error('Connection lost')}));render(<ReportsAnalytics/>);expect(screen.getByRole('alert')).toHaveTextContent('Showing the last successfully loaded records');expect(screen.getByRole('img',{name:reportStatusDistribution(populated.overview.statusLegend).description})).toBeInTheDocument();expect(screen.getByRole('button',{name:'Export CSV'})).toBeDisabled();
});
test('empty results keep actual zeros and descriptive evacuation empty states',()=>{
 useDatabaseResource.mockReturnValue(resource(empty));render(<ReportsAnalytics/>);const summary=screen.getByRole('region',{name:'Summary metrics'});expect(within(summary).getAllByRole('heading',{name:'0'})).toHaveLength(4);expect(screen.getByRole('heading',{name:'Report Status Distribution'})).toBeInTheDocument();expect(screen.getByText('No active evacuees recorded.')).toBeInTheDocument();expect(screen.getByText('No evacuation centers recorded.')).toBeInTheDocument();expect(screen.queryByText('NaN%')).not.toBeInTheDocument();
});
test('missing evacuation sources remain unavailable while flood charts still render',()=>{
 const data={...populated,overview:{...populated.overview,evacuation:{...populated.overview.evacuation,activeAvailable:false,centersAvailable:false,byBarangay:[],utilization:[]}}};useDatabaseResource.mockReturnValue(resource(data));render(<ReportsAnalytics/>);expect(screen.getByText('Current evacuation check-ins are unavailable.')).toBeInTheDocument();expect(screen.getByText('Evacuation center records are unavailable.')).toBeInTheDocument();expect(screen.getByRole('heading',{name:'Monthly Report Trends'})).toBeInTheDocument();
});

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

test('status distribution is restored without Other/Unrecorded or panel subtitles',()=>{useDatabaseResource.mockReturnValue(resource(populated));render(<ReportsAnalytics/>);expect(document.querySelectorAll('.ra-panel-heading p')).toHaveLength(0);expect(screen.getByRole('heading',{name:'Report Status Distribution'})).toBeInTheDocument();const panel=document.querySelector('.ra-status-panel');expect(panel).not.toHaveTextContent('Other / unrecorded');expect(panel.querySelectorAll('.ra-status-legend > div')).toHaveLength(4);});
