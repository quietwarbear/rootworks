const MINUTE=60000;
export function problem(status,now){
 if(!status||status.enabled!==true)return 'Automatic backups are unavailable or not configured.';
 const checked=Date.parse(status.lastCheckAt),success=Date.parse(status.lastSuccessAt);
 if(!Number.isFinite(checked)||now-checked>3*MINUTE||checked>now+MINUTE)return 'The backup scheduler has stopped reporting recent checks.';
 if(status.state==='retrying')return 'Automatic backup uploads or verification are failing.';
 if(!Number.isFinite(success)||now-success>26*60*MINUTE||success>now+MINUTE)return 'There is no verified backup within the last 26 hours.';
 if(status.pending&&now-success>10*MINUTE)return 'Saved edits are waiting for a verified backup.';
 return null;
}
async function getStatus(env,fetcher){
 try{const res=await fetcher(env.STATUS_URL,{headers:{Authorization:`Bearer ${env.MONITOR_TOKEN}`,'User-Agent':'Rootworks-Backup-Monitor/1.0','Accept':'application/json'},signal:AbortSignal.timeout(10000),redirect:'manual'});if(!res.ok){console.log(JSON.stringify({event:'backup_status_request_failed',httpStatus:res.status}));return null;}const text=await res.text();if(text.length>4096)throw new Error();return JSON.parse(text);}catch(error){console.log(JSON.stringify({event:'backup_status_unavailable',kind:error.name}));return null;}
}
export function message(type,reason,lastSuccessAt){
 const stamp=Number.isFinite(Date.parse(lastSuccessAt))?new Date(lastSuccessAt).toISOString():'not available';
 if(type==='test')return {subject:'[Rootworks] Backup alert test',text:'This is a test of Rootworks automatic backup alerts. No outage was simulated and no edits were changed. You will receive an alert if backup checks fail twice in a row, followed by a recovery email when verified backups resume.\n\nPrivate review: https://rootworkers.tech/editor'};
 return type==='recovery'?{subject:'[Rootworks] Automatic backups recovered',text:`Backup checks are healthy again. The most recent verified backup was ${stamp}.\n\nNothing was published. Private review: https://rootworkers.tech/editor`}:{subject:'[Rootworks] Automatic backups need attention',text:`${reason}\n\nThe independent monitor observed a problem on consecutive checks at least five minutes apart. Last verified backup: ${stamp}. New saved edits may not yet have a recoverable backup.\n\nIf the editor is available, use Download all saved entries and keep the file private while the issue is investigated. Existing backups have not been deleted by this monitor.\n\nPrivate review: https://rootworkers.tech/editor\nService dashboard: https://railway.com/project/43d086e9-b259-4ebd-abe1-93184f90c785\n\nNo draft content, credentials or backup files are included in this email.`};
}
export async function send(env,mail,id,fetcher){
 const response=await fetcher('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':id},body:JSON.stringify({from:env.ALERT_FROM,to:[env.ALERT_TO],...mail}),signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new Error(`Alert email request failed (${response.status})`);
 const data=await response.json();if(!data.id)throw new Error('Alert email confirmation missing');return data.id;
}
export async function check(env,{now=Date.now(),fetcher=fetch}={}){
 const old=await env.MONITOR_STATE.get('state','json')||{};
 const status=await getStatus(env,fetcher),reason=problem(status,now);
 const state={...old,lastCheckedAt:new Date(now).toISOString(),lastSuccessAt:status?.lastSuccessAt||old.lastSuccessAt||null};
 let sentId=null;
 if(reason){
  state.firstBadAt=old.firstBadAt??now;state.reason=reason;
  const due=now-state.firstBadAt>=5*MINUTE&&(!old.lastAlertAt||now-old.lastAlertAt>=24*60*MINUTE);
  if(due){
   const slot=Math.floor((now-state.firstBadAt)/(24*60*MINUTE));
   // Store the incident before sending; retries use the same message and idempotency key.
   state.pendingMail=old.pendingMail||{mail:message('alert',reason,state.lastSuccessAt),id:`rootworks-alert-${state.firstBadAt}-${slot}`};
   await env.MONITOR_STATE.put('state',JSON.stringify(state));
   sentId=await send(env,state.pendingMail.mail,state.pendingMail.id,fetcher);
   state.lastAlertAt=now;state.alerted=true;delete state.pendingMail;
  }
 }else{
  if(old.alerted||old.pendingMail){
   state.pendingRecovery=old.pendingRecovery||{mail:message('recovery',null,state.lastSuccessAt),id:`rootworks-recovered-${old.firstBadAt}`};
   await env.MONITOR_STATE.put('state',JSON.stringify(state));
   sentId=await send(env,state.pendingRecovery.mail,state.pendingRecovery.id,fetcher);
  }
  delete state.firstBadAt;delete state.reason;delete state.lastAlertAt;delete state.alerted;delete state.pendingMail;delete state.pendingRecovery;
 }
 await env.MONITOR_STATE.put('state',JSON.stringify(state));
 console.log(JSON.stringify({event:'backup_monitor_check',healthy:!reason,emailSent:Boolean(sentId)}));
 return {healthy:!reason,emailSent:Boolean(sentId),emailId:sentId};
}
async function authorized(request,secret){
 if(!secret)return false;const actual=request.headers.get('Authorization')||'';
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
 const expected=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode('Bearer '+secret));
 return crypto.subtle.verify('HMAC',key,expected,new TextEncoder().encode(actual));
}
export default {
 async scheduled(controller,env,ctx){ctx.waitUntil(check(env));},
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(!await authorized(request,env.MONITOR_TOKEN))return new Response('Unauthorized',{status:401});
  if(request.method==='GET'&&path==='/status')return Response.json(await env.MONITOR_STATE.get('state','json')||{}, {headers:{'Cache-Control':'no-store'}});
  if(request.method==='POST'&&path==='/check')return Response.json(await check(env));
  if(request.method==='POST'&&path==='/test')return Response.json({emailId:await send(env,message('test'),'rootworks-alert-setup-test-v1',fetch)});
  return new Response('Not found',{status:404});
 }
};
