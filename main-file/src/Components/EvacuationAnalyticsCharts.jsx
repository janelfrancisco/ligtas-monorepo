import React from 'react';
const number = value => value.toLocaleString('en-PH');
export function EvacueesByBarangay({ data }) {
  const rows = data?.byBarangay || [];
  return <article className="ra-panel ra-evacuees-panel"><header className="ra-panel-heading"><div><h2>Evacuees by Barangay</h2><p>Current checked-in members by household barangay</p></div></header>
    {!data?.activeAvailable ? <p className="ra-analytics-empty">Current evacuation check-ins are unavailable.</p> : !rows.length ? <p className="ra-analytics-empty">{data.incompleteRecords ? 'Active records have no usable member lists.' : 'No active evacuees recorded.'}</p> : <div className="ra-evacuee-bars" role="img" aria-label={'Current evacuees by barangay: ' + rows.map(row=>row.name + ': ' + row.count).join(', ')}>
      <div className="ra-horizontal-axis"><span>0</span><span>{number(data.barangayMaximum)} people</span></div>
      {rows.map(row=><div className="ra-evacuee-row" key={row.id}><span>{row.name}</span><div className="ra-horizontal-track"><i title={row.name + ': ' + number(row.count) + ' evacuees'} style={{width:(row.count/data.barangayMaximum*100)+'%'}} /></div><strong>{number(row.count)}</strong></div>)}
    </div>}
    {data?.incompleteRecords > 0 && <p className="ra-analytics-note">{data.incompleteRecords} active records have incomplete member lists. The chart shows only recorded members; the total remains unavailable.</p>}
  </article>;
}
export function CenterUtilization({ data }) {
  const rows = data?.utilization || [];
  return <article className="ra-panel ra-utilization-panel"><header className="ra-panel-heading"><div><h2>Evacuation Center Utilization</h2><p>Current recorded occupants as a percentage of capacity</p></div></header>
    {!data?.centersAvailable ? <p className="ra-analytics-empty">Evacuation center records are unavailable.</p> : !rows.length ? <p className="ra-analytics-empty">No evacuation centers recorded.</p> : <div className="ra-utilization-scroll"><div className="ra-utilization-chart" role="img" aria-label={'Current evacuation center utilization: ' + rows.map(row=>row.name + ': ' + (row.percentage===null?'Not recorded':row.percentage+'%')).join(', ')}>
      <p className="ra-utilization-axis">Utilization (%) - scale 0-{data.utilizationMaximum}%</p>
      <div className="ra-utilization-columns">{rows.map(row=><div className="ra-utilization-column" key={row.id}><div className="ra-utilization-track">
        {row.percentage===null ? <span className="ra-utilization-unknown">Not recorded</span> : <span className={'ra-utilization-bar' + (row.percentage>100?' is-over-capacity':'')} style={{height:(row.percentage/data.utilizationMaximum*100)+'%'}}><b>{row.percentage}%</b></span>}
      </div><h3>{row.name}</h3><p>{row.occupied===null?'Occupants not recorded':number(row.occupied)+' occupants'}<br />{row.capacity===null?'Capacity not recorded':number(row.capacity)+' capacity'}</p></div>)}</div>
    </div></div>}
  </article>;
}
