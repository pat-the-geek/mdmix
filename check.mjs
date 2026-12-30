#!/usr/bin/env node
// Reads the md|mix blocks of a Markdown file and says what is wrong in them.
//   node check.mjs piece.md [language]        exit code 1 if something is wrong
import { readFileSync } from 'node:fs';
import MDMIX from './mdmix.js';

const [file, language = 'en'] = process.argv.slice(2);
if (!file) { console.error('Usage: node check.mjs piece.md [language]'); process.exit(2); }
MDMIX.langue = language;

const blocks = [...readFileSync(file, 'utf8').matchAll(/^ {0,3}(`{3,}|~{3,}) *md[|-]?mix\b([^\n]*)\n([\s\S]*?)^ {0,3}\1/gim)];
if (!blocks.length) { console.error('No md|mix block found.'); process.exit(1); }

let wrong = 0;
blocks.forEach(([, , info, text], i) => {
  const piece = MDMIX.lire(text, info);
  console.log(`Block ${i + 1}: ${piece.pistes.length} tracks, ${piece.barres.length - 1} bars, tempo ${piece.tempo}${piece.studio ? ', studio' : ''}`);
  for (const a of piece.avis) { wrong++; console.log('  ' + MDMIX.expliquer(a)); }
});
process.exit(wrong ? 1 : 0);
