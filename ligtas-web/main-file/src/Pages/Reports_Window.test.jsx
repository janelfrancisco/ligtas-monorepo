import { reportDetailsIdentifier } from '../data/reportDisplayId';
jest.mock('../Components/LiveMap',()=>({__esModule:true,default:({records})=><div data-testid='report-map' data-position={records[0].position.join(',')} data-path={JSON.stringify(records[0].floodPaths)}/> }));
import React from 'react';
import {fireEvent,render,screen,within,waitFor} from '@testing-library/react';
import ReportDetails from './Reports_Window';
const report={id:'full-report-id',displayId:'RPT0001',name:'Recorded reporter',location:'Barangay Wawa',time:'Nov 10, 2026, 10:00 AM',metric:'Knee deep',level:'high',status:'approved',summary:'Recorded flood observation.',attachments:[{url:'https://example.invalid/photo.jpg'}]};
test('photos enlarge, zoom, reset, and close before the report while restoring focus',()=>{
 const close=jest.fn();render(<ReportDetails report={report} onClose={close}/>);
 const photo=screen.getByRole('button',{name:'Enlarge report photo 1'});photo.focus();fireEvent.click(photo);
 const viewer=screen.getByRole('dialog',{name:'Report photo 1'});
 fireEvent.click(within(viewer).getByRole('button',{name:'Zoom in'}));expect(within(viewer).getByLabelText('Photo zoom')).toHaveTextContent('150%');
 fireEvent.click(within(viewer).getByRole('button',{name:'Fit image'}));expect(within(viewer).getByLabelText('Photo zoom')).toHaveTextContent('100%');
 fireEvent.keyDown(window,{key:'Escape'});expect(screen.queryByRole('dialog',{name:'Report photo 1'})).not.toBeInTheDocument();expect(close).not.toHaveBeenCalled();expect(photo).toHaveFocus();
 fireEvent.keyDown(document,{key:'Escape'});expect(close).toHaveBeenCalledTimes(1);
});
test('empty and failed attachments have descriptive states',()=>{
 const {rerender}=render(<ReportDetails report={{...report,attachments:[]}} onClose={jest.fn()}/>);
 expect(screen.getByText('No photos attached to this report.')).toBeInTheDocument();
 rerender(<ReportDetails report={report} onClose={jest.fn()}/>);fireEvent.error(screen.getByAltText('Report attachment 1'));
 expect(screen.getByText('Photo unavailable')).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Enlarge report photo 1'})).not.toBeInTheDocument();
});
test('resolution submits the original report and closes only after success',async()=>{
 const resolve=jest.fn().mockResolvedValue(undefined),close=jest.fn();render(<ReportDetails report={report} onClose={close} onResolve={resolve}/>);
 fireEvent.click(screen.getByRole('button',{name:'Mark Resolved'}));fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Resolve report',exact:true}));await waitFor(()=>expect(close).toHaveBeenCalledTimes(1));expect(resolve).toHaveBeenCalledWith(report);
});
test('failed review stays open and retains the original report with its error',async()=>{
 const close=jest.fn();render(<ReportDetails report={report} onClose={close} onResolve={jest.fn().mockRejectedValue(new Error('Update unavailable'))}/>);
 fireEvent.click(screen.getByRole('button',{name:'Mark Resolved'}));fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Resolve report',exact:true}));expect(await screen.findByRole('alert')).toHaveTextContent('Update unavailable');expect(close).not.toHaveBeenCalled();expect(screen.getAllByText('RP-00001').length).toBeGreaterThan(0);
});

test('header combines report identity, severity and status without duplicate body labels',()=>{
 render(<ReportDetails report={{...report,displayId:undefined}} onClose={jest.fn()}/>);
 const header=document.querySelector('.reports-window__header');expect(header).toHaveTextContent('RP-ID-full-report-id');expect(header).toHaveTextContent('High');expect(header).toHaveTextContent('Verified');expect(screen.queryByText('DISPLAY ID')).not.toBeInTheDocument();expect(screen.queryByText('STATUS')).not.toBeInTheDocument();expect(screen.queryByText(/Reports may be verified/)).not.toBeInTheDocument();expect(document.querySelectorAll('.reports-window__metadata-grid article')).toHaveLength(2);
});
test('location separates coordinates and opens the map without directions or an edit',async()=>{
 const original={...report,location:'Wawa (14.818700, 120.905400)',position:[14.8187,120.9054]};render(<ReportDetails report={original} onClose={jest.fn()}/>);
 expect(screen.getByText('Wawa')).toBeInTheDocument();expect(screen.getByText('14.818700, 120.905400')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'View on Map'}));expect(await screen.findByTestId('report-map')).toHaveAttribute('data-position','14.8187,120.9054');
 expect(screen.queryByRole('button',{name:'Get Directions'})).not.toBeInTheDocument();
 expect(screen.queryByRole('link',{name:'Get Directions'})).not.toBeInTheDocument();
 expect(original.location).toBe('Wawa (14.818700, 120.905400)');fireEvent.click(screen.getByRole('button',{name:'Hide Map'}));expect(screen.queryByTestId('report-map')).not.toBeInTheDocument();
});
test('derived IDs stay unique and case-sensitive while existing display IDs are preserved',()=>{
 expect(reportDetailsIdentifier({id:'aBC'})).not.toBe(reportDetailsIdentifier({id:'AbC'}));expect(reportDetailsIdentifier({id:'abc',displayId:'RP-00007'})).toBe('RP-00007');expect(reportDetailsIdentifier({id:'abc'})).toBe(reportDetailsIdentifier({id:'abc'}));
});

test('verified flood detail previews show the saved road geometry', async () => {
 const path=[[14.81859,120.901319],[14.818561,120.901201],[14.818529,120.901032]];
 const source={id:report.id,type:'flood',status:'Verified',verification:'Verified',path};
 render(<ReportDetails report={report} incidentRecords={[source]} onClose={jest.fn()}/>);
 fireEvent.click(screen.getByRole('button',{name:'View on Map'}));
 expect(await screen.findByTestId('report-map')).toHaveAttribute('data-path',JSON.stringify([path]));
});
