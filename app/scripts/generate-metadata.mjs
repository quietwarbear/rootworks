import { isPublished } from './public-content.mjs';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { pageMetadata, metadataFor, metadataTags, SITE_URL } from '../src/lib/metadata.js';
import { parseFrontMatter, slugify } from '../src/lib/frontmatter.js';
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const plants = [];
for (const filename of await readdir('../content/plants')) {
  if (!filename.endsWith('.md') || filename.startsWith('_') || filename.toLowerCase() === 'readme.md') continue;
  const { data } = parseFrontMatter(await readFile(`../content/plants/${filename}`, 'utf8'));
  if (!isPublished(data)) continue;
  plants.push({ name: data.name || filename.slice(0, -3), slug: slugify(data.name || filename.slice(0, -3)) });
}
const template = (await readFile('dist/index.html', 'utf8')).replace(/<title>.*?<\/title>/s, '').replace(/<meta name="description"[^>]*>/, '');
const paths = [...Object.keys(pageMetadata), ...plants.map(plant => `/library/${plant.slug}`)];
for (const path of paths) {
  const meta = metadataFor(path, plants);
  const tags = Object.entries(metadataTags(meta)).map(([name, content]) => `<meta ${name.startsWith('og:') ? 'property' : 'name'}="${name}" content="${escape(content)}" />`).join('\n');
  const html = template.replace('</head>', `<title>${escape(meta.title)}</title>\n${tags}\n<link rel="canonical" href="${escape(SITE_URL + path)}" />\n</head>`);
  const dir = path === '/' ? 'dist' : `dist${path}`;
  await mkdir(dir, { recursive: true });
  await writeFile(`${dir}/index.html`, html);
}
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.filter(path => !metadataFor(path, plants).noindex).map(path => `<url><loc>${escape(SITE_URL + path)}</loc></url>`).join('')}</urlset>`);
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
