import { useCallback, useEffect, useState } from 'react';
import { SignIn, useAuth } from '@clerk/react';
import { reviewRequest } from '../lib/review-api.js';
import RegionMap from '../components/RegionMap.jsx';
import { download } from '../lib/journal.js';
const kinds={plants:'Plants',lineage:'Lineage notes',regions:'Regions'};
const blank=()=>({slug:'',title:'',body:'',summary:'',botanicalName:'',otherNames:[],sources:[],safetySources:[],safety:{toxicity:'',interactions:'',pregnancy:''},regions:[],lineage:[],credits:[],latitude:34,longitude:-85,reviewNotes:'',checks:[],status:'draft'});
function clean(record){const {revision,updatedAt,updatedBy,...data}=record;return {...blank(),...data};}
export function ReviewForm({kind,initial,checks,records,save,onClose}){
  const [data,setData]=useState(()=>clean(initial));
  const [base,setBase]=useState(initial);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const dirty=JSON.stringify(data)!==JSON.stringify(clean(base));
  const update=(key,value)=>{setData(d=>({...d,[key]:value}));setMessage('');};
  useEffect(()=>{if(!dirty)return;const warn=e=>{e.preventDefault();e.returnValue='';};const link=e=>{if(e.target.closest('a')&&!window.confirm('Leave with unsaved changes? Download your working copy or save first.'))e.preventDefault();};const signOut=e=>{if(!window.confirm('You have unsaved changes. Sign out and discard them?'))e.preventDefault();};window.addEventListener('rootworks:signout-request',signOut);window.addEventListener('beforeunload',warn);document.addEventListener('click',link,true);return()=>{window.removeEventListener('rootworks:signout-request',signOut);window.removeEventListener('beforeunload',warn);document.removeEventListener('click',link,true);};},[dirty]);
  const field=(key,label,multi=false)=> <label key={key}>{label}{multi?<textarea rows={key==='body'?12:4} value={data[key]} onChange={e=>update(key,e.target.value)}/>:<input value={data[key]} onChange={e=>update(key,e.target.value)} required={key==='title'}/>}</label>;
  const lines=(key,label)=><label>{label}<textarea rows={4} value={data[key].join('\n')} onChange={e=>update(key,e.target.value.split('\n'))}/><small>One citation or item per line. Include page numbers or direct source URLs where available.</small></label>;
  const choose=(key,label,items)=><fieldset><legend>{label}</legend>{items.map(item=><label className="check-row" key={item.slug}><input type="checkbox" checked={data[key].includes(item.slug)} onChange={e=>update(key,e.target.checked?[...data[key],item.slug]:data[key].filter(x=>x!==item.slug))}/>{item.title}</label>)}{!items.length&&<p>Add a region or note first.</p>}</fieldset>;
  const submit=async e=>{e.preventDefault();setBusy(true);setError('');try{const saved=await save(kind,data,base.revision||0);setBase(saved);setData(clean(saved));setMessage(saved.status==='draft'&&data.status==='reviewed'?'Saved privately. Content changed, so the review checklist has been reset.':'Saved privately. Nothing was published.');}catch(e){setError(e.message);}finally{setBusy(false);}};
  return <form className="entry-form review-form" onSubmit={submit}>
    <h2>{initial.revision?'Review':'New'} {kinds[kind].toLowerCase()}</h2>
    <p>Edits are sent to the private review service when you save. They are not stored in this browser. Save before leaving, or download a private working copy.</p>
    <label>Entry identifier<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} disabled={Boolean(base.revision)} value={data.slug} onChange={e=>update('slug',e.target.value)}/></label>
    {field('title','Title')}{field('summary','Short summary',true)}{field('body',kind==='plants'?'Historical account':'Text',true)}
    {kind==='plants'&&<>{field('botanicalName','Botanical name')}{lines('otherNames','Other names')}{['toxicity','interactions','pregnancy'].map(key=><label key={key}>Safety: {key}<textarea rows={3} value={data.safety[key]||''} onChange={e=>update('safety',{...data.safety,[key]:e.target.value})}/></label>)}{lines('safetySources','Safety sources')}</>}
    {lines('sources','Historical and regional sources')}{lines('credits','Credits approved for public attribution')}
    <p className="fine">Keep private consent documents outside public attribution. Describe permission questions in review notes; do not paste private addresses or document links into the entry text.</p>
    {kind!=='regions'&&choose('regions','Linked regions',records.regions)}{kind==='plants'&&choose('lineage','Linked lineage notes',records.lineage)}
    {kind==='regions'&&<><label>Reference latitude<input type="number" step="any" min="-90" max="90" value={data.latitude} onChange={e=>update('latitude',Number(e.target.value))}/></label><label>Reference longitude<input type="number" step="any" min="-180" max="180" value={data.longitude} onChange={e=>update('longitude',Number(e.target.value))}/></label><p className="fine">Approximate regional points only; do not enter private homes or sensitive gathering locations.</p></>}
    {field('reviewNotes','Private review notes',true)}
    <fieldset><legend>Review checklist</legend>{checks.map(check=><label className="check-row" key={check}><input type="checkbox" checked={data.checks.includes(check)} onChange={e=>update('checks',e.target.checked?[...data.checks,check]:data.checks.filter(x=>x!==check))}/>{check}</label>)}</fieldset>
    <label>Review status<select value={data.status} onChange={e=>update('status',e.target.value)}><option value="draft">Draft — private</option><option value="in_review">In review — private</option><option value="reviewed">Reviewed — still private</option></select></label>
    <p>Reviewing does not publish an entry. Publication is unavailable in this workspace.</p>
    {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
    <div className="toolbar"><button className="button" disabled={busy} type="submit">{busy?'Saving…':'Save privately'}</button><button type="button" onClick={()=>download(`rootworks-private-${data.slug||'draft'}.json`,JSON.stringify({kind,revision:base.revision||0,data},null,2),'application/json')}>Download working copy</button><button type="button" onClick={()=>{if(!dirty||window.confirm('Leave with unsaved changes?'))onClose();}}>Back to workspace</button></div>
  </form>;
}
export function ReviewWorkspace({call}){
  const [records,setRecords]=useState(null),[me,setMe]=useState(null),[error,setError]=useState(''),[tab,setTab]=useState('plants'),[editing,setEditing]=useState(null),[query,setQuery]=useState('');
  const load=useCallback(async()=>{setError('');try{const [me,plants,lineage,regions]=await Promise.all(['/editor/me','/editor/plants','/editor/lineage','/editor/regions'].map(path=>call(path)));setMe(me);setRecords({plants,lineage,regions});}catch(e){setRecords(null);setError(e.message);}},[call]);
  useEffect(()=>{load();const timer=setInterval(()=>call('/editor/me').then(setMe).catch(()=>{}),60000);return()=>clearInterval(timer);},[load,call]);
  const save=async(kind,data,revision)=>{const saved=await call(`/editor/${kind}/${data.slug}`,{method:'PUT',body:{revision,data}});setRecords(old=>({...old,[kind]:[...old[kind].filter(x=>x.slug!==saved.slug),saved]}));return saved;};
  const open=(kind,item)=>{setTab(kind);setEditing(item);};
  if(error)return <><p role="alert">{error}</p><button onClick={load}>Try again</button></>;
  if(!records)return <p role="status">Checking access and loading private entries…</p>;
  if(editing)return <ReviewForm key={`${tab}:${editing.slug}`} kind={tab} initial={editing} checks={me.checks[tab]} records={records} save={save} onClose={()=>setEditing(null)}/>;
  return <><p className="review-banner">Private review · {me.email} · Nothing saved here is automatically published.</p>
    <p role="status" className="fine">{me.backup?.enabled ? me.backup.state==='retrying' ? 'Automatic backup is retrying. Download a private copy of your saved entries in the meantime.' : `Automatic backups check for saved edits every minute. ${me.backup.lastSuccessAt ? 'Last verified copy: '+new Date(me.backup.lastSuccessAt).toLocaleString()+'.' : 'The first backup is being prepared.'}` : 'Automatic backup is not configured. Download a private copy of your saved entries.'}</p>
    <button onClick={()=>download(`rootworks-private-review-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(records,null,2),'application/json')}>Download all saved entries</button><p className="fine">Keep this private backup somewhere secure. It includes review notes and all saved drafts.</p>
    <div className="toolbar" aria-label="Review sections">{Object.entries(kinds).map(([kind,label])=><button aria-pressed={tab===kind} key={kind} onClick={()=>setTab(kind)}>{label} ({records[kind].length})</button>)}<button aria-pressed={tab==='map'} onClick={()=>setTab('map')}>Map preview</button></div>
    {tab==='map'?<RegionMap {...records} privateView onOpen={open}/>:<><label>Find an entry<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label><button onClick={()=>setEditing(blank())}>New {kinds[tab].toLowerCase()}</button><ul className="review-list">{records[tab].filter(x=>`${x.title} ${x.botanicalName}`.toLowerCase().includes(query.toLowerCase())).map(item=><li key={item.slug}><button onClick={()=>setEditing(item)}><strong>{item.title}</strong><span>{item.status.replace('_',' ')} · revision {item.revision}</span></button></li>)}</ul>{!records[tab].length&&<p>No entries yet. The owner can import the starter packet privately.</p>}</>}
  </>;
}
function SignedReview(){
  const {isLoaded,isSignedIn,getToken,sessionId}=useAuth();
  const call=useCallback(async(path,options)=>reviewRequest(path,{...options,token:await getToken()}),[getToken]);
  if(!isLoaded)return <p>Loading sign-in…</p>;
  if(!isSignedIn)return <SignIn routing="hash" forceRedirectUrl="/editor"/>;
  return <ReviewWorkspace key={sessionId} call={call}/>;
}
export default function Editor(){
  const [config,setConfig]=useState(null),[error,setError]=useState('');
  useEffect(()=>{const controller=new AbortController();reviewRequest('/auth/config',{signal:controller.signal}).then(setConfig).catch(e=>{if(e.name!=='AbortError')setError(e.message);});return()=>controller.abort();},[]);
  return <section><h1>Private library review</h1><p className="lede">Review plant entries, lineage notes, sources, safety notes, and the regional map before publication.</p>
    {error?<p role="alert">{error}</p>:!config?<p>Checking review availability…</p>:!config.enabled?<p>Private sign-in is not configured yet. Drafts remain inaccessible to public visitors.</p>:<SignedReview/>}
  </section>;
}
