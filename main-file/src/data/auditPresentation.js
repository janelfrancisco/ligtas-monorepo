const modules={report:'Reports',alert:'Alerts',user:'User Management',accessRequest:'User Management',evacuationCenter:'Evacuation Centers',evacuationRecord:'Evacuation Centers',emergencyMode:'Emergency Mode',settings:'Administration',system:'Administration'};
export const auditActionLabel=value=>String(value || 'Not recorded').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/_/g,' ').replace(/^./,s=>s.toUpperCase());
export const auditModule=item=>item.module || (/^(login|logout|password|user_password)/.test(item.action)?'Authentication':modules[item.targetType] || 'Administration');
export const auditRoleLabel=role=>({SUPER_ADMIN:'Super Admin',LGU_ADMIN:'LGU Admin',BARANGAY_OFFICIAL:'Barangay Official',RESIDENT:'Resident',SYSTEM:'System',UNAUTHENTICATED:'Not recorded'}[role] || 'Not recorded');
export function manilaDateRange(from,to){return {from:from?new Date(from+'T00:00:00+08:00').toISOString():undefined,to:to?new Date(to+'T23:59:59.999+08:00').toISOString():undefined};}
