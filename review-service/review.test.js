import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from './store.js';
import { createApp } from './app.js';
import { makeAuth } from './auth.js';
import { validated, CHECKS } from './schema.js';
const record=(status='draft')=>validated('plants',{slug:'private-test',title:'Secret draft sentinel',body:'Historical notes',sources:['Exact historical citation'],safetySources:['Exact safety citation'],safety:{toxicity:'Needs review',interactions:'Needs review',pregnancy:'Needs review'},status,checks:status==='reviewed'?CHECKS.plants:[]});
async function setup(t,extra={}){const store=createStore(':memory:');const auth={configured:true,origins:['https://rootworkers.tech'],authenticate:async req=>{if(req.headers.authorization!=='Bearer allowed')throw Object.assign(new Error('Unauthorized'),{status:401});return {email:'reviewer@example.test'};}};const server=createApp({store,auth,...extra}).listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));t.after(()=>{server.close();store.close();});return {store,request:async(path,options={})=>fetch(`http://127.0.0.1:${server.address().port}/api${path}`,options)};}
test('draft, in-review and reviewed entries never appear through public lists, direct URLs or query overrides',async t=>{const {store,request}=await setup(t);for(const status of ['draft','in_review','reviewed']){store.save('plants',{...record(status),slug:status.replace('_','-')},0,'seed');}for(const path of ['/public/plants','/public/plants?status=draft','/public/lineage','/public/regions']){const r=await request(path);assert.deepEqual(await r.json(),[]);assert.match(r.headers.get('cache-control'),/no-store/);}for(const path of ['/public/plants/draft','/public/plants/reviewed','/plants','/plants/private-test','/editor/plants','/editor/plants/draft','/editor/regions','/editor/lineage','/editor/me']){const r=await request(path);assert.ok([401,404].includes(r.status));assert.doesNotMatch(await r.text(),/Secret draft sentinel/);}});
test('reviewer saves privately; stale edits conflict and cannot publish or delete',async t=>{const {request}=await setup(t);const put=(revision,data)=>request('/editor/plants/private-test',{method:'PUT',headers:{Authorization:'Bearer allowed','Content-Type':'application/json'},body:JSON.stringify({revision,data})});let r=await put(0,record());assert.equal(r.status,200);assert.equal((await r.json()).revision,1);assert.equal((await put(0,record())).status,409);r=await put(1,record('reviewed'));assert.equal((await r.json()).status,'reviewed');r=await put(2,{...record('reviewed'),body:'Revised historical text'});const changed=await r.json();assert.equal(changed.status,'draft');assert.deepEqual(changed.checks,[]);assert.deepEqual(await (await request('/public/plants')).json(),[]);assert.equal((await put(3,{...record(),status:'published'})).status,422);for(const method of ['DELETE','POST'])assert.equal((await request('/editor/plants/private-test',{method,headers:{Authorization:'Bearer allowed'}})).status,404);assert.equal((await request('/editor/plants/private-test',{headers:{Authorization:'Bearer allowed'}})).status,200);});
test('review checks, safety sources, references and origins are enforced',async t=>{const {request}=await setup(t);assert.throws(()=>validated('plants',{...record('reviewed'),safetySources:[]}));assert.throws(()=>validated('lineage',{slug:'note',title:'Note',status:'reviewed'}));assert.equal((await request('/public/plants',{headers:{Origin:'https://untrusted.example'}})).status,403);const r=await request('/editor/plants/private-test',{method:'PUT',headers:{Authorization:'Bearer allowed','Content-Type':'application/json'},body:JSON.stringify({revision:0,data:{...record(),regions:['unknown']}})});assert.equal(r.status,422);});
test('saved revisions survive a database reopen',()=>{const dir=mkdtempSync(join(tmpdir(),'rootworks-'));try{let store=createStore(join(dir,'review.sqlite'));store.save('plants',record(),0,'reviewer');store.close();store=createStore(join(dir,'review.sqlite'));assert.equal(store.get('plants','private-test').revision,1);assert.deepEqual(store.publicList('plants'),[]);store.close();}finally{rmSync(dir,{recursive:true});}});
const env={CLERK_SECRET_KEY:'test',CLERK_PUBLISHABLE_KEY:'test',CLERK_ISSUER:'https://auth.example.test',ALLOWED_ORIGINS:'https://rootworkers.tech',REVIEWER_EMAILS:'shy@ubuntu-village.org'};
const claims={iss:env.CLERK_ISSUER,azp:env.ALLOWED_ORIGINS,sub:'user1',sid:'session1'};
function authFor({tokenClaims=claims,status='active',email='shy@ubuntu-village.org',verification='verified',banned=false}={}){return makeAuth(env,{verify:async()=>tokenClaims,client:{sessions:{getSession:async()=>({status,userId:'user1'})},users:{getUser:async()=>({banned,primaryEmailAddressId:'email1',emailAddresses:[{id:'email1',emailAddress:email,verification:{status:verification}}]})}}});}
test('auth requires configured credentials, exact issuer/party, active session and verified allowlisted email',async()=>{const req={headers:{authorization:'Bearer token'}};assert.equal((await authFor().authenticate(req)).email,'shy@ubuntu-village.org');for(const options of [{tokenClaims:{...claims,iss:'https://other.example'}},{tokenClaims:{...claims,azp:'https://other.example'}},{tokenClaims:{...claims,sts:'pending'}},{status:'revoked'},{email:'other@ubuntu-village.org'},{verification:'unverified'},{banned:true}])await assert.rejects(()=>authFor(options).authenticate(req));await assert.rejects(()=>makeAuth({}).authenticate(req),{status:503});await assert.rejects(()=>authFor().authenticate({headers:{}}),{status:401});});

