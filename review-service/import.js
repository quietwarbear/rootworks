// The packet must never enter the public frontend build.
import { readFileSync } from 'node:fs';
import { createStore } from './store.js';
import { importPacket } from './seed.js';
if(!process.env.REVIEW_DB_PATH||!process.argv[2]) throw new Error('Set REVIEW_DB_PATH and provide a private JSON packet path');
const store=createStore(process.env.REVIEW_DB_PATH);
try {console.log(`Imported ${importPacket(store,JSON.parse(readFileSync(process.argv[2],'utf8')))} new private drafts. Existing records were preserved. Nothing published.`);} finally {store.close();}
