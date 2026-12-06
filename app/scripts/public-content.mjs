import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import YAML from 'yaml';
import { parseFrontMatter } from '../src/lib/frontmatter.js';
export const isPublished = data => data.status === 'published' && typeof data.approved_by === 'string' && data.approved_by.trim() && typeof data.published_at === 'string' && Number.isFinite(Date.parse(data.published_at));
export function publicFiles(root,kind){
  const output={};
  for(const filename of readdirSync(resolve(root,'content',kind))){
    if(!filename.endsWith('.md')||filename.startsWith('_')||filename.toLowerCase()==='readme.md')continue;
    const {data,body}=parseFrontMatter(readFileSync(resolve(root,'content',kind,filename),'utf8'));
    if(!isPublished(data))continue;
    const keys=['name','title','other_names','botanical_name','region','lineage','sources','safety','keepers'];
    const safe=Object.fromEntries(keys.filter(key=>data[key]!==undefined).map(key=>[key,data[key]]));
    output[filename]=`---\n${YAML.stringify(safe)}---\n${body}`;
  }
  return output;
}
export function publicContentPlugin(root){return {name:'rootworks-published-content',resolveId(id){if(id==='virtual:rootworks-public-content')return '\0'+id;},load(id){if(id==='\0virtual:rootworks-public-content')return `export default ${JSON.stringify({plants:publicFiles(root,'plants'),lineage:publicFiles(root,'lineage')})}`;}};}
