import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { plants } from '../lib/content.js';
import { metadataFor, metadataTags, SITE_URL } from '../lib/metadata.js';

export default function PageMetadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = metadataFor(pathname, plants);
    document.title = meta.title;
    for (const [name, content] of Object.entries(metadataTags(meta))) {
      const attr = name.startsWith('og:') ? 'property' : 'name';
      let tag = document.head.querySelector(`meta[${attr}="${name}"]`);
      if (!tag) { tag = document.createElement('meta'); tag.setAttribute(attr, name); document.head.append(tag); }
      tag.content = content;
    }
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
    canonical.href = SITE_URL + meta.path;
  }, [pathname]);
  return null;
}
