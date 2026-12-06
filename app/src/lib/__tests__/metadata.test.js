import { describe, expect, it } from 'vitest';
import { metadataFor, metadataTags, pageMetadata } from '../metadata.js';
describe('page metadata', () => {
  it('gives every main route its own title and canonical path', () => {
    const paths = Object.keys(pageMetadata);
    expect(new Set(paths.map(path => metadataFor(path).title)).size).toBe(paths.length);
    expect(metadataTags(metadataFor('/about/'))['og:url']).toBe('https://rootworkers.tech/about');
  });
  it('excludes journals and missing pages from indexing', () => {
    expect(metadataFor('/journal').noindex).toBe(true);
    expect(metadataFor('/missing').noindex).toBe(true);
  });
  it('supports sourced plant entries without exposing journal text', () => {
    expect(metadataFor('/library/example', [{slug:'example',name:'Example plant'}]).title).toBe('Example plant | Plant library | Rootworks');
    expect(metadataFor('/journal').title).toBe('Family keeping journal | Rootworks');
  });
});
