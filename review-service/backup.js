import { randomBytes, randomUUID, createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsV2Command, DeleteObjectCommand } from '@aws-sdk/client-s3';
const HEADER=Buffer.from('RWBACKUP1');
export const PREFIX='rootworks/v1/';
export function encryptionKey(value){const key=Buffer.from(value||'','base64');if(key.length!==32)throw new Error('Backup encryption key must be 32 bytes');return key;}
export function encryptBackup(bytes,key){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(HEADER);const body=Buffer.concat([cipher.update(gzipSync(bytes)),cipher.final()]);return Buffer.concat([HEADER,iv,cipher.getAuthTag(),body]);}
export function decryptBackup(bytes,key){if(!bytes.subarray(0,9).equals(HEADER))throw new Error('Invalid backup format');const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(9,21));decipher.setAAD(HEADER);decipher.setAuthTag(bytes.subarray(21,37));return gunzipSync(Buffer.concat([decipher.update(bytes.subarray(37)),decipher.final()]));}
export function backupStorage(env){
 const required=['BACKUP_ENDPOINT','BACKUP_BUCKET','BACKUP_ACCESS_KEY_ID','BACKUP_SECRET_ACCESS_KEY','BACKUP_ENCRYPTION_KEY'];
 if(required.some(k=>!env[k]))return null;
 const key=encryptionKey(env.BACKUP_ENCRYPTION_KEY);
 const client=new S3Client({endpoint:env.BACKUP_ENDPOINT,region:env.BACKUP_REGION||'auto',forcePathStyle:true,credentials:{accessKeyId:env.BACKUP_ACCESS_KEY_ID,secretAccessKey:env.BACKUP_SECRET_ACCESS_KEY},maxAttempts:3,requestHandler:{requestTimeout:30000,connectionTimeout:10000}});
 const Bucket=env.BACKUP_BUCKET;
 return {key,
  put:async(Key,Body)=>client.send(new PutObjectCommand({Bucket,Key,Body,ContentType:'application/octet-stream'})),
  get:async Key=>Buffer.from(await (await client.send(new GetObjectCommand({Bucket,Key}))).Body.transformToByteArray()),
  list:async()=>{let items=[],token;do{const page=await client.send(new ListObjectsV2Command({Bucket,Prefix:PREFIX,ContinuationToken:token}));items.push(...(page.Contents||[]));token=page.IsTruncated?page.NextContinuationToken:undefined;}while(token);return items;},
  remove:async Key=>client.send(new DeleteObjectCommand({Bucket,Key})),
 };
}
export function expiredKeys(items,now=new Date()){
 const rows=items.filter(x=>/^rootworks\/v1\/\d{4}-\d{2}-\d{2}T[\d-]+Z-[a-f0-9]+\.rwbackup$/.test(x.Key)).sort((a,b)=>b.Key.localeCompare(a.Key));
 const keep=new Set(rows.slice(0,100).map(x=>x.Key)),days=new Set();const cutoff=new Date(now.getTime()-30*86400000).toISOString().slice(0,10);
 for(const row of rows){const day=row.Key.slice(PREFIX.length,PREFIX.length+10);if(day>=cutoff&&!days.has(day)){keep.add(row.Key);days.add(day);}}
 return rows.filter(x=>!keep.has(x.Key)).map(x=>x.Key);
}
export function createBackups({store,storage,now=()=>new Date(),log=console.log}){
 let running=false,lastRevision=-1,lastDay='',lastSuccessAt=null,lastError=false,lastCheckAt=null;
 const status=()=>({enabled:Boolean(storage),state:!storage?'not_configured':lastError?'retrying':lastSuccessAt?'active':'starting',lastSuccessAt,lastCheckAt,pending:store.revision()!==lastRevision,intervalSeconds:60});
 async function run(){
  if(!storage||running)return;const date=now(),revision=store.revision();lastCheckAt=date.toISOString();
  if(revision===lastRevision&&date.toISOString().slice(0,10)===lastDay)return;
  running=true;let dir;
  try{
   dir=await mkdtemp(join(tmpdir(),'rootworks-backup-'));const path=join(dir,'review.sqlite');await store.snapshot(path);
   const bytes=await readFile(path),payload=encryptBackup(bytes,storage.key);
   const objectKey=PREFIX+date.toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().replace(/-/g,'')+'.rwbackup';
   await storage.put(objectKey,payload);
   const restored=decryptBackup(await storage.get(objectKey),storage.key);
   if(!createHash('sha256').update(bytes).digest().equals(createHash('sha256').update(restored).digest()))throw new Error('Backup verification failed');
   lastRevision=revision;lastDay=date.toISOString().slice(0,10);lastSuccessAt=now().toISOString();lastError=false;
   log(`Private backup verified at ${lastSuccessAt}`);
   try{for(const key of expiredKeys(await storage.list(),date))await storage.remove(key);}catch{log('Private backup retention cleanup failed; copies retained.');}
  }catch{lastError=true;log('Private backup failed; retrying on the next scheduled check.');}
  finally{try{if(dir)await rm(dir,{recursive:true,force:true});}catch{log('Temporary backup file cleanup failed.');}running=false;}
 }
 return {run,status,start(){void run();const timer=setInterval(()=>void run(),60000);timer.unref();return()=>clearInterval(timer);}};
}
