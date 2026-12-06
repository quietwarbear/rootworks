export const SITE_URL = 'https://rootworkers.tech';
export const pageMetadata = {
  '/': { title: 'Rootworks — Learn it. Keep it. Pass it on.', description: 'Keep Black American plant knowledge, family memories, and cultural lineage. Begin your own family journal with Rootworks.' },
  '/editor': { title: 'Private library review | Rootworks', description: 'Sign in to review Rootworks draft content privately.', noindex: true },
  '/map': { title: 'Places and lineage | Rootworks', description: 'Explore published regional notes and their connections to the plant library.' },
  '/library': { title: 'Plant & root library | Rootworks', description: 'Explore plant names, documented traditional uses as history, cultural lineage, sources, and safety notes.' },
  '/history': { title: 'History of rootwork | Rootworks', description: 'Historical context and a movies and literature section are being prepared for review. Draft essays remain private.' },
  '/lineage': { title: 'Lineage notes | Rootworks', description: 'Learn about the families, communities, and places that carried Black American plant knowledge.' },
  '/journal': { title: 'Family keeping journal | Rootworks', description: 'Record family memories in a journal stored in your browser, with draft recovery, export, and entry restoration.', noindex: true },
  '/book': { title: 'Your family book | Rootworks', description: 'Print a keepsake from your saved family journal entries on this device.', noindex: true },
  '/privacy': { title: 'Journal privacy | Rootworks', description: 'How Rootworks stores your journal, recovery drafts, backups, and appearance preference in your browser.' },
  '/contact': { title: 'Contact & corrections | Rootworks', description: 'Contact the Ubuntu Markets team for Rootworks support and content corrections, or suggest improvements through our public project tracker.' },
  '/about': { title: 'About Rootworks | Our approach', description: 'Learn how Rootworks credits cultural knowledge, documents sources, and helps families preserve their own stories.' },
};
export function metadataFor(pathname, plants = []) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path.startsWith('/editor/')) return {...pageMetadata['/editor'], path:'/editor'};
  if (pageMetadata[path]) return { ...pageMetadata[path], path };
  const plant = plants.find(item => path === `/library/${item.slug}`);
  if (plant) return { title: `${plant.name} | Plant library | Rootworks`, description: `Read about ${plant.name}: documented traditional uses as history, cultural lineage, sources, and safety notes.`, path };
  return { title: 'Page not found | Rootworks', description: 'This page could not be found. Explore the Rootworks library or begin a family journal.', path, noindex: true };
}
export function metadataTags(meta) {
  return { description: meta.description, robots: meta.noindex ? 'noindex, follow' : 'index, follow', 'og:title': meta.title, 'og:description': meta.description, 'og:type': 'website', 'og:site_name': 'Rootworks', 'og:url': SITE_URL + meta.path, 'twitter:card': 'summary', 'twitter:title': meta.title, 'twitter:description': meta.description };
}
