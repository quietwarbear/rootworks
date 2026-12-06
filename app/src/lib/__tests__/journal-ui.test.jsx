import { MemoryRouter } from 'react-router-dom';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Journal from '../../pages/Journal.jsx';
import { emptyEntry, STORAGE_KEY, saveDraft, loadDraft } from '../journal.js';

let host, root;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  saveDraft(null);
  localStorage.setItem(STORAGE_KEY, JSON.stringify([{ ...emptyEntry(), title: 'Family memory' }]));
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});
function click(label) {
  const button = [...host.querySelectorAll('button')].find(b => b.textContent === label);
  act(() => button.click());
}
it('reports a failed write instead of promising the entry was saved', () => {
  act(() => root.render(<MemoryRouter><Journal /></MemoryRouter>));
  click('Edit');
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota exceeded'); });
  act(() => host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(host.querySelector('[role="status"]').textContent).toContain('Not saved to this device');
  expect(host.querySelector('[role="alert"]')).not.toBeNull();
  expect([...host.querySelectorAll('button')].find(b => b.textContent === 'Export backup').disabled).toBe(false);
});
it('does not write storage just by visiting and disables edit while drafting', () => {
  const write = vi.spyOn(Storage.prototype, 'setItem');
  act(() => root.render(<MemoryRouter><Journal /></MemoryRouter>));
  expect(write.mock.calls.some(([key]) => key === STORAGE_KEY)).toBe(false);
  click('New entry');
  expect([...host.querySelectorAll('button')].find(b => b.textContent === 'Edit').disabled).toBe(true);
});

it('recovers a draft after unmounting and remounting the journal', () => {
  act(() => root.render(<MemoryRouter><Journal /></MemoryRouter>));
  click('Edit');
  expect(loadDraft().title).toBe('Family memory');
  act(() => root.unmount());
  root = createRoot(host);
  act(() => root.render(<MemoryRouter><Journal /></MemoryRouter>));
  expect(host.querySelector('input').value).toBe(''); // hidden file input
  expect(host.querySelector('input[type="text"]').value).toBe('Family memory');
  act(() => host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(loadDraft()).toBeNull();
});
it('keeps deleted entries across reload and restores their contents', () => {
  act(() => root.render(<MemoryRouter><Journal /></MemoryRouter>));
  click('Move to trash');
  expect(host.querySelector('ol.entries')).toBeNull();
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY))[0].deletedAt).toBeTruthy();
  act(() => root.unmount());
  root = createRoot(host);
  act(() => root.render(<MemoryRouter><Journal /></MemoryRouter>));
  click('Restore Family memory');
  expect(host.querySelector('ol.entries').textContent).toContain('Family memory');
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY))[0].deletedAt).toBeUndefined();
});
it('requires explicit confirmation before discarding a recovered draft', () => {
  saveDraft({ ...emptyEntry(), title: 'Unfinished memory' });
  act(() => root.render(<MemoryRouter><Journal /></MemoryRouter>));
  click('Discard draft');
  expect(loadDraft().title).toBe('Unfinished memory');
  click('Yes, discard draft');
  expect(loadDraft()).toBeNull();
  expect(host.querySelector('form')).toBeNull();
});
