import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEY, emptyEntry, loadEntries, mergeEntries, parseImport, saveEntries, toMarkdown, moveToTrash, restoreEntry } from '../journal.js';

describe('journal', () => {
  beforeEach(() => window.localStorage.clear());

  it('saves and loads from this browser', () => {
    const e = { ...emptyEntry(), title: 'Grandmother’s porch' };
    saveEntries([e]);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY))[0].title).toBe('Grandmother’s porch');
    expect(loadEntries()[0].id).toBe(e.id);
  });

  it('survives corrupt storage', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadEntries()).toEqual([]);
  });

  it('round-trips an export and drops unknown fields', () => {
    const e = { ...emptyEntry(), title: 'A', story: 'S', evil: '<script>' };
    const back = parseImport(JSON.stringify({ app: 'rootworks', version: 1, entries: [e] }));
    expect(back[0]).toMatchObject({ id: e.id, title: 'A', story: 'S' });
    expect(back[0].evil).toBeUndefined();
  });

  it('rejects files that are not exports', () => {
    expect(() => parseImport('{"hello":1}')).toThrow();
  });

  it('merges without duplicating', () => {
    const a = emptyEntry();
    const b = emptyEntry();
    expect(mergeEntries([a], [a, b])).toHaveLength(2);
  });

  it('deduplicates repeated IDs within the same backup', () => {
    const entry = emptyEntry();
    expect(mergeEntries([], [entry, entry])).toHaveLength(1);
  });

  it('rejects a null backup with a useful error', () => {
    expect(() => parseImport('null')).toThrow('not a Rootworks journal export');
  });

  it('round-trips deleted entries in a backup and restores all fields', () => {
    const original = { ...emptyEntry(), title: 'Keep me', story: 'Full story' };
    const deleted = moveToTrash([original], original.id);
    const imported = parseImport(JSON.stringify({entries: deleted}));
    expect(imported[0].deletedAt).toBeTruthy();
    expect(restoreEntry(imported, original.id)).toEqual([original]);
  });

  it('exports readable text', () => {
    const md = toMarkdown([{ ...emptyEntry(), title: 'T', taughtBy: 'Aunt Rose' }]);
    expect(md).toContain('## T');
    expect(md).toContain('**Who taught it:** Aunt Rose');
  });
});
