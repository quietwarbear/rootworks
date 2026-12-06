import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import ReviewHistory,{versionChanges} from '../../components/ReviewHistory.jsx';
import {ReviewForm} from '../../pages/Editor.jsx';
let root,host;
const record={slug:'note',title:'Note',body:'New text',revision:2};
const old={...record,body:'Earlier text',reviewNotes:'Private notes',revision:1};
const call=vi.fn(async path=>path.endsWith('/history')?{versions:[{revision:2,actor:'Reviewer',at:'2026-12-06'},{revision:1,actor:'Reviewer',at:'2026-12-05'}],nextBefore:null}:{record:old,previous:null});
const click=async text=>act(async()=>[...host.querySelectorAll('button')].find(x=>x.textContent.startsWith(text)).click());
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.append(host);root=createRoot(host);vi.spyOn(window,'confirm').mockReturnValue(true);});
afterEach(()=>{act(()=>root.unmount());host.remove();vi.restoreAllMocks();});
it('compares sources, private notes, map coordinates and checklists while ignoring audit metadata',()=>{
 const changes=versionChanges({...old,latitude:34},{...old,latitude:35,sources:['New citation'],reviewNotes:'Changed',checks:['Checked'],updatedAt:'later',revision:9});expect(changes.map(c=>c.key)).toEqual(['sources','latitude','reviewNotes','checks']);
});
it('shows saved changes and confirms restore as a private new revision',async()=>{
 const restore=vi.fn().mockResolvedValue();await act(async()=>root.render(<ReviewHistory kind="lineage" record={record} call={call} canRestore onRestore={restore}/>));await click('Revision 1');expect(host.textContent).toContain('Earlier text');expect(host.textContent).toContain('Private notes');await click('Restore revision');expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Nothing will be published'));expect(restore).toHaveBeenCalledWith(1);
});
it('prevents restoring while unsaved changes exist and allows cancellation',async()=>{
 const restore=vi.fn();await act(async()=>root.render(<ReviewHistory kind="lineage" record={record} call={call} canRestore={false} onRestore={restore}/>));await click('Revision 1');expect([...host.querySelectorAll('button')].find(x=>x.textContent.startsWith('Restore revision')).disabled).toBe(true);expect(restore).not.toHaveBeenCalled();await act(async()=>root.render(<ReviewHistory kind="lineage" record={record} call={call} canRestore onRestore={restore}/>));window.confirm.mockReturnValue(false);await click('Restore revision');expect(restore).not.toHaveBeenCalled();
});
it('history opens without saving or changing the entry and locks fields during comparison',async()=>{
 const save=vi.fn();await act(async()=>root.render(<ReviewForm kind="lineage" initial={record} checks={[]} records={{regions:[]}} save={save} call={call} onRestore={vi.fn()} onClose={()=>{}}/>));await click('View version history');expect(host.querySelector('.editor-fields').disabled).toBe(true);expect(save).not.toHaveBeenCalled();await click('Close version history');expect(host.querySelector('.editor-fields').disabled).toBe(false);
});
