import YAML from 'yaml';

// Split a Markdown file into YAML front matter and body.
export function parseFrontMatter(raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!match) return { data: {}, body: raw };
  let data = {};
  try {
    data = YAML.parse(match[1]) || {};
  } catch {
    data = {};
  }
  return { data, body: match[2] };
}

// Split a Markdown body into sections keyed by their "## Heading".
export function sections(body) {
  const out = {};
  let current = '_intro';
  out[current] = [];
  for (const line of body.split(/\r?\n/)) {
    const h = /^##\s+(.+?)\s*$/.exec(line);
    if (h) {
      current = h[1].trim().toLowerCase();
      out[current] = [];
    } else {
      out[current].push(line);
    }
  }
  return Object.fromEntries(
    Object.entries(out)
      .map(([k, v]) => [k, v.join('\n').trim()])
      .filter(([, v]) => v),
  );
}

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
