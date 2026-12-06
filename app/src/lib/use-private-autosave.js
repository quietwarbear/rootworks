import { useEffect, useRef, useState } from 'react';
import { clean } from './review-record.js';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const mergeAcknowledgment=(current,sent,saved)=>Object.fromEntries(Object.keys(saved).map(k=>[k,same(current[k],sent[k])?saved[k]:current[k]]));
export function usePrivateAutosave({kind,initial,save,loadLatest,recovery}){
 const [data,setData]=useState(()=>clean(initial)),[base,setBase]=useState(initial);
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[conflict,setConflict]=useState(false),[localState,setLocalState]=useState('ready'),[latest,setLatest]=useState(null);
 const current=useRef(data),savedBase=useRef(initial),active=useRef(true),initialized=useRef(false),inFlight=useRef(false),stopped=useRef(false),version=useRef(0),lastEdit=useRef(0),dirtySince=useRef(0),retryAt=useRef(0),blockedVersion=useRef(-1),failures=useRef(0),persistSequence=useRef(0);
 const callbacks=useRef({save,loadLatest});callbacks.current={save,loadLatest};
 const dirty=!same(data,clean(base));
 const persist=(value=current.current,server=savedBase.current)=>{
  const sequence=++persistSequence.current;
  if(!recovery){setLocalState('unavailable');return;}
  setLocalState('saving');
  const work=same(value,clean(server))?recovery.clear():recovery.write({data:value,base:server});
  work.then(()=>{if(active.current&&sequence===persistSequence.current)setLocalState(same(current.current,clean(savedBase.current))?'ready':'protected');}).catch(()=>{if(active.current&&sequence===persistSequence.current)setLocalState('failed');});
 };
 const change=next=>{
  current.current=next;version.current++;lastEdit.current=Date.now();if(!dirtySince.current)dirtySince.current=lastEdit.current;
  blockedVersion.current=-1;retryAt.current=0;setData(next);setError('');persist(next);
 };
 const attempt=async(manual=false)=>{
  if(!initialized.current||!active.current||inFlight.current||stopped.current)return;
  const sent=current.current,server=savedBase.current;
  if(same(sent,clean(server))){dirtySince.current=0;return;}
  if(!sent.title.trim()||!(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).test(sent.slug))return;
  if(!manual&&(Date.now()<retryAt.current||blockedVersion.current===version.current))return;
  inFlight.current=true;setBusy(true);setError('');
  try{
   const saved=await callbacks.current.save(kind,sent,server.revision||0);
   // Always acknowledge the server revision, but never replace typing made during the request.
   savedBase.current=saved;
   const merged=mergeAcknowledgment(current.current,sent,clean(saved));current.current=merged;
   failures.current=0;retryAt.current=0;dirtySince.current=same(merged,clean(saved))?0:Date.now();
   if(active.current){setBase(saved);setData(merged);if(saved.status==='draft'&&sent.status==='reviewed')setNotice('The content changed, so its review checklist was reset. It is still private.');persist(merged,saved);}
   // If the form closed while saving, retain the encrypted working copy for reconciliation on reopening.
  }catch(e){
   if(active.current){setError(e.message||'Autosave could not reach the server.');
    if(e.status===409){stopped.current=true;setConflict(true);}
    else if(e.status>=400&&e.status<500&&e.status!==429)blockedVersion.current=version.current;
    else{failures.current++;retryAt.current=Date.now()+Math.min(60000,5000*2**(failures.current-1));}
   }
  }finally{inFlight.current=false;if(active.current)setBusy(false);}
 };
 const attemptRef=useRef(attempt);attemptRef.current=attempt;
 useEffect(()=>{
  active.current=true;let cancelled=false,failed=false;
  (async()=>{
   try{
    const copy=await recovery?.read();if(cancelled)return;
    if(copy?.data&&copy?.base){
     let server=initial;
     if(!initial.revision&&copy.data.slug&&callbacks.current.loadLatest){try{server=await callbacks.current.loadLatest(kind,copy.data.slug)||initial;}catch(e){if(e.status!==404)throw e;}}
     if(cancelled)return;
     if(same(copy.data,clean(server))){savedBase.current=server;current.current=clean(server);setBase(server);setData(clean(server));await recovery.clear();}
     else{savedBase.current=copy.base;current.current=copy.data;setBase(copy.base);setData(copy.data);setLocalState('protected');setNotice('Recovered your unfinished private changes from this browser.');dirtySince.current=Date.now();lastEdit.current=Date.now();
      if((copy.base.revision||0)!==(server.revision||0)){stopped.current=true;setConflict(true);setLatest(server);setError('A newer version was saved elsewhere. Compare the versions before continuing.');}
     }
    }
   }catch{failed=true;if(!cancelled){setError('The recovery copy could not be opened. Your browser copy has been preserved. Reconnect and reload this page to try again; editing is paused to protect it.');setLocalState('failed');stopped.current=true;}}
   finally{if(!cancelled){initialized.current=!failed;setReady(!failed);}}
  })();
  const timer=setInterval(()=>{if(Date.now()-lastEdit.current>=1000||Date.now()-dirtySince.current>=5000)void attemptRef.current();},500);
  const online=()=>{retryAt.current=0;void attemptRef.current();};window.addEventListener('online',online);
  return()=>{cancelled=true;active.current=false;clearInterval(timer);window.removeEventListener('online',online);};
 },[recovery]);
 const compare=async()=>{try{setLatest(await callbacks.current.loadLatest(kind,current.current.slug));}catch(e){setError(e.message);}};
 const resolve=useSaved=>{
  if(!latest)return;
  if(!window.confirm(useSaved?'Discard this working copy and use the saved entry?':'Replace the saved entry with all fields in your working copy?'))return;
  savedBase.current=latest;setBase(latest);stopped.current=false;setConflict(false);setError('');blockedVersion.current=-1;
  if(useSaved){current.current=clean(latest);setData(current.current);}dirtySince.current=Date.now();persist(current.current,latest);setLatest(null);
 };
 return {data,base,dirty,ready,busy,error,notice,conflict,localState,latest,change,saveNow:()=>attempt(true),compare,resolve};
}
