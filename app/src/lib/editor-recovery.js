const PREFIX='rootworks:private-recovery:v1:';
const encode=bytes=>btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
const decode=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
export const recoveryId=(owner,kind,slug)=>PREFIX+encode(new TextEncoder().encode(owner))+':'+kind+':'+(slug||'new');
export async function recoveryKey(encoded){return crypto.subtle.importKey('raw',decode(encoded),'AES-GCM',false,['encrypt','decrypt']);}
export function createRecovery(key,id,storage=localStorage){
 // Serialize writes so an older encryption operation can never replace a newer edit.
 let queue=Promise.resolve();
 const enqueue=work=>{const next=queue.catch(()=>{}).then(work);queue=next;return next;};
 return {
  read:async()=>{const raw=storage.getItem(id);if(!raw)return null;const {iv,data}=JSON.parse(raw);const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv),additionalData:new TextEncoder().encode(id)},key,decode(data));return JSON.parse(new TextDecoder().decode(bytes));},
  write:value=>enqueue(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12));const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(id)},key,new TextEncoder().encode(JSON.stringify(value)));storage.setItem(id,JSON.stringify({iv:encode(iv),data:encode(new Uint8Array(bytes))}));}),
  clear:()=>enqueue(async()=>storage.removeItem(id)),
 };
}
