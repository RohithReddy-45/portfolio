import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';

const source = stripTypeScriptTypes(readFileSync(new URL('../src/scripts/interactions.ts', import.meta.url), 'utf8')).replace(/export \{\};?/, '');

for (const reduced of [false, true]) {
  test(`project filters and clipboard, reduced motion: ${reduced}`, async () => {
    const element = (dataset = {}) => ({
      dataset, attrs: {}, events: {}, hidden: false, animations: [],
      addEventListener(type, handler) { this.events[type] = handler; },
      setAttribute(key, value) { this.attrs[key] = value; },
      getAttribute(key) { return this.attrs[key]; },
      getAnimations() { return []; },
      animate(frames, options) { this.animations.push({ frames, options }); return { cancel() {} }; },
    });
    const buttons = ['all', 'web', 'backend', 'mobile'].map(filter => {
      const button = element({ filter });
      button.textContent = filter;
      button.attrs['aria-pressed'] = String(filter === 'all');
      return button;
    });
    const rows = ['web backend mobile', 'web backend', 'mobile'].map(platforms => element({ platforms }));
    const ids = Object.fromEntries(['copy-email', 'copy-status', 'project-count', 'filter-status', 'replay-intro'].map(id => [id, element()]));
    ids['copy-email'].dataset.email = 'hello@example.com';
    const letters = [element(), element()];
    let copied;
    let clipboardBlocked = false;
    const media = { matches: reduced, addEventListener() {} };
    vm.runInNewContext(source, {
      document: {
        getElementById: id => ids[id],
        querySelector: () => null,
        querySelectorAll: selector => selector === '[data-filter]' ? buttons : selector === '.project' ? rows : letters,
      },
      window: { matchMedia: () => media },
      navigator: { clipboard: { writeText: async value => { if (clipboardBlocked) throw Error('blocked'); copied = value; } } },
      setTimeout: () => 1, clearTimeout() {}, cancelAnimationFrame() {},
    });
    buttons[3].events.click({ detail: 1 });
    assert.deepEqual(rows.map(row => row.hidden), [false, true, false]);
    assert.equal(ids['project-count'].textContent, '2');
    assert.equal(buttons[3].attrs['aria-pressed'], 'true');
    assert.equal(rows[0].animations.length, reduced ? 0 : 1);
    buttons[2].events.click({ detail: 0 });
    assert.deepEqual(rows.map(row => row.hidden), [false, false, true]);
    assert.equal(rows[1].animations.length, 0, 'keyboard filtering stays instant');
    buttons[0].events.click({ detail: 0 });
    assert.ok(rows.every(row => !row.hidden));
    assert.equal(ids['project-count'].textContent, '3');
    await ids['copy-email'].events.click();
    assert.equal(copied, 'hello@example.com');
    assert.equal(ids['copy-status'].textContent, 'Copied!');
    clipboardBlocked = true;
    await ids['copy-email'].events.click();
    assert.equal(ids['copy-status'].textContent, 'Select the address to copy.');
  });
}
