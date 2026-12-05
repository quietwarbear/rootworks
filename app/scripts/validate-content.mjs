// Every library entry needs a name, at least one cited source and a safety note.
// Every lineage note needs a title and at least one cited source.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontMatter } from '../src/lib/frontmatter.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../content');
const entryFiles = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !f.startsWith('_') && f.toLowerCase() !== 'readme.md')
    : [];
const cited = (sources) => Array.isArray(sources) && sources.some((s) => s && (typeof s === 'string' ? s.trim() : String(s.citation || '').trim()));

const problems = [];
for (const f of entryFiles(path.join(root, 'plants'))) {
  const { data } = parseFrontMatter(fs.readFileSync(path.join(root, 'plants', f), 'utf8'));
  if (!String(data.name || '').trim()) problems.push(`plants/${f}: missing name`);
  if (!cited(data.sources)) problems.push(`plants/${f}: needs at least one source with a citation`);
  const s = data.safety || {};
  if (!['toxicity', 'interactions', 'pregnancy'].some((k) => String(s[k] || '').trim()))
    problems.push(`plants/${f}: needs a safety note (toxicity, interactions or pregnancy)`);
}
for (const f of entryFiles(path.join(root, 'lineage'))) {
  const { data } = parseFrontMatter(fs.readFileSync(path.join(root, 'lineage', f), 'utf8'));
  if (!String(data.title || '').trim()) problems.push(`lineage/${f}: missing title`);
  if (!cited(data.sources)) problems.push(`lineage/${f}: needs at least one source with a citation`);
}

if (problems.length) {
  console.log('Content problems (see docs/content-rules.md):\n' + problems.join('\n'));
  process.exit(1);
}
console.log('Content OK.');
