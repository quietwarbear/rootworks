import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Journal from '../../pages/Journal.jsx';
import { emptyEntry, STORAGE_KEY } from '../journal.js';

let host, root;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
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
  act(() => root.render(<Journal />));
  click('Edit');
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota exceeded'); });
  act(() => host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(host.querySelector('[role="status"]').textContent).toContain('Not saved to this device');
  expect(host.querySelector('[role="alert"]')).not.toBeNull();
  expect([...host.querySelectorAll('button')].find(b => b.textContent === 'Export backup').disabled).toBe(false);
});
it('does not write storage just by visiting and disables edit while drafting', () => {
  const write = vi.spyOn(Storage.prototype, 'setItem');
  act(() => root.render(<Journal />));
  expect(write.mock.calls.some(([key]) => key === STORAGE_KEY)).toBe(false);
  click('New entry');
  expect([...host.querySelectorAll('button')].find(b => b.textContent === 'Edit').disabled).toBe(true);
});
