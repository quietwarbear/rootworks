import { z } from 'zod';
export const CHECKS = {
  history: ['Historical claims checked against sources', 'Dates and regional context checked', 'Evidence and interpretation distinguished', 'Attribution and permission checked'],
  media: ['Creator, title and date checked', 'Work read or viewed and passages located', 'Fiction distinguished from historical evidence', 'Content notes and permissions checked'],
  plants: ['Names checked', 'History checked against sources', 'Regional and lineage links checked', 'Safety checked against current references', 'Attribution and permission checked'],
  lineage: ['Text checked against sources', 'Regional links checked', 'Attribution and permission checked'],
  regions: ['Description checked against sources', 'Map position and scope checked', 'Attribution and permission checked'],
};
const text = z.string().max(20000);
const list = z.array(z.string().max(2000)).max(100);
export const Record = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  title: z.string().trim().min(1).max(200),
  body: text.default(''), summary: text.default(''), botanicalName: text.default(''), otherNames: list.default([]),
  sources: list.default([]), safetySources: list.default([]),
  safety: z.object({ toxicity: text.default(''), interactions: text.default(''), pregnancy: text.default('') }).default({}),
  regions: list.default([]), lineage: list.default([]), credits: list.default([]),
  latitude: z.number().min(-90).max(90).default(34), longitude: z.number().min(-180).max(180).default(-85),
  reviewNotes: text.default(''), checks: list.default([]),
  status: z.enum(['draft', 'in_review', 'reviewed']).default('draft'),
}).strict();
export function validated(kind, input) {
  const data = Record.parse(input);
  if (!CHECKS[kind] || data.checks.some(x => !CHECKS[kind].includes(x))) throw new Error('Unknown review checklist item');
  if (data.status === 'reviewed') {
    if (CHECKS[kind].some(x => !data.checks.includes(x))) throw new Error('Complete every review check first');
    if (!data.body.trim() || !data.sources.some(x => x.trim())) throw new Error('Add the text and precise source citations first');
    if (kind === 'plants' && (!data.safetySources.some(x => x.trim()) || ['toxicity', 'interactions', 'pregnancy'].some(x => !data.safety[x]?.trim()))) throw new Error('Add all safety notes and their sources first');
  }
  return data;
}
