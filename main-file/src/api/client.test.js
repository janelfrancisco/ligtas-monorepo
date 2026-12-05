process.env.REACT_APP_API_URL = 'http://localhost:4000';
const { apiRequest, setAccessToken, setSessionUser, getSessionUser } = require('./client');
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); setAccessToken(null); setSessionUser(null); });
test('client sends the session and unwraps saved data', async () => {
 setAccessToken('test-token'); global.fetch=jest.fn().mockResolvedValue({ok:true,status:200,text:async()=>JSON.stringify({data:{id:'saved'}})});
 await expect(apiRequest('reports')).resolves.toEqual({id:'saved'});
 expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer test-token');
});
test('client preserves optional notification metadata for access-request decisions', async () => {
 global.fetch=jest.fn().mockResolvedValue({ok:true,status:200,text:async()=>JSON.stringify({data:{id:'request-1',status:'Rejected'},notification:{emailSent:false}})});
 await expect(apiRequest('access-requests/request-1',{method:'PATCH',body:{status:'Rejected',rejectionReason:'Review reason'}})).resolves.toEqual({id:'request-1',status:'Rejected',notification:{emailSent:false}});
});
test('HTML responses and network failures produce actionable errors', async () => {
 global.fetch=jest.fn().mockResolvedValue({ok:true,status:200,text:async()=>'<html>Wrong server</html>'});
 await expect(apiRequest('reports')).rejects.toThrow('unexpected response');
 fetch.mockRejectedValue(new TypeError('Failed to fetch'));await expect(apiRequest('reports')).rejects.toThrow('Unable to reach the server');
});
test('requests time out but preserve deliberate cancellation', async () => {
 jest.useFakeTimers();global.fetch=jest.fn((_url,{signal})=>new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')))));
 const result=apiRequest('reports',{timeoutMs:10});jest.advanceTimersByTime(11);await expect(result).rejects.toThrow('timed out');
 const controller=new AbortController();const cancelled=apiRequest('reports',{signal:controller.signal});controller.abort();await expect(cancelled).rejects.toMatchObject({name:'AbortError'});
});

test.each([
 ['superadmin', 'SUPER_ADMIN'], ['super_admin', 'SUPER_ADMIN'], ['Super Admin', 'SUPER_ADMIN'],
 ['lgu_admin', 'LGU_ADMIN'], ['LGU Admin', 'LGU_ADMIN'],
])('session roles normalize %s to the canonical authorization label', (input, expected) => {
 setSessionUser({ id: 'staff', role: input });
 expect(getSessionUser().role).toBe(expected);
});

test('Web sends only denial, resolution and verified-only grouping for reports', async () => {
 global.fetch=jest.fn().mockResolvedValue({ok:true,status:200,text:async()=>JSON.stringify({data:{}})});
 const patch = body => apiRequest('reports/example',{method:'PATCH',body});
 const group = body => apiRequest('reports/example/incident',{method:'POST',body});
 for (const body of [{status:'Verified'},{status:'Pending'},{status:'Rejected',verifiedBy:'other'}]) {
   await expect(patch(body)).rejects.toMatchObject({status:403});
 }
 await expect(group({operation:'group',reportIds:['example','related']})).rejects.toMatchObject({status:403});
 expect(fetch).not.toHaveBeenCalled();
 await patch({status:'Rejected'});
 await patch({status:'Resolved'});
 await group({operation:'group',reportIds:['example','related'],requireVerified:true});
 expect(fetch).toHaveBeenCalledTimes(3);
});
