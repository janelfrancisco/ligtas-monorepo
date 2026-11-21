import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import { timestamp } from './monitoring';

const sortTime = value => value?.seconds !== undefined || value?._seconds !== undefined
  ? (value.seconds ?? value._seconds) * 1000 : Date.parse(value) || 0;
const mergeItems = (previous, next) => [...new Map([...previous,...next].map(item=>[item.id,item])).values()]
  .sort((a,b)=>b.sortAt-a.sortAt || a.id.localeCompare(b.id));

export function normalizeNotification(item) {
  const kind = String(item.type || item.kind || '').toLowerCase();
  return {id:item.id, title:item.title || 'Notification', description:item.body || item.description || '',
    time:timestamp(item.createdAt), unread:item.read !== true, sortAt:sortTime(item.createdAt),
    type:kind.includes('report') ? 'reports' : /alert|flood|weather|evacuation|road/.test(kind) ? 'alerts' : 'system',
    targetId:item.targetId || '', targetPath:item.targetPath || '', displayId:item.displayId || ''};
}

export function useNotificationInbox() {
  const [notifications,setNotifications] = useState([]);
  const [unreadCount,setUnreadCount] = useState(null);
  const [loading,setLoading] = useState(false);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState(null);
  const [nextCursor,setNextCursor] = useState(null);
  const controller = useRef(null);
  const mutation = useRef(false);
  const items = useRef([]), cursor = useRef(null), historyLoaded = useRef(false);
  const refresh = useCallback(async () => {
    if (mutation.current || controller.current) return;
    const request = new AbortController(); controller.current = request;
    setLoading(true);
    try {
      const result = await apiRequest('notifications/inbox',{query:{pageSize:20},signal:request.signal});
      if (request.signal.aborted) return;
      const head=result.items.map(normalizeNotification);
      const previousIds=new Set(items.current.map(item=>item.id));
      if(!historyLoaded.current || !head.some(item=>previousIds.has(item.id))){
        cursor.current=result.nextCursor || null;setNextCursor(cursor.current);
      }
      items.current=historyLoaded.current && head.length ? mergeItems(items.current,head) : head;
      setNotifications(items.current);
      setUnreadCount(result.unreadCount); setError(null);
    } catch (error) {
      if (!request.signal.aborted) {setError(error.message);setUnreadCount(null);}
    } finally {if (!request.signal.aborted) setLoading(false);if(controller.current===request)controller.current=null;}
  },[]);
  const loadMore = useCallback(async () => {
    if(!cursor.current || controller.current || mutation.current)return;
    const request=new AbortController();controller.current=request;setLoading(true);
    try{
      const result=await apiRequest('notifications/inbox',{query:{pageSize:20,cursor:cursor.current},signal:request.signal});
      if(request.signal.aborted)return;
      items.current=mergeItems(items.current,result.items.map(normalizeNotification));
      historyLoaded.current=true;setNotifications(items.current);
      cursor.current=result.nextCursor || null;setNextCursor(cursor.current);
      setUnreadCount(result.unreadCount);setError(null);
    }catch(error){if(!request.signal.aborted){if(error.status===400)historyLoaded.current=false;setError(error.message);}}
    finally{if(!request.signal.aborted)setLoading(false);if(controller.current===request)controller.current=null;}
  },[]);
  useEffect(() => {
    refresh();
    const updateVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    const timer = setInterval(updateVisible,60000);
    window.addEventListener('focus',updateVisible);
    return () => {clearInterval(timer); window.removeEventListener('focus',updateVisible);controller.current?.abort();};
  },[refresh]);
  const mark = async path => {
    if (mutation.current) return;
    mutation.current = true;controller.current?.abort();controller.current=null;setLoading(false);setSaving(true);
    try {
      await apiRequest(path,{method:'PATCH'});
      const readId=path.endsWith('/read-all')?null:decodeURIComponent(path.split('/').at(-1));
      items.current=items.current.map(item=>readId===null || item.id===readId?{...item,unread:false}:item);setNotifications(items.current);
      mutation.current = false;
      await refresh();
    } catch (error) {setError(error.message);}
    finally {mutation.current = false;setSaving(false);}
  };
  return {notifications,unreadCount,loading,saving,error,refresh,loadMore,hasMore:Boolean(nextCursor),
    markRead:id=>mark('notifications/'+encodeURIComponent(id)),markAllRead:()=>mark('notifications/read-all')};
}
