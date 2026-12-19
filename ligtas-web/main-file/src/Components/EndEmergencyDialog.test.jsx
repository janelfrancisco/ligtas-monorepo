import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import EndEmergencyDialog from './EndEmergencyDialog';
import {apiRequest} from '../api/client';
jest.mock('../api/client',()=>({apiRequest:jest.fn()}));
const summary={active:true,revision:2,reviewToken:'a'.repeat(64),activeFloodReports:3,activeAlertCount:2,checkedInMembers:4,centers:[{id:'c',name:'Center',savedOccupancy:4,checkedInMembers:4}],alerts:[{id:'one',title:'Flood warning'},{id:'two',title:'Unselected alert'}]};
beforeEach(()=>apiRequest.mockReset());
test('review, explicit alert selection and a second confirmation precede ending; attendance is never checked out',async()=>{
 apiRequest.mockResolvedValueOnce(summary);const close=jest.fn(),ended=jest.fn();render(<EndEmergencyDialog onClose={close} onEnded={ended}/>);
 await screen.findByText(/3 active flood reports/);expect(screen.getByText(/Evacuated members will remain checked in/)).toBeInTheDocument();
 expect(screen.queryByRole('link', {name:/review reports|review evacuation attendance/i})).not.toBeInTheDocument();
 fireEvent.click(screen.getByLabelText(/Flood warning/));fireEvent.click(screen.getByRole('button',{name:'End Emergency'}));expect(apiRequest).toHaveBeenCalledTimes(1);
 apiRequest.mockResolvedValueOnce({active:false,revision:3});fireEvent.click(screen.getByRole('button',{name:'Confirm End Emergency'}));
 await waitFor(()=>expect(ended).toHaveBeenCalledTimes(1));expect(apiRequest).toHaveBeenLastCalledWith('emergency-mode/end',{method:'POST',body:{expectedRevision:2,reviewToken:summary.reviewToken,alertIds:['one']}});expect(close).toHaveBeenCalledTimes(1);
});
test('cancel and unavailable summaries cannot perform any closure writes',async()=>{
 apiRequest.mockRejectedValueOnce(new Error('Unavailable'));const close=jest.fn();render(<EndEmergencyDialog onClose={close} onEnded={jest.fn()}/>);
 await screen.findByRole('alert');expect(screen.queryByRole('button',{name:'Confirm End Emergency'})).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Cancel'}));expect(close).toHaveBeenCalled();expect(apiRequest).toHaveBeenCalledTimes(1);
});


test('alert labels pair each checkbox with its text inside a separate scrolling body and fixed footer',async()=>{
 apiRequest.mockResolvedValue(summary);render(<EndEmergencyDialog onClose={jest.fn()} onEnded={jest.fn()}/>);
 const box=await screen.findByRole('checkbox',{name:/Flood warning/});
 expect(box.closest('label')).toHaveClass('end-emergency__alert');expect(box.nextElementSibling).toHaveTextContent('Flood warning');
 expect(box.closest('.end-emergency__alerts')).not.toBeNull();
 expect(screen.getByRole('button',{name:'Cancel'}).closest('footer')).toHaveClass('end-emergency__footer');
 expect(document.querySelector('.end-emergency__body').contains(screen.getByRole('button',{name:'Cancel'}))).toBe(false);
});
