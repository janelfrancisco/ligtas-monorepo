import React from 'react';
import { mapIssueColor } from '../data/mapIssueColor';
export default function MapMonitoringLegend() {
  const groups = [
    { title: 'Flood reports', symbol: 'F', items: [['Verified flooding', { activeIssue:true, status:'FLOODED' }]] },
    { title: 'Road reports', symbol: 'R', items: [['Passable', { activeIssue:true,status:'PASSABLE' }], ['Limited access', { activeIssue:true,status:'LIMITED' }], ['Not passable', { activeIssue:true,status:'NOT PASSABLE' }]] },
    { title: 'Evacuation centers', symbol: 'C', items: [['Available', {kind:'center',status:'AVAILABLE'}], ['Nearly full', {kind:'center',status:'NEARLY FULL'}], ['Full', {kind:'center',status:'FULL'}], ['Closed / capacity unknown', {kind:'center',status:'CAPACITY UNKNOWN'}]] },
    { title: 'Nearby locations', symbol: '3', items: [], note: 'A number shows how many nearby locations are grouped together.' },
  ];
  return <div className="mm-monitoring-legend" role="group" aria-label="Map legend">
    <div className="mm-legend-heading"><h3>Map legend</h3><span>Marker symbols and saved status colors</span></div>
    <div className="mm-legend-groups">{groups.map(group => <section key={group.title} aria-label={group.title}>
      <h4><span className={'mm-legend-symbol' + (group.symbol === '3' ? ' is-cluster' : '')} aria-hidden="true">{group.symbol}</span>{group.title}</h4>
      {group.items.length > 0 && <ul>{group.items.map(([label,record]) => <li key={label}><i style={{background:mapIssueColor(record)}} aria-hidden="true" /><span>{label}</span></li>)}</ul>}
      {group.note && <p>{group.note}</p>}
    </section>)}</div>
    <p className="mm-legend-note"><i style={{background:mapIssueColor({activeIssue:false})}} aria-hidden="true" />Gray reports have no active approval. Missing reports do not establish road safety.</p>
  </div>;
}
