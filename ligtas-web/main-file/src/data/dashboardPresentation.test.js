import { shortRecordId, activityLabel, relatedRecordLabel } from './dashboardPresentation';
test('short identifiers preserve full originals and handle missing values',()=>{
 const full='abc123XyZ987Firebase';expect(shortRecordId(full)).toBe('#ABC123\u2026');expect(full).toBe('abc123XyZ987Firebase');expect(shortRecordId('abc')).toBe('#ABC');expect(shortRecordId(null)).toBe('ID not recorded');
});
test.each([
 ['report_verified','Report verified'],['report_rejected','Report rejected'],['report_pending','Report returned to pending review'],['report_resolved','Report resolved'],['report_submitted_by_official','Report submitted by an official'],
 ['alert_published','Alert published'],['alert_created_and_published','Alert created and published'],['alert_created_draft','Alert draft created'],['automatic_alert_published','Automatic alert published'],['automatic_alert_resolved','Automatic alert resolved'],
 ['user_created','User account created'],['user_updated','User account updated'],['user_deleted','User account deleted'],['access_request_approved','Access request approved'],['access_request_rejected','Access request rejected'],
])('formats actual action code %s without modifying it',(action,expected)=>{
 const record=Object.freeze({action});expect(activityLabel(record)).toBe(expected);expect(record.action).toBe(action);
});
test('report descriptions distinguish flood and road records only with recorded type evidence',()=>{
 expect(activityLabel({action:'report_verified',targetId:'f'},[{id:'f',type:'flood'}])).toBe('Flood report verified');
 expect(activityLabel({action:'report_verified',targetId:'r'},[{id:'r',type:'road'}])).toBe('Road report verified');
 expect(activityLabel({action:'report_submitted_by_official',details:{type:'road'}})).toBe('Road report submitted by an official');
 expect(activityLabel({action:'report_verified',targetId:'missing'})).toBe('Report verified');
});
test('unknown codes have readable fallbacks without inventing known events',()=>{
 expect(activityLabel({action:'new_customEvent-recorded'})).toBe('New custom event recorded');expect(activityLabel({action:'center_updated'})).toBe('Center updated');expect(activityLabel({})).toBe('Recorded activity');expect(relatedRecordLabel('internalUnknownType')).toBe('record');
});
