import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Book from '../../pages/Book.jsx';
import ThemeSelect from '../../components/ThemeSelect.jsx';
import { emptyEntry, parseImport, STORAGE_KEY, DRAFT_KEY, toMarkdown } from '../journal.js';
import { metadataFor } from '../metadata.js';
let host, root;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.restoreAllMocks(); });
it('prints saved fields while excluding drafts and trash', () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([{ ...emptyEntry(), title: 'Saved memory', place: 'Oakland', period: '1960s', relation: 'Aunt', practice: 'Family practice', story: 'One\nTwo' }, { ...emptyEntry(), title: 'Deleted secret', deletedAt: '2026-12-05' }]));
  localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...emptyEntry(), title: 'Draft secret' }));
  const print = vi.spyOn(window, 'print').mockImplementation(() => {});
  act(() => root.render(<MemoryRouter><Book /></MemoryRouter>));
  const book = host.querySelector('.book-pages');
  for (const text of ['Saved memory', 'Oakland', '1960s', 'Aunt', 'Family practice', 'One\nTwo']) expect(book.textContent).toContain(text);
  expect(book.textContent).not.toContain('Deleted secret'); expect(book.textContent).not.toContain('Draft secret');
  act(() => host.querySelector('button').click()); expect(print).toHaveBeenCalledOnce();
  expect(metadataFor('/book').noindex).toBe(true);
});
it('theme selection still works when preference storage is blocked', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
  act(() => root.render(<ThemeSelect />));
  const select = host.querySelector('select');
  act(() => { select.value = 'dark'; select.dispatchEvent(new Event('change', { bubbles: true })); });
  expect(document.documentElement.dataset.theme).toBe('dark');
  act(() => { select.value = 'system'; select.dispatchEvent(new Event('change', { bubbles: true })); });
  expect(document.documentElement.dataset.theme).toBeUndefined();
});
it('keeps additional context through backup and text export', () => {
  const entry = {...emptyEntry(), title:'Memory', relation:'Uncle', place:'Home', period:'Around 1950'};
  const [copy] = parseImport(JSON.stringify({entries:[entry]}));
  expect(copy).toEqual(entry);
  expect(toMarkdown([copy])).toContain('Around 1950');
});
it('maps alternate text backups and refuses to silently drop audio', () => {
  const [entry] = parseImport(JSON.stringify({app:'rootworks',entries:[{id:'old', title:'Memory',taught_by:'Elder',when:'Summer 1965',place:'Home',relation:'Aunt',plant:'mint',story:'Words'}]}));
  expect(entry).toMatchObject({taughtBy:'Elder',period:'Summer 1965',place:'Home',relation:'Aunt',plants:'mint',date:''});
  expect(() => parseImport(JSON.stringify({entries:[{id:'voice',recordings:[{data:'https://example.com/audio'}]}]}))).toThrow('voice recordings');
});
