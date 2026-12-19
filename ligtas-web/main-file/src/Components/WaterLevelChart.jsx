export default function WaterLevelChart({ trend }) {
  const chart=trend?.chart;
  return <svg className="water-chart" viewBox="0 0 920 235" preserveAspectRatio="none" role="img" aria-label="Last 24 hours of verified reported flood depths inside Balagtas, Bulacan">
    <g className="chart-grid">{(chart?.yTicks || []).map(tick=><path key={tick.label} d={`M100 ${tick.y}H900`}/>)}{(chart?.xTicks || []).map(tick=><path key={tick.x} d={`M${tick.x} 18V192`}/>)}</g>
    {(chart?.segments || []).map((segment,index)=><path key={index} className="line" d={segment}/>)}
    {(chart?.points || []).map(point=><circle key={point.index} cx={point.x} cy={point.y} r="5" fill="#3574c9"><title>{point.title}</title></circle>)}
    <path className="axis" d="M100 18V192H900"/>
    <g className="chart-labels">{(chart?.yTicks || []).map(tick=><text key={tick.label} x="90" y={tick.y+3} textAnchor="end">{tick.label}</text>)}{(chart?.xTicks || []).map(tick=><text key={tick.x} x={tick.x} y="211" textAnchor="middle">{tick.label}</text>)}</g>
    {!trend?.count && <text x="500" y="105" textAnchor="middle" fill="#667384" fontSize="12">No verified Balagtas flood-depth reports in the last 24 hours</text>}
  </svg>;
}
