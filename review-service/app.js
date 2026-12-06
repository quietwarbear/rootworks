import { timingSafeEqual } from 'node:crypto';
import express from 'express';
import { CHECKS, validated } from './schema.js';
export function createApp({store, auth, publishableKey='', backupStatus=()=>({enabled:false}), monitorToken=''}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req,res,next)=>{
    res.set({'Cache-Control':'no-store, private','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'});
    const origin=req.headers.origin;
    if(origin && !auth.origins.includes(origin)) return res.status(403).json({error:'Origin not allowed'});
    if(origin) res.set({'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, PUT, OPTIONS'});
    if(req.method==='OPTIONS') return res.sendStatus(204);
    next();
  });
  app.get('/api/monitor/backup',(req,res)=>{
    const supplied=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+monitorToken);
    if(!monitorToken||supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return res.status(401).json({error:'Unauthorized'});
    res.json(backupStatus());
  });
  app.get('/api/health',(_,res)=>res.json({ok:true}));
  app.get('/api/auth/config',(_,res)=>res.json({enabled:auth.configured,publishableKey:auth.configured?publishableKey:''}));
  // Only the separate published snapshot table is public. There is intentionally no publication endpoint in this release.
  app.get('/api/public/:kind',(req,res)=>{
    if(!CHECKS[req.params.kind]) return res.sendStatus(404);
    res.json(store.publicList(req.params.kind));
  });
  app.get('/api/public/:kind/:slug',(req,res)=>{
    if(!CHECKS[req.params.kind]) return res.sendStatus(404);
    const item=store.publicList(req.params.kind).find(x=>x.slug===req.params.slug);
    item?res.json(item):res.status(404).json({error:'Not found'});
  });
  app.use('/api/editor',async(req,res,next)=>{
    try{req.reviewer=await auth.authenticate(req);next();}catch(e){res.status(e.status||401).json({error:e.message});}
  });
  app.use('/api/editor',express.json({limit:'256kb',strict:true}));
  app.get('/api/editor/recovery-key',(req,res)=>res.json({key:store.recoveryKey(req.reviewer.id||req.reviewer.email)}));
  app.get('/api/editor/me',(req,res)=>res.json({id:req.reviewer.id,email:req.reviewer.email,checks:CHECKS,canPublish:false,backup:backupStatus()}));
  app.get('/api/editor/:kind',(req,res)=>{
    if(!CHECKS[req.params.kind]) return res.sendStatus(404);
    res.json(store.list(req.params.kind));
  });
  app.get('/api/editor/:kind/:slug',(req,res)=>{
    if(!CHECKS[req.params.kind]) return res.sendStatus(404);
    const item=store.get(req.params.kind,req.params.slug);
    item?res.json(item):res.status(404).json({error:'Not found'});
  });
  app.put('/api/editor/:kind/:slug',(req,res,next)=>{
    try{
      const {kind,slug}=req.params;
      if(!CHECKS[kind]) return res.sendStatus(404);
      const {revision,data}=req.body||{};
      if(!Number.isSafeInteger(revision)||revision<0) return res.status(422).json({error:'A valid revision is required'});
      const parsed=validated(kind,data);
      if(parsed.slug!==slug) return res.status(422).json({error:'The entry identifier cannot change'});
      for(const region of parsed.regions) if(!store.get('regions',region)) return res.status(422).json({error:'Select an existing region'});
      for(const note of parsed.lineage) if(!store.get('lineage',note)) return res.status(422).json({error:'Select an existing lineage note'});
      // Any content edit after review invalidates prior checks. A second deliberate review is required.
      const old=store.get(kind,slug);
      const content=x=>JSON.stringify(Object.fromEntries(Object.entries(x).filter(([k])=>!['status','checks','reviewNotes','updatedAt','updatedBy','revision'].includes(k)).sort()));
      if(old?.status==='reviewed' && content(old)!==content(parsed)){parsed.status='draft';parsed.checks=[];}
      res.json(store.save(kind,parsed,revision,req.reviewer.email));
    }catch(e){next(e);}
  });
  app.use((_,res)=>res.status(404).json({error:'Not found'}));
  app.use((e,req,res,next)=>res.status(e.status||422).json({error:e.name==='ZodError'?'Check the required fields and field lengths.':e.message||'Unable to save'}));
  return app;
}
