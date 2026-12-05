import { parseFrontMatter, sections, slugify } from './frontmatter.js';

// Files starting with "_" (like _TEMPLATE.md) and README.md are not entries.
const isEntry = (path) => {
  const file = path.split('/').pop();
  return !file.startsWith('_') && file.toLowerCase() !== 'readme.md';
};

export function buildPlants(files) {
  return Object.entries(files)
    .filter(([path]) => isEntry(path))
    .map(([path, raw]) => {
      const { data, body } = parseFrontMatter(raw);
      const file = path.split('/').pop().replace(/\.md$/, '');
      return {
        slug: slugify(data.name || file),
        name: data.name || file,
        otherNames: data.other_names || [],
        botanicalName: data.botanical_name || '',
        region: data.region || '',
        lineage: data.lineage || '',
        sources: data.sources || [],
        safety: data.safety || {},
        sections: sections(body),
      };
    })
    .filter((p) => p.name)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function buildLineage(files) {
  return Object.entries(files)
    .filter(([path]) => isEntry(path))
    .map(([path, raw]) => {
      const { data, body } = parseFrontMatter(raw);
      const file = path.split('/').pop().replace(/\.md$/, '');
      return {
        slug: slugify(data.title || file),
        title: data.title || file,
        region: data.region || '',
        keepers: data.keepers || [],
        sources: data.sources || [],
        body: body.trim(),
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function searchPlants(plants, query) {
  const q = query.trim().toLowerCase();
  if (!q) return plants;
  return plants.filter((p) =>
    [p.name, p.botanicalName, p.region, p.lineage, ...p.otherNames]
      .join(' ')
      .toLowerCase()
      .includes(q),
  );
}

const plantFiles = import.meta.glob('../../../content/plants/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const lineageFiles = import.meta.glob('../../../content/lineage/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

export const plants = buildPlants(plantFiles);
export const lineage = buildLineage(lineageFiles);
