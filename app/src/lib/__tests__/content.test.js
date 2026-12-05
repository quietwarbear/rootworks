import { describe, expect, it } from 'vitest';
import { buildPlants, buildLineage, searchPlants } from '../content.js';
import { parseFrontMatter, sections, slugify } from '../frontmatter.js';

const sample = `---
name: Test Root
other_names: [Field Root]
region: Test Region
sources:
  - type: publication
    citation: A cited book
safety:
  toxicity: Example note
---

## Traditional uses
First paragraph.

Second paragraph.

## Lineage
Where it comes from.
`;

describe('content parsing', () => {
  it('reads front matter and sections', () => {
    const { data, body } = parseFrontMatter(sample);
    expect(data.name).toBe('Test Root');
    const s = sections(body);
    expect(s['traditional uses']).toContain('Second paragraph.');
    expect(s.lineage).toBe('Where it comes from.');
  });

  it('skips templates and READMEs', () => {
    const plants = buildPlants({
      '../x/_TEMPLATE.md': sample,
      '../x/README.md': '# hi',
      '../x/test-root.md': sample,
    });
    expect(plants).toHaveLength(1);
    expect(plants[0].slug).toBe('test-root');
  });

  it('searches other names and region', () => {
    const plants = buildPlants({ '../x/a.md': sample });
    expect(searchPlants(plants, 'field')).toHaveLength(1);
    expect(searchPlants(plants, 'region')).toHaveLength(1);
    expect(searchPlants(plants, 'nothing')).toHaveLength(0);
  });

  it('tolerates broken YAML', () => {
    expect(parseFrontMatter('---\n: : bad\n  - [\n---\nbody').data).toEqual({});
  });

  it('slugifies accents', () => {
    expect(slugify('Pâquerette Root')).toBe('paquerette-root');
  });

  it('builds lineage notes', () => {
    const notes = buildLineage({ '../l/n.md': '---\ntitle: A Line\nregion: R\n---\nBody text.' });
    expect(notes[0]).toMatchObject({ title: 'A Line', region: 'R', body: 'Body text.' });
  });
});
