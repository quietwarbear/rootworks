// Writes a separate restored database. Never replaces the live database.
import { writeFile, unlink } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { backupStorage, decryptBackup, PREFIX } from './backup.js';
const [objectKey,destination]=process.argv.slice(2);
if(!objectKey?.startsWith(PREFIX)||!destination)throw new Error('Usage: node restore-backup.js <backup-object-key> <new-sqlite-path>');
const storage=backupStorage(process.env);if(!storage)throw new Error('Configure backup environment variables first');
const bytes=decryptBackup(await storage.get(objectKey),storage.key);
await writeFile(destination,bytes,{flag:'wx',mode:0o600});
let db;
try{db=new DatabaseSync(destination,{readOnly:true});if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw new Error('Integrity check failed');const records=db.prepare('SELECT COUNT(*) AS count FROM records').get().count;const history=db.prepare('SELECT COUNT(*) AS count FROM history').get().count;console.log(JSON.stringify({restored:true,records,revisions:history,liveDatabaseReplaced:false}));}
catch(e){db?.close();db=null;await unlink(destination);throw e;}
finally{db?.close();}
