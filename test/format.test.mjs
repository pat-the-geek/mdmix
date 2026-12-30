// node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { inflateRawSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
test('the page for AI assistants and the skill hold the same rules, and their codes exist', () => {
  const rules = f => /<!-- rules -->\n([\s\S]*?)<!-- \/rules -->/.exec(read(f))[1], ai = rules('AI.md');
  assert.equal(ai, rules('skills/mdmix/SKILL.md'));
  const letters = [...ai.matchAll(/`([a-z])` ([A-G])(\d)/g)].map(m => [m[1], { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[2]] + 12 * (+m[3] + 1)]);
  assert.equal(letters.length, 26); for (const [l, midi] of letters) assert.equal(hauteur(l), midi, l);
  const [, info, text] = /```mdmix (\d+)\n([\s\S]*?)\n```/.exec(ai); assert.deepEqual(lire(text, info).avis, []);
});
test('the skill’s script names the same mistakes as the player, and its link gives the document back', () => {
  const script = new URL('skills/mdmix/scripts/mdmix.py', root).pathname, dir = mkdtempSync(join(tmpdir(), 'mdmix-')), file = join(dir, 'piece.md');
  const run = md => { writeFileSync(file, md); const r = spawnSync('python3', [script, file], { encoding: 'utf8' }); return [r.status, r.stdout]; };
  MDMIX.langue = 'en';
  for (const text of ['20|aaaa|aaaaaaaa|\n80|b-tsb-ts|b-tsbbts|\nzz|aaaaaaaa|', '20|a—b|aé|\n21|aaaa|aaaa|', '20|aaaaaaaa|        \n80|b-t|', '20 aaaa\n  |2<<<|\n80|b|', '20|aaaaaaaa||aaaaaaaa|\n21|aaaaaaaa|aaaa|aaaaaaaa|']) {
    const said = run('```mdmix 120\n' + text + '\n```\n')[1];
    for (const a of lire(text, '120').avis) assert.ok(said.includes(MDMIX.expliquer(a)), text + '\n' + MDMIX.expliquer(a) + '\n' + said);
    assert.equal((said.match(/instead of|must start/g) || []).length, lire(text, '120').avis.length, text + said);
  }
  for (const f of readdirSync(new URL('examples/', root))) {
    const [status, said] = run(read('examples/' + f)); assert.equal(status, 0, f + said);
    assert.equal(inflateRawSync(Buffer.from(said.trim().split('#md=')[1], 'base64url')).toString(), read('examples/' + f), f);
  }
  rmSync(dir, { recursive: true });
});