test('monitor token reads backup health only and cannot read or change drafts',async t=>{const health={enabled:true,state:'active',lastCheckAt:'2026-12-06T00:00:00Z',pending:false};const {store,request}=await setup(t,{monitorToken:'monitor-only',backupStatus:()=>health});store.save('plants',record(),0,'seed');assert.equal((await request('/monitor/backup')).status,401);assert.equal((await request('/monitor/backup',{headers:{Authorization:'Bearer wrong'}})).status,401);const headers={Authorization:'Bearer monitor-only'};const r=await request('/monitor/backup',{headers});assert.deepEqual(await r.json(),health);assert.match(r.headers.get('cache-control'),/no-store/);assert.equal((await request('/editor/plants',{headers})).status,401);assert.equal((await request('/monitor/backup',{headers,method:'POST'})).status,404);});

test('recovery keys require reviewer access, remain stable, are scoped per user and trigger backups',async t=>{
 const {store,request}=await setup(t);assert.equal((await request('/editor/recovery-key')).status,401);assert.equal((await request('/editor/recovery-key',{headers:{Authorization:'Bearer monitor-only'}})).status,401);
 const before=store.revision(),headers={Authorization:'Bearer allowed'};const response=await request('/editor/recovery-key',{headers});assert.match(response.headers.get('cache-control'),/no-store/);const {key}=await response.json();assert.equal(Buffer.from(key,'base64').length,32);assert.equal(store.revision(),before+1);assert.equal((await(await request('/editor/recovery-key',{headers})).json()).key,key);assert.equal(store.revision(),before+1);assert.notEqual(store.recoveryKey('different-user'),key);
});

test('private history compares saved versions and restores as a new draft with optimistic concurrency',async t=>{
 const {store,request}=await setup(t),headers={Authorization:'Bearer allowed','Content-Type':'application/json'};
 const first=store.save('plants',record('reviewed'),0,'first-reviewer');store.save('plants',{...record(),body:'Newer text'},1,'second-reviewer');
 for(const path of ['/editor/plants/private-test/history','/editor/plants/private-test/history/1'])assert.equal((await request(path)).status,401);
 const list=await request('/editor/plants/private-test/history',{headers});assert.match(list.headers.get('cache-control'),/no-store/);assert.deepEqual((await list.json()).versions.map(x=>x.revision),[2,1]);
 const detail=await(await request('/editor/plants/private-test/history/2',{headers})).json();assert.equal(detail.record.body,'Newer text');assert.equal(detail.previous.body,first.body);
 const restore=(revision,version)=>request('/editor/plants/private-test/restore',{method:'POST',headers,body:JSON.stringify({revision,version,data:{status:'published'}})});
 assert.equal((await restore(1,1)).status,409);assert.equal((await restore(2,999)).status,404);const response=await restore(2,1);assert.equal(response.status,200);const saved=await response.json();assert.equal(saved.revision,3);assert.equal(saved.body,first.body);assert.equal(saved.status,'draft');assert.deepEqual(saved.checks,[]);assert.equal(saved.updatedBy,'reviewer@example.test');assert.equal(store.version('plants','private-test',2).body,'Newer text');assert.equal(store.version('plants','private-test',1).status,'reviewed');assert.deepEqual(store.publicList('plants'),[]);
 assert.equal((await request('/editor/plants/private-test/restore',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:3,version:1})})).status,401);
 assert.equal((await request('/editor/lineage/private-test/history/1',{headers})).status,404);
 for(const kind of ['lineage','regions','history','media']){const data=validated(kind,{slug:'note',title:'Private note',body:'Original'});store.save(kind,data,0,'seed');store.save(kind,{...data,body:'Changed'},1,'seed');const r=await request(`/editor/${kind}/note/restore`,{method:'POST',headers,body:JSON.stringify({revision:2,version:1})});assert.equal(r.status,200);assert.equal((await r.json()).body,'Original');assert.deepEqual(store.publicList(kind),[]);}
});
test('history pagination does not omit or duplicate older revisions',async t=>{
 const {store,request}=await setup(t);for(let i=0;i<53;i++)store.save('plants',{...record(),body:String(i)},i,'reviewer');const headers={Authorization:'Bearer allowed'};const first=await(await request('/editor/plants/private-test/history',{headers})).json();assert.equal(first.versions.length,50);const second=await(await request(`/editor/plants/private-test/history?before=${first.nextBefore}`,{headers})).json();assert.deepEqual(second.versions.map(x=>x.revision),[3,2,1]);assert.equal(second.nextBefore,null);
});


test('history and media drafts require private access and complete review checks without publishing',async t=>{
 const {request}=await setup(t),headers={Authorization:'Bearer allowed','Content-Type':'application/json'};
 for(const kind of ['history','media']){
  const data=validated(kind,{slug:'private-essay',title:'Private essay sentinel',body:'Sourced draft',sources:['Reference']});
  const put=(revision,data)=>request(`/editor/${kind}/private-essay`,{method:'PUT',headers,body:JSON.stringify({revision,data})});
  assert.equal((await put(0,data)).status,200);
  assert.equal((await request(`/editor/${kind}`)).status,401);
  assert.equal((await request(`/editor/${kind}/private-essay/history`)).status,401);
  assert.equal((await put(1,{...data,status:'reviewed'})).status,422);
  assert.equal((await put(1,{...data,status:'reviewed',checks:CHECKS[kind]})).status,200);
  assert.deepEqual(await(await request(`/public/${kind}`)).json(),[]);
  assert.equal((await request(`/public/${kind}/private-essay`)).status,404);
  assert.equal((await put(2,{...data,status:'published'})).status,422);
 }
});
