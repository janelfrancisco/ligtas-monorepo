import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { FloodReportOverview, ActivityOverview } from './DashboardMonitoringPanels';
const formatDate=value=>value?'Nov 8, 2026, 10:00 AM':'Not recorded';
test('short report references keep exact original IDs accessible and counts unchanged',()=>{
 const ids=['abc123FirebaseDocumentOne','abc123FirebaseDocumentTwo','other12FirebaseDocument'];const statuses=['Verified','Pending','Rejected'];
 const overview={counts:{pending:7,verified:12,rejected:3},other:0,recent:ids.map((id,i)=>Object.freeze({id,status:statuses[i],location:'Recorded location '+i,waterLevel:'Knee deep',submittedAt:'2026-11-08T02:00:00Z'}))};
 render(<FloodReportOverview overview={overview} resource={{data:{syncedAt:'now'}}} formatDate={formatDate} onReports={()=>{}} />);
 expect(screen.getByText('7')).toBeInTheDocument();expect(screen.getByText('12')).toBeInTheDocument();expect(screen.getByText('3')).toBeInTheDocument();
 const references=screen.getAllByLabelText('Show full report ID');expect(references).toHaveLength(3);references.forEach((element,i)=>{expect(element.title).toBe('Full report ID: '+ids[i]);expect(element.parentElement.querySelector('code').textContent).toBe(ids[i]);});
 expect(screen.getByText('Verified')).toHaveClass('success');expect(screen.getByText('Pending')).toHaveClass('warning');expect(screen.getByText('Rejected')).toHaveClass('danger');expect(overview.recent.map(item=>item.id)).toEqual(ids);
});
test('audit descriptions and personnel remain faithful to original records',()=>{
 const activity=Object.freeze({id:'audit',action:'report_verified',targetType:'report',targetId:'abc123FirebaseExactId',actorName:'',timestamp:'2026-11-08T02:00:00Z'});
 render(<ActivityOverview activities={[activity]} reports={[{id:activity.targetId,type:'flood'}]} resource={{data:[activity]}} formatDate={formatDate} onLogs={()=>{}} />);
 expect(screen.getByText('Flood report verified')).toBeInTheDocument();expect(screen.getByText('Related report:')).toBeInTheDocument();expect(screen.getByText('Not recorded.')).toBeInTheDocument();expect(screen.getByText(/Nov 8, 2026, 10:00 AM/)).toHaveTextContent('(Manila)');expect(screen.getByLabelText('Show full report ID').title).toContain(activity.targetId);expect(activity.action).toBe('report_verified');
});
