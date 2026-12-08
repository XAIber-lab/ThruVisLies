// Light/dark theme toggle, remembered in the browser when storage is available.

import { emit } from '../events.js';
import { $ } from './dom.js';

const STORAGE_KEY = 'thruvislies-theme';

function readSaved() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}

function save(value) {
  try { localStorage.setItem(STORAGE_KEY, value); } catch { /* storage unavailable */ }
}

export function initTheme() {
  const btn = $('btn-theme');
  const apply = light => {
    document.body.classList.toggle('light', light);
    btn.textContent = light ? '☀ Light' : '☾ Dark';
  };
  apply(readSaved() === 'light');

  btn.addEventListener('click', () => {
    const light = !document.body.classList.contains('light');
    apply(light);
    save(light ? 'light' : 'dark');
    emit('theme:change');
  });
}
