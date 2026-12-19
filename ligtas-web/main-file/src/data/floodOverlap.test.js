import {groupOverlappingFloodReports as group} from './floodOverlap';
const report=(id,position=[14.8187,120.9054],review='Verified')=>({id,kind:'flood',position,review,title:id});
test('identical and small GPS differences use one reversible display group, excluding resolved records',()=>{
 const reports=[report('a'),report('b',[14.818701,120.905401]),report('resolved',undefined,'Resolved')];
 const before=JSON.stringify(reports),result=group(reports);expect(result).toHaveLength(1);expect(result[0].overlapReports.map(item=>item.id)).toEqual(['a','b']);expect(JSON.stringify(reports)).toBe(before);
});
test('five-metre threshold never chains reports into a distant group or combines other marker kinds',()=>{
 const onRoad = row => ({...row, roadId:'osm-a'});
 const result=group([onRoad(report('a')),onRoad(report('b',[14.81873,120.9054])),onRoad(report('c',[14.81876,120.9054])),report('far',[14.82,120.91]),{...report('center'),kind:'center'}]);
 expect(result).toHaveLength(4);expect(result[0].overlapReports.map(item=>item.id)).toEqual(['a','b']);
});
