import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import { timestamp } from './monitoring';

export function normalizeNotification(item) {
  const kind = String(item.type || item.kind || '').toLowerCase();
  return {id:item.id, title:item.title || 'Notification', description:item.body || item.description || '',
    time:timestamp(item.createdAt), unread:item.read !== true,
    type:kind.includes('report') ? 'reports' : /alert|flood|weather|evacuation|road/.test(kind) ? 'alerts' : 'system',
    targetId:item.targetId || '', targetPath:item.targetPath || '', displayId:item.displayId || ''};
}

export function useNotificationInbox() {
  const [notifications,setNotifications] = useState([]);
  const [unreadCount,setUnreadCount] = useState(null);
  const [loading,setLoading] = useState(false);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState(null);
  const controller = useRef(null);
  const mutation = useRef(false);
  const refresh = useCallback(async () => {
    if (mutation.current) return;
    controller.current?.abort();
    const request = new AbortController(); controller.current = request;
    setLoading(true);
    try {
      const result = await apiRequest('notifications/inbox',{signal:request.signal});
      if (request.signal.aborted) return;
      setNotifications(result.items.map(normalizeNotification));
      setUnreadCount(result.unreadCount); setError(null);
    } catch (error) {
      if (!request.signal.aborted) {setError(error.message);setUnreadCount(null);}
    } finally {if (!request.signal.aborted) setLoading(false);}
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
    mutation.current = true;controller.current?.abort();setLoading(false);setSaving(true);
    try {
      await apiRequest(path,{method:'PATCH'});
      mutation.current = false;
      await refresh();
    } catch (error) {setError(error.message);}
    finally {mutation.current = false;setSaving(false);}
  };
  return {notifications,unreadCount,loading,saving,error,refresh,
    markRead:id=>mark('notifications/'+encodeURIComponent(id)),markAllRead:()=>mark('notifications/read-all')};
}
