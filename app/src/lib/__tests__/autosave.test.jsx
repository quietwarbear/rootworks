import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {webcrypto} from 'node:crypto';
import {usePrivateAutosave} from '../use-private-autosave.js';
import {clean} from '../review-record.js';
import {recoveryKey,recoveryId,createRecovery} from '../editor-recovery.js';
let root,host,state;
const initial={...clean({slug:'note',title:'Original'}),revision:1};
const recovered=()=>({read:vi.fn().mockResolvedValue(null),write:vi.fn().mockResolvedValue(),clear:vi.fn().mockResolvedValue()});
function Harness(props){state=usePrivateAutosave(props);return null;}
async function mount(props={}){await act(async()=>root.render(<Harness kind="lineage" initial={initial} recovery={recovered()} {...props}/>));}
const tick=async(ms)=>act(async()=>vi.advanceTimersByTimeAsync(ms));
const change=async(text)=>act(async()=>state.change({...state.data,body:text}));
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;vi.useFakeTimers();host=document.createElement('div');root=createRoot(host);});
afterEach(()=>{act(()=>root.unmount());vi.useRealTimers();vi.unstubAllGlobals();});
it('autosaves after a pause, preserves newer typing and saves it with the acknowledged revision',async()=>{
 let finish;const save=vi.fn().mockImplementationOnce(()=>new Promise(r=>finish=r)).mockImplementation(async(k,data,revision)=>({...data,revision:revision+1}));
 const recovery=recovered();await mount({save,recovery});await change('First');await tick(500);expect(save).not.toHaveBeenCalled();await tick(500);expect(state.busy).toBe(true);
 await change('Second');await act(async()=>finish({...initial,body:'First',revision:2}));expect(state.data.body).toBe('Second');expect(state.dirty).toBe(true);await tick(1000);
 expect(save.mock.calls[1][2]).toBe(2);expect(state.base.body).toBe('Second');expect(state.dirty).toBe(false);expect(recovery.clear).toHaveBeenCalled();
});
it('retains local recovery while offline and retries without more typing',async()=>{
 const save=vi.fn().mockRejectedValueOnce(new Error('Offline')).mockImplementation(async(k,data)=>({...data,revision:2}));const recovery=recovered();await mount({save,recovery});await change('Unfinished');expect(state.localState).toBe('protected');await tick(1000);expect(state.error).toBe('Offline');await tick(5000);expect(state.dirty).toBe(false);expect(save).toHaveBeenCalledTimes(2);
});
it('recovers unfinished text but pauses on a newer server revision',async()=>{
 const recovery=recovered();recovery.read.mockResolvedValue({data:{...clean(initial),body:'Recovered'},base:initial});const save=vi.fn();await mount({initial:{...initial,revision:2},save,recovery});expect(state.data.body).toBe('Recovered');expect(state.conflict).toBe(true);await tick(15000);expect(save).not.toHaveBeenCalled();
});
it('never retries a conflict automatically and keeps the working copy',async()=>{
 const save=vi.fn().mockRejectedValue(Object.assign(new Error('Conflict'),{status:409}));await mount({save});await change('Mine');await tick(1000);await tick(15000);expect(save).toHaveBeenCalledTimes(1);expect(state.data.body).toBe('Mine');expect(state.conflict).toBe(true);
});
it('locks editing and preserves unreadable recovery instead of overwriting it',async()=>{
 const recovery=recovered();recovery.read.mockRejectedValue(new Error('Unreadable'));const save=vi.fn();await mount({recovery,save});expect(state.ready).toBe(false);expect(state.error).toContain('preserved');await tick(5000);expect(save).not.toHaveBeenCalled();expect(recovery.write).not.toHaveBeenCalled();expect(recovery.clear).not.toHaveBeenCalled();
});
it('reports unavailable browser storage without claiming a recovery copy exists',async()=>{
 const recovery=recovered();recovery.write.mockRejectedValue(new Error('Quota'));await mount({recovery,save:vi.fn()});await change('Text');expect(state.localState).toBe('failed');expect(state.dirty).toBe(true);
});
it('reconciles a successful create whose response was lost before the page closed',async()=>{
 const data=clean({slug:'new-note',title:'New note',body:'Saved'}),server={...data,revision:1};const recovery=recovered();recovery.read.mockResolvedValue({data,base:clean({})});const save=vi.fn();await mount({initial:clean({}),recovery,save,loadLatest:vi.fn().mockResolvedValue(server)});expect(state.base.revision).toBe(1);expect(state.dirty).toBe(false);expect(recovery.clear).toHaveBeenCalled();await tick(2000);expect(save).not.toHaveBeenCalled();
});
it('encrypts ordered recovery writes, binds them to the account and rejects another key',async()=>{
 vi.useRealTimers();vi.stubGlobal('crypto',webcrypto);const key=await recoveryKey(Buffer.alloc(32,1).toString('base64'));const wrong=await recoveryKey(Buffer.alloc(32,2).toString('base64'));const id=recoveryId('reviewer','lineage','note');const storage=new Map();storage.getItem=k=>storage.get(k);storage.setItem=(k,v)=>storage.set(k,v);storage.removeItem=k=>storage.delete(k);
 const recovery=createRecovery(key,id,storage);await Promise.all([recovery.write({body:'Earlier confidential text'}),recovery.write({body:'Latest confidential text'})]);expect(storage.get(id)).not.toContain('confidential');expect(await recovery.read()).toEqual({body:'Latest confidential text'});await expect(createRecovery(wrong,id,storage).read()).rejects.toThrow();const other=recoveryId('different-reviewer','lineage','note');storage.set(other,storage.get(id));await expect(createRecovery(key,other,storage).read()).rejects.toThrow();await recovery.clear();expect(await recovery.read()).toBe(null);
});
