import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createStore} from './store.js';
import {validated} from './schema.js';
import {createBackups,encryptBackup,decryptBackup,expiredKeys,PREFIX} from './backup.js';
test('encrypted backups reject tampering and wrong keys',()=>{const key=randomBytes(32),plain=Buffer.from('private reviewer notes');const encrypted=encryptBackup(plain,key);assert.equal(encrypted.includes(plain),false);assert.deepEqual(decryptBackup(encrypted,key),plain);assert.throws(()=>decryptBackup(encrypted,randomBytes(32)));encrypted[encrypted.length-1]^=1;assert.throws(()=>decryptBackup(encrypted,key));});
test('backup retries failed uploads, skips unchanged data, captures edits and restores all history privately',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'rw-test-'));const store=createStore(join(dir,'source.sqlite'));const objects=new Map();let fail=true,date=new Date('2026-12-06T00:00:00Z');
 const storage={key:randomBytes(32),put:async(k,v)=>{if(fail)throw new Error('offline');objects.set(k,v);},get:async k=>objects.get(k),list:async()=>[...objects.keys()].map(Key=>({Key})),remove:async k=>objects.delete(k)};
 const backups=createBackups({store,storage,now:()=>date,log:()=>{}});
 try{
 store.save('plants',validated('plants',{slug:'test',title:'Before',reviewNotes:'Private review note'}),0,'reviewer');
 await backups.run();assert.equal(backups.status().state,'retrying');assert.equal(backups.status().pending,true);
 fail=false;await backups.run();assert.equal(backups.status().state,'active');assert.equal(backups.status().pending,false);assert.equal(objects.size,1);
 await backups.run();assert.equal(objects.size,1);
 store.save('plants',validated('plants',{slug:'test',title:'Shy correction',reviewNotes:'Private updated note'}),1,'reviewer');
 date=new Date('2026-12-06T00:01:00Z');assert.equal(backups.status().pending,true);await backups.run();assert.equal(objects.size,2);
 const latest=[...objects.keys()].sort().at(-1),restoredPath=join(dir,'restore.sqlite');await writeFile(restoredPath,decryptBackup(objects.get(latest),storage.key));
 const db=new DatabaseSync(restoredPath,{readOnly:true});assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(JSON.parse(db.prepare('SELECT data FROM records').get().data).title,'Shy correction');assert.equal(db.prepare('SELECT COUNT(*) AS n FROM history').get().n,2);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM published').get().n,0);db.close();
 date=new Date('2026-12-07T00:01:00Z');await backups.run();assert.equal(objects.size,3);
 }finally{store.close();await rm(dir,{recursive:true,force:true});}
});
test('retention preserves newest 100, daily recovery points, and unrelated objects',()=>{
 const now=new Date('2026-12-06T23:59:00Z');const items=Array.from({length:120},(_,i)=>({Key:PREFIX+`2026-12-06T00-${String(i).padStart(3,'0')}-00Z-abcdef.rwbackup`}));
 const daily=PREFIX+'2026-12-01T00-00-00Z-abcdef.rwbackup',old=PREFIX+'2026-01-01T00-00-00Z-abcdef.rwbackup';items.push({Key:daily},{Key:old},{Key:'unrelated-file'});
 const expired=expiredKeys(items,now);assert.equal(expired.length,21);assert.ok(expired.includes(old));assert.ok(!expired.includes(daily));assert.ok(!expired.includes('unrelated-file'));assert.ok(!expired.includes(items[119].Key));
});
test('an unreadable remote copy is never reported successful or used to prune backups',async()=>{
 const store=createStore(':memory:');let deleted=false;
 const storage={key:randomBytes(32),put:async()=>{},get:async()=>Buffer.from('corrupted'),list:async()=>{throw new Error('must not prune');},remove:async()=>{deleted=true;}};
 const backups=createBackups({store,storage,log:()=>{}});
 try{await backups.run();assert.equal(backups.status().state,'retrying');assert.equal(backups.status().lastSuccessAt,null);assert.equal(deleted,false);}finally{store.close();}
});
test('idle backup checks refresh the scheduler heartbeat without another upload',async()=>{
 const store=createStore(':memory:');let time=new Date('2026-12-06T00:00:00Z'),uploads=0,payload;
 const storage={key:randomBytes(32),put:async(k,v)=>{uploads++;payload=v;},get:async()=>payload,list:async()=>[],remove:async()=>{}};
 const backups=createBackups({store,storage,now:()=>time,log:()=>{}});
 try{await backups.run();const success=backups.status().lastSuccessAt;time=new Date('2026-12-06T00:01:00Z');await backups.run();assert.equal(uploads,1);assert.equal(backups.status().lastCheckAt,time.toISOString());assert.equal(backups.status().lastSuccessAt,success);}finally{store.close();}
});
