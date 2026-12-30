// node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import MDMIX from '../mdmix.js';

const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
const { lire, hauteur } = MDMIX;
const cells = (line, info) => lire(line, info).pistes[0].notes.map(n => [n.s, n.c, n.d]);

test('letters climb the white keys from A2, capitals are a semitone higher', () => {
  assert.deepEqual(['a', 'b', 'c', 'h', 'j', 'o', 'v', 'z'].map(hauteur), [45, 47, 48, 57, 60, 69, 81, 88]);
  assert.equal(hauteur('C'), 49); assert.equal(hauteur('E'), hauteur('f'));
});
test('a space is a rest, a hyphen holds, a bar takes no time', () => {
  assert.deepEqual(cells('20|a-- b   |c-------|'), [['a', 0, 3], ['b', 4, 1], ['c', 8, 8]]);
  assert.deepEqual(cells('20|a ------|'), [['a', 0, 1]]);
  assert.deepEqual(cells('20|a—b     |'), [['a', 0, 3], ['b', 3, 1]]);
});
test('tempo: 120 by default, from 30 to 300', () => {
  assert.deepEqual(['', '126', '5', '999', '90 studio'].map(i => lire('20|a', i).tempo), [120, 126, 30, 300, 90]);
  assert.equal(lire('```md|mix 140\n20|a\n```').tempo, 140);
});
test('studio is a word of its own', () => {
  assert.ok(lire('00|a', '90 autoplay studio').studio); assert.ok(!lire('00|a', '90 studios').studio);
});
test('volume: digits hold, < and > slide, 7 is normal', () => {
  const v = lire('20|aaaaaaaa|aaaaaaaa|\n  |2<<<<<<<|<<<<<<<9|').pistes[0].v;
  assert.equal(v(0), 2); assert.equal(v(15), 9); assert.equal(v(8) - v(7), v(4) - v(3)); assert.equal(v(7), 5);
  assert.equal(lire('  |0       |\n20|aaaaaaaa|').pistes[0].v(3), 0);
  assert.equal(lire('20|aaaaaaaa|\n  |>>>>>>>>|').pistes[0].v(8), 0);
});
test('mistakes are named, the rest still plays', () => {
  const m = lire('20|aaaa|aaaaaaaa|\n80|b-tsb-ts|b-tsbbts|\nzz|aaaaaaaa|');
  assert.deepEqual(m.avis.map(a => [a.genre, a.ligne]).sort(), [['instrument', 3], ['mesure', 1]]);
  assert.equal(m.pistes.length, 2); assert.equal(m.L, 16);
});
test('every example is correct, and is the same in index.html', () => {
  const page = read('index.html').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  for (const f of readdirSync(new URL('examples/', root))) {
    const [, info, text] = /```mdmix ([^\n]*)\n([\s\S]*?)\n```/.exec(read('examples/' + f)), m = lire(text, info);
    assert.deepEqual(m.avis, [], f); assert.ok(page.includes(text), f + ' in index.html');
    assert.equal(new Set(m.pistes.map(p => p.mes.length)).size, 1, f + ': same number of bars everywhere');
    execFileSync(process.execPath, [new URL('check.mjs', root).pathname, new URL('examples/' + f, root).pathname]);
  }
});
test('MIDI export: one track each, a muted one left out', () => {
  const m = lire('20|a-c-|\n80|b-t-|', '126'), tracks = u => u[10] << 8 | u[11], text = u => String.fromCharCode(...u);
  const all = MDMIX.midi(m, new Set(), 'Cellar');
  assert.match(text(all), /^MThd/); assert.ok(text(all).includes('Cellar')); assert.equal(tracks(all), 3); assert.equal(tracks(MDMIX.midi(m, new Set([1]))), 2);
});
test('every recording named by an instrument is there, with its licence', () => {
  for (const f of readdirSync(new URL('mdmix-sons/', root)).filter(f => f.endsWith('.js')))
    assert.match(read('mdmix-sons/' + f).slice(0, 400), /Source : .*CC0|Source : .*CC BY 4\.0/, f);
  for (const { banque } of MDMIX.INSTRUMENTS) if (banque && banque !== 'cuivres') assert.ok(existsSync(new URL(`mdmix-sons/${banque}.js`, root)), banque);
});
