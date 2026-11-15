import {useEffect,useState} from 'react';
import {asDate} from './monitoring';
export const alertMillis=value=>asDate(value)?.getTime() ?? null;
export function alertState(data,now=Date.now()) {
 const status=String(data?.status || '').toLowerCase();
 if(['deactivated','cancelled','inactive','resolved','expired','draft'].includes(status))return status;
 if(data?.deactivatedAt || data?.isActive===false || data?.active===false)return 'deactivated';
 if(data?.validityMode!=='manual' && data?.expiresAt!=null && (alertMillis(data.expiresAt) ?? 0)<=now)return 'expired';
 if(data?.validityMode==='scheduled' && alertMillis(data?.expiresAt)===null)return 'expired';
 return ['active','published','monitoring'].includes(status)?'published':status;
}
export const alertRank=data=>({critical:0,high:1,warning:1,normal:2,information:2,low:3})[String(data.priority || data.severityLevel || data.severity || '').toLowerCase()] ?? 4;
export function useAlertClock(records) {
 const [now,setNow]=useState(Date.now);
 const deadlines=records.filter(item=>item.validityMode!=='manual').map(item=>alertMillis(item.expiresAt)).filter(value=>value!==null).sort((a,b)=>a-b).join(',');
 useEffect(()=>{let timer;const tick=()=>{const time=Date.now();setNow(time);const next=deadlines.split(',').map(Number).find(value=>value>time);timer=setTimeout(tick,next?Math.min(60000,next-time+1):60000);};tick();const wake=()=>{clearTimeout(timer);tick();};document.addEventListener('visibilitychange',wake);window.addEventListener('focus',wake);return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',wake);window.removeEventListener('focus',wake);};},[deadlines]);
 return now;
}
export function manilaInput(value){const time=alertMillis(value);return time===null?'':new Date(time+8*3600000).toISOString().slice(0,16);}
export function validityPayload(form,original){if(form.validityMode==='manual')return {validityMode:'manual',expiresAt:null};if(form.validityMode!=='scheduled'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(form.expiration))throw new Error('Select alert validity and a future expiration date and time.');const saved=original?.validityMode!=='manual' && form.expiration===manilaInput(original?.expiresAt)?alertMillis(original?.expiresAt):null;const date=saved!==null?new Date(saved):new Date(form.expiration+':00+08:00');if(!Number.isFinite(date.getTime())||date.getTime()<=Date.now())throw new Error('Expiration must be in the future (Asia/Manila).');return {validityMode:'scheduled',expiresAt:date.toISOString()};}
