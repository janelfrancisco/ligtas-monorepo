process.env.REACT_APP_API_URL = 'http://localhost:4000';
const { apiRequest, setAccessToken } = require('./client');
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); setAccessToken(null); });
test('client sends the session and unwraps saved data', async () => {
 setAccessToken('test-token'); global.fetch=jest.fn().mockResolvedValue({ok:true,status:200,text:async()=>JSON.stringify({data:{id:'saved'}})});
 await expect(apiRequest('reports')).resolves.toEqual({id:'saved'});
 expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer test-token');
});
test('HTML responses and network failures produce actionable errors', async () => {
 global.fetch=jest.fn().mockResolvedValue({ok:true,status:200,text:async()=>'<html>Wrong server</html>'});
 await expect(apiRequest('reports')).rejects.toThrow('unexpected response');
 fetch.mockRejectedValue(new TypeError('Failed to fetch'));await expect(apiRequest('reports')).rejects.toThrow('Unable to reach the server');
});
test('requests time out but preserve deliberate cancellation', async () => {
 jest.useFakeTimers();global.fetch=jest.fn((_url,{signal})=>new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')))));
 const result=apiRequest('reports',{timeoutMs:10});const check=expect(result).rejects.toThrow('timed out');jest.advanceTimersByTime(11);await check;
 const controller=new AbortController();const cancelled=apiRequest('reports',{signal:controller.signal});const abortCheck=expect(cancelled).rejects.toMatchObject({name:'AbortError'});controller.abort();await abortCheck;
});
