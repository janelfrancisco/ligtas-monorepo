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
