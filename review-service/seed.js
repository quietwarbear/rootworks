import { validated } from './schema.js';
export function importPacket(store, packet) {
  const rows=['regions','lineage','plants','history','media'].flatMap(kind=>(packet[kind]||[]).map(data=>({kind,data:validated(kind,{...data,status:'draft',checks:[]})})));
  let added=0;
  for(const {kind,data} of rows) if(!store.get(kind,data.slug)){store.save(kind,data,0,'initial import');added++;}
  return added;
}
