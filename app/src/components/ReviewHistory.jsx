import {useEffect,useRef,useState} from 'react';
import {clean} from '../lib/review-record.js';
const labels={title:'Title',summary:'Short summary',body:'Text',botanicalName:'Botanical name',otherNames:'Other names',sources:'Historical and regional sources',safetySources:'Safety sources',safety:'Safety notes',regions:'Linked regions',lineage:'Linked lineage notes',credits:'Public attribution',latitude:'Reference latitude',longitude:'Reference longitude',reviewNotes:'Private review notes',checks:'Review checklist',status:'Review status'};
const display=value=>Array.isArray(value)?value.join('\n')||'(empty)':value&&typeof value==='object'?Object.entries(value).map(([k,v])=>`${k}: ${v||'(empty)'}`).join('\n'):String(value??'')||'(empty)';
export function versionChanges(before,after){const a=clean(before||{}),b=clean(after);return Object.entries(labels).filter(([key])=>JSON.stringify(a[key])!==JSON.stringify(b[key])).map(([key,label])=>({key,label,before:display(a[key]),after:display(b[key])}));}
export default function ReviewHistory({kind,record,call,canRestore,onRestore}){
 const [versions,setVersions]=useState([]),[next,setNext]=useState(null),[selected,setSelected]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(false),[restoring,setRestoring]=useState(false);
 const requestId=useRef(0);
 const list=async(before)=>{setLoading(true);setError('');try{const result=await call(`/editor/${kind}/${record.slug}/history${before?`?before=${before}`:''}`);setVersions(old=>before?[...old,...result.versions]:result.versions);setNext(result.nextBefore);}catch(e){setError(e.message);}finally{setLoading(false);}};
 useEffect(()=>{void list();return()=>{requestId.current++;};},[kind,record.slug,record.revision]);
 const select=async(version)=>{const id=++requestId.current;setSelected(null);setError('');try{const result=await call(`/editor/${kind}/${record.slug}/history/${version}`);if(id===requestId.current)setSelected(result);}catch(e){if(id===requestId.current)setError(e.message);}};
 const restore=async()=>{
  if(!canRestore||restoring||!selected)return;
  if(!window.confirm(`Restore revision ${selected.record.revision} as a new private draft? The current version stays in history. Review checks will reset. Nothing will be published.`))return;
  setRestoring(true);setError('');try{await onRestore(selected.record.revision);}catch(e){setError(`${e.message} No earlier version was removed. Close history and reload the entry before trying again.`);}finally{setRestoring(false);}
 };
 const changes=selected?versionChanges(selected.previous,selected.record):[];
 return <section className="review-history" aria-label="Private version history"><h3>Private version history</h3><p>Every saved version stays private. Restoring creates a new draft and resets review checks; it never publishes or removes earlier versions.</p>
 {!canRestore&&<p>Wait for changes to save before restoring. Close history to resolve any save errors.</p>}
 {error&&<p role="alert">{error}</p>}{loading&&<p role="status">Loading saved versions…</p>}
 <button type="button" disabled={loading||restoring} onClick={()=>list()}>Refresh history</button>
 <ol>{versions.map(v=><li key={v.revision}><button type="button" disabled={restoring} aria-pressed={selected?.record.revision===v.revision} onClick={()=>select(v.revision)}>Revision {v.revision}{v.revision===record.revision?' · current':''} · {new Date(v.at).toLocaleString()} · {v.actor}</button></li>)}</ol>
 {next&&<button type="button" disabled={loading||restoring} onClick={()=>list(next)}>Load older versions</button>}
 {selected&&<><h4>Revision {selected.record.revision}: changes {selected.previous?`since revision ${selected.previous.revision}`:'in the first saved version'}</h4>{changes.length?changes.map(c=><section key={c.key}><h5>{c.label}</h5><div className="version-comparison"><div><strong>Before</strong><pre>{c.before}</pre></div><div><strong>This version</strong><pre>{c.after}</pre></div></div></section>):<p>No content fields changed in this save.</p>}
 <details><summary>Full saved entry</summary><pre>{JSON.stringify(clean(selected.record),null,2)}</pre></details>
 <p>Restoring replaces the current entry’s fields with this saved version. The current entry remains available in history.</p><button type="button" disabled={!canRestore||restoring||selected.record.revision===record.revision} onClick={restore}>{restoring?'Restoring privately…':`Restore revision ${selected.record.revision} as a private draft`}</button></>}
 </section>;
}
