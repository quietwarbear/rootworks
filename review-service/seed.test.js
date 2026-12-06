import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from './store.js';
import {importPacket} from './seed.js';
test('bootstrap imports only private drafts and never overwrites reviewer changes',()=>{
 const store=createStore(':memory:');
 const packet={regions:[{slug:'test-region',title:'Test region',status:'reviewed'}],lineage:[{slug:'test-lineage',title:'Test lineage'}],plants:[{slug:'test-plant',title:'Test plant'}],history:[{slug:'test-history',title:'History'}],media:[{slug:'test-media',title:'Media'}]};
 assert.equal(importPacket(store,packet),5);
 for(const kind of ['regions','lineage','plants','history','media']){assert.equal(store.list(kind)[0].status,'draft');assert.deepEqual(store.publicList(kind),[]);}
 const current=store.get('plants','test-plant');
 store.save('plants',{...current,title:'Reviewer correction'},current.revision,'reviewer');
 assert.equal(importPacket(store,packet),0);
 assert.equal(store.get('plants','test-plant').title,'Reviewer correction');
 store.close();
});
