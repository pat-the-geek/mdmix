/* md|mix — de la musique écrite en simples caractères, dans un bloc de code Markdown.

   Une ligne est une piste. Ses deux premiers signes sont un instrument (hexadécimal), puis chaque
   signe dure une croche : une lettre est une note, une espace un silence, « - » tient la note,
   « | » marque la mesure. Sous une piste, une ligne qui commence par deux espaces règle son volume :
   un chiffre de 0 à 9 (7 est la normale) tient jusqu'au suivant, « < » et « > » y glissent. Tout en
   haut, elle règle le morceau entier. Ce fichier lit le texte, fabrique les sons, déroule la bande et colore le
   texte. Il est seul : ni bibliothèque, ni réseau. Les sons d'usine se calculent sur l'appareil : des recettes, plus bas
   (RECETTES, TAMBOURS), des nombres à changer pour en faire d'autres.

   « studio » après le tempo (```mdmix 120 studio) : de vrais instruments, enregistrés, aux numéros du General MIDI. Leurs prises
   sont dans mdmix-sons/, un fichier par instrument, lu au moment de jouer (`data-sons` sur la balise <script>, ou MDMIX.dossier,
   dit où). Sans ces fichiers, les mêmes instruments sont calculés ; les basses, l'orgue électrique et la batterie le sont toujours.

   MDMIX.wav(MDMIX.lire(texte, '120')) donne le son en WAV, MDMIX.midi(…) les notes en MIDI. MDMIX.livrer(fichier, nom) reçoit ce que
   sortent les boutons de la bande : un téléchargement, sauf si l'hôte en décide autrement ; null les retire, avec celui qui copie (MDMIX.copier(texte)).

   Sources des prises, coupées, accordées et compressées (la licence MIT, plus bas, ne vaut que pour ce programme) :
   · VCSL, Versilian Studios, CC0 (https://github.com/sgossner/VCSL) : piano, glockenspiel, vibraphone, marimba, orgue d'église,
     saxophone, cithare, kalimba.
   · VSCO 2 Community Edition, Versilian Studios, CC0 (https://github.com/sgossner/VSCO-2-CE) : violons, cordes, pizzicato, harpe,
     trompette, trombone, flûte.
   · FreePats, CC0 (https://freepats.zenvoid.org) : guitares claire et saturée, chœur, synthé solo, nappes.
   · Shinyguitar, Karoryfer Samples, CC0 (https://github.com/sfzinstruments/karoryfer.shinyguitar) : guitare acoustique.
   · Legato Vocal Tutorial, Karoryfer Samples, CC0 (https://github.com/sfzinstruments/legato_vocal_tutorial) : voix d'homme.
   · Voix de femme : d'après VocalSet, de Julia Wilkins, Prem Seetharaman, Alison Wahl et Bryan Pardo, CC BY 4.0
     (https://zenodo.org/records/1442513). La hauteur de chaque note a été redressée ; le vibrato est ajouté par ce programme.
   · Piano électrique : d'après jRhodes3d, de Jeffrey Learman, CC BY 4.0 (https://github.com/sfzinstruments/jlearman.jRhodes3d,
     https://creativecommons.org/licenses/by/4.0).

   Copyright (c) 2026 OK-ia (ok-ia.ch) — licence MIT :
   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
   associated documentation files (the "Software"), to deal in the Software without restriction, including
   without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the
   following conditions: The above copyright notice and this permission notice shall be included in all copies
   or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
   EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
   PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
   DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
   CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
(function (racine) {
  'use strict';

  // ═══ 1. LE LANGAGE ═════════════════════════════════════════════════════════

  const CLOTURE = /^\s*(?:`{3,}|~{3,})\s*(?:md[|-]?mix\b[^\d\n]*(\d+)?)?/i;
  const BLANCHES = [0, 2, 3, 5, 7, 8, 10];          // a b c d e f g : les touches blanches depuis le la
  const COUPS = { b: 1, p: .62, t: .8, c: .8, s: .34, d: .5 };

  // La hauteur d'une lettre, en numéro MIDI : a = la 2 (45), o = la 4 (69, 440 Hz), z = mi 6.
  function hauteur(c) {
    const i = c.toLowerCase().charCodeAt(0) - 97;
    return 45 + 12 * Math.floor(i / 7) + BLANCHES[i % 7] + (c < 'a' ? 1 : 0);
  }
  // Une ligne de volume, réduite à ce qu'elle dit : une courbe [case, valeur de 0 à 9], reliée par des droites.
  const VOLUME = /^(?: {2}|(?=\|))\|?[\d<>| ]*$/, NORMAL = 7;
  function courbe(cases) {
    const pts = []; let v = NORMAL, glisse = -1, sens = '';
    const poser = (c, x) => { pts.push([c, v], [c, x]); v = x; };
    cases.forEach((s, c) => {
      if (s >= '0' && s <= '9') {
        if (glisse >= 0) { pts.push([glisse, v], [c, +s]); v = +s; glisse = -1; } else poser(c, +s);
      } else if (s === '<' || s === '>') { if (glisse < 0) glisse = c; sens = s; }
    });
    // Un soufflet sans chiffre au bout va jusqu'au plus fort, ou jusqu'au silence.
    if (glisse >= 0) { let f = cases.length; while (cases[f - 1] !== sens) f--; pts.push([glisse, v], [f, sens === '<' ? 9 : 0]); }
    return pts;
  }
  function valeur(pts, c) {
    let a = [0, NORMAL];
    for (const b of pts) { if (b[0] > c) return a[1] === b[1] || b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * (c - a[0]) / (b[0] - a[0]); a = b; }
    return a[1];
  }
  // Ce que l'oreille entend : 7 laisse le son tel quel, 9 le pousse, 1 le murmure.
  const force = v => Math.pow(v / NORMAL, 1.6);
  function tempoDe(v) { return v ? Math.min(300, Math.max(30, +v)) : 120; }

  // Le texte d'un bloc (avec ou sans ses clôtures). `info` : ce qui suit « mdmix » sur la ligne d'ouverture.
  function lire(src, info) {
    let tempo = tempoDe((/\d+/.exec(info || '') || [])[0]);
    const pistes = [], avis = [], fautes = new Set(), volumes = new Map();
    String(src).split('\n').forEach((l, n) => {
      const f = CLOTURE.exec(l);
      if (f) { if (f[1]) tempo = tempoDe(f[1]); return; }
      if (!l.trim()) return;
      if (VOLUME.test(l)) {   // la piste juste au-dessus ; -1 : le morceau entier
        const vs = [[]]; for (const c of l.replace(/^(?: {2})?\|?/, '')) if (c === '|') vs.push([]); else vs[vs.length - 1].push(c);
        volumes.set(n, { piste: pistes.length - 1, mes: vs }); return;
      }
      if (!/^[0-9a-f]{2}/i.test(l)) { avis.push({ genre: 'instrument', ligne: n + 1 }); fautes.add(n + ':*'); return; }
      const mes = [[]];
      for (let i = l[2] === '|' ? 3 : 2; i < l.length; i++) {
        const c = l[i].normalize('NFD')[0];
        if (c === '|') mes.push([]);
        else if (c === '—') mes[mes.length - 1].push(['-', i], ['-', i]);   // l'iPhone change « -- » en « — »
        else mes[mes.length - 1].push([c === '–' ? '-' : c, i]);
      }
      if (mes.length > 1 && mes[mes.length - 1].every(x => x[0] === ' ')) mes.pop();
      pistes.push({ n, prog: parseInt(l.slice(0, 2), 16), mes, notes: [], cases: [] });
    });
    // Une barre remet toutes les pistes ensemble : une mesure trop courte se complète par du silence.
    const larg = [];
    pistes.forEach(p => { if (p.mes.length > 1) p.mes.forEach((m, i) => { larg[i] = Math.max(larg[i] || 0, m.length); }); });
    const barres = [0];
    larg.forEach(w => barres.push(barres[barres.length - 1] + w));
    let L = Math.max(8, barres[barres.length - 1]);
    pistes.forEach(p => {
      const seule = p.mes.length < 2;
      if (seule) L = Math.max(L, p.mes[0].length);
      p.mes.forEach((m, i) => {
        if (!seule && m.length && m.length < larg[i]) {
          fautes.add(p.n + ':' + (m[m.length - 1][1] + 1));
          avis.push({ genre: 'mesure', ligne: p.n + 1, mesure: i + 1, a: m.length, b: larg[i] });
        }
        m.forEach((x, k) => { p.cases[(seule ? 0 : barres[i]) + k] = x; });
      });
      let note = null;
      for (let c = 0; c < p.cases.length; c++) {
        const s = p.cases[c] ? p.cases[c][0] : ' ';
        if (/[a-z]/i.test(s)) {
          note = { c, d: 1, s, h: p.prog > 127 ? (COUPS[s.toLowerCase()] || .5) : hauteur(s) };
          p.notes.push(note);
        } else if (s === '-') { if (note) note.d++; } else note = null;
      }
    });
    let tout = null;
    volumes.forEach(({ piste, mes }) => {
      const cases = []; mes.forEach((m, i) => { const b = mes.length > 1 ? barres[i] : 0; if (b != null) m.forEach((s, k) => { if (s !== ' ') cases[b + k] = s; }); });
      const pts = courbe(cases); if (piste < 0) tout = pts; else pistes[piste].volume = pts;
    });
    // `v(c)` : le volume d'une piste à une case, celui du morceau compris ; absent s'il ne bouge pas.
    pistes.forEach(p => { if (p.volume || tout) p.v = c => Math.min(9, (p.volume ? valeur(p.volume, c) : NORMAL) * (tout ? valeur(tout, c) / NORMAL : 1)); });
    const fin = Array.from({ length: Math.ceil(L / 8) + 1 }, (_, i) => i * 8);
    return { studio: /(^|\s)studio(?=\s|$)/i.test((info || '') + ' ' + (/^\s*(?:`{3,}|~{3,})\s*md[|-]?mix[^\n]*/i.exec(src || '') || [''])[0]) ? 256 : 0, tempo, pistes, avis, fautes, volumes, L, barres: larg.length ? barres : fin };
  }

  // La version du moteur, écrite après le logo. Elle monte quand un morceau ne sonne plus pareil : 2.0 rééquilibre le groupe
  // (graves, guitares à part, vraie corde dans la basse, pièces courtes).
  const VERSION = '2.1';

  // ═══ 2. LES SONS — des recettes, pas des enregistrements ═══════════════════
  /* Une recette :
       corde    [brillance, force de l'ampli]  une vraie corde simulée, sa quinte et son octave, dans un ampli : la guitare
       metal    [rapports, chute en s, frappe] une pièce de métal qui sonne : la tôle, le tuyau, l'enclume
       ondes    [forme, rapport à la note, niveau, désaccord en centièmes de demi-ton] ; les formes « nappe » (sept voix, en
                stéréo) et « epaisse » (trois voix, au centre) s'ajoutent à sine, triangle, square et sawtooth
       sous     niveau                         une onde pure une octave plus bas, jamais salie : le ventre
       basse    niveau                         une vraie corde pincée, propre, sous le son de la machine
       fm       [rapport, force, chute en s]   une onde en secoue une autre
       anneau   rapport à la note              deux ondes multipliées : la radio
       sature   force                          l'ampli poussé à fond
       bits     marches                        le son découpé en escalier : la vieille machine
       filtre   [genre, Hz, résonance, ouverture au départ, chute en s] ; `pente: 2` le double
       voyelle  true                           la bouche du robot : a, o, é, ou, selon la note
       derive   profondeur                     le filtre respire lentement, d'une mesure à l'autre
       ampli    [force, Hz]                    un second ampli après le filtre, et son haut-parleur : la crasse
       env      [attaque, chute, tenue, fin]   le volume, en s (la tenue de 0 à 1)
       souffle  [genre, rapport, étroitesse, niveau, chute en s]   le bruit : la vapeur, l'étincelle
       glisse   [départ, durée en s]           la note arrive d'ailleurs : la sirène
       hache    [fois par temps, profondeur]   le volume coupé en rythme
       n        niveau                         octave  décalage d'octaves
     L'ordre est celui des 16 familles de General MIDI : 00–07 le piano, 08–0F le carillon…        */
  const RECETTES = [
    /* 00 */ { nom: 'Tôle frappée', metal: [[1, 2.01, 2.76, 4.07, 5.4, 6.83, 8.93], .55, .9], sature: 3, filtre: ['lowpass', 3800, .8, 2.4, .1], env: [.001, .9, .25, .14], n: 2.4 },
    /* 08 */ { nom: 'Tuyaux', metal: [[1, 2.756, 5.404, 8.933, 13.34], 1.5, .25], sature: 1.2, filtre: ['lowpass', 9000, .5, 1, .1], env: [.001, 1.8, .2, .7], n: 2.6 },
    /* 10 */ { nom: 'Orgue grinçant', ondes: [['nappe', 1, .8, 0], ['epaisse', 1.5, .45, 6], ['nappe', 2, .3, 0]], sature: 5, bits: 10, derive: .35, filtre: ['lowpass', 2200, 2, 1.3, .2], ampli: [2.5, 4600], env: [.012, .1, .9, .07], n: 0.7 },
    /* 18 */ { nom: 'Guitare saturée', corde: [.62, 16], filtre: ['lowpass', 9000, .5, 1, .1], env: [.001, 3, .7, .035], n: 2.5 },
    /* 20 */ { nom: 'Basse machine', ondes: [['epaisse', 1, 1, 0], ['sawtooth', 2.003, .22, 7]], sous: .5, basse: .8, pente: 2, derive: .4, sature: 6, filtre: ['lowpass', 380, 4.5, 6, .085], ampli: [6, 4200], env: [.0008, .3, .6, .022], octave: -1, n: 1.12 },
    /* 28 */ { nom: 'Cordes froides', ondes: [['nappe', 1, .8, 0], ['nappe', 2, .35, 5], ['nappe', .5, .3, -4]], derive: .5, sature: 1.6, filtre: ['lowpass', 2100, .9, .5, .35], ampli: [2, 6500], env: [.11, .4, .9, .45], souffle: ['bandpass', 4, .7, .1, 0], n: 0.95 },
    /* 30 */ { nom: 'Voix de robot', ondes: [['epaisse', 1, 1, 0], ['epaisse', .5, .5, 0]], sature: 4, voyelle: true, filtre: ['lowpass', 5200, .7, 1, .1], ampli: [4, 4800], env: [.02, .3, .85, .08], souffle: ['highpass', 6, .7, .06, 0], n: 0.95 },
    /* 38 */ { nom: 'Sirène', ondes: [['nappe', 1, 1, 0], ['epaisse', .5, .6, 0]], sature: 7, derive: .3, filtre: ['lowpass', 2600, 2, .35, .16], ampli: [3, 5600], env: [.03, .3, .85, .16], glisse: [.5, .16], n: 0.7 },
    /* 40 */ { nom: 'Acide', ondes: [['sawtooth', 1, 1, 0], ['square', .5, .3, 0]], pente: 2, derive: .75, sature: 2.5, filtre: ['lowpass', 520, 9, 7, .13], ampli: [9, 6000], env: [.0008, .28, .55, .025], n: 0.95 },
    /* 48 */ { nom: 'Vapeur', ondes: [['sine', 1, .2, 0]], sature: 1.5, filtre: ['lowpass', 8000, .5, 1, .1], env: [.03, .2, .8, .22], souffle: ['bandpass', 1, 22, 9, 0], n: 2.8 },
    /* 50 */ { nom: 'Scie', ondes: [['nappe', 1, 1, 0], ['nappe', 2, .4, 6], ['epaisse', .5, .4, 0]], sature: 5, derive: .3, filtre: ['lowpass', 5200, 1.2, 1.8, .12], ampli: [3, 8000], env: [.003, .25, .75, .07], n: 0.85 },
    /* 58 */ { nom: 'Bourdon', ondes: [['epaisse', .5, 1, 0], ['nappe', 1, .35, 0]], sous: .4, pente: 2, derive: .8, sature: 6, filtre: ['lowpass', 420, 2.2, 2.6, .8], ampli: [4, 2400], env: [.12, .6, .9, .5], n: 0.6 },
    /* 60 */ { nom: 'Radio', ondes: [['epaisse', 1, 1, 0]], anneau: 1.414, bits: 5, filtre: ['bandpass', 1900, 1.4, 1, .1], ampli: [4, 5200], env: [.004, .3, .6, .06], souffle: ['bandpass', 5, 1.5, .3, 0], hache: [4, .85], n: 3.2 },
    /* 68 */ { nom: 'Ressort', ondes: [['triangle', 1, 1, 0], ['epaisse', 1, .25, 0]], fm: [.503, 6, .4], sature: 4, filtre: ['lowpass', 4600, 2, 1.6, .2], ampli: [2.5, 6500], env: [.002, .45, .1, .22], glisse: [1.3, .06], n: 1.25 },
    /* 70 */ { nom: 'Enclume', metal: [[1, 1.483, 2.12, 2.546, 3.37, 3.932, 5.18, 6.41], .42, 1.4], sature: 4, filtre: ['highpass', 500, .8, 1, .1], env: [.001, .6, .1, .2], n: 3.5 },
    /* 78 */ { nom: 'Parasites', ondes: [['epaisse', 1, .6, 0]], fm: [7.1, 9, .7], bits: 3, filtre: ['bandpass', 2400, 1.2, 2, .4], ampli: [3, 7000], env: [.002, .5, .4, .08], souffle: ['bandpass', 3, 1, .7, 0], hache: [8, 1], n: 4.5 }
  ];

  /* Un coup est une pile de couches, calculée d'avance point par point, en trois versions tirées à tour de rôle :
       ton      [Hz au départ, Hz à l'arrivée, chute en s], forme
       souffle  [genre, Hz, étroitesse]
       metal    [Hz, combien de modes, désordre]   une pièce de métal, tirée au sort
       n niveau · d durée en s · a attaque en s · fois : le même coup répété, à ces instants (la chaîne)
     `sature` écrase le tout ; `coupe` ferme la porte d'un coup sec après tant de secondes ; `pas` : un point sur tant (la vieille
     machine) ; `large` : l'écart entre la gauche et la droite.                                       */
  const TAMBOURS = {
    b: { nom: 'marteau', n: .98, sature: 3.2, large: 0, couches: [{ ton: [310, 52, .021], n: 1, d: .36 }, { ton: [180, 104, .02], n: .4, d: .16 }, { ton: [1900, 160, .004], n: .5, d: .02 }, { souffle: ['bandpass', 3600, .6], n: .5, d: .012 }, { souffle: ['lowpass', 380, .7], n: .5, d: .13 }] },
    t: { nom: 'presse', n: 1.25, sature: 5, coupe: .2, large: .5, couches: [{ ton: [290, 178, .018], n: .8, d: .16 }, { souffle: ['bandpass', 1900, .45], n: 1.1, d: .26, fois: [0, .009] }, { souffle: ['highpass', 5200, .6], n: .5, d: .2 }, { metal: [640, 7, .5], n: .35, d: .16 }] },
    s: { nom: 'étincelle', n: 1.3, sature: 2.5, pas: 2, large: .35, couches: [{ metal: [5200, 9, .8], n: .6, d: .06 }, { souffle: ['highpass', 8200, .7], n: .8, d: .05 }] },
    c: { nom: 'chaîne', sature: 4, large: .8, couches: [{ metal: [1500, 11, 1], n: .7, d: .09, fois: [0, .017, .031, .052, .083] }, { souffle: ['bandpass', 2900, 2], n: .8, d: .19, fois: [0, .024, .06] }] },
    p: { nom: 'baril', sature: 5, large: .3, couches: [{ ton: [190, 82, .045], n: 1, d: .4 }, { metal: [236, 8, .45], n: .55, d: .32 }, { souffle: ['bandpass', 900, .6], n: .4, d: .03 }] },
    d: { nom: 'enclume', n: 1.7, sature: 2.6, large: .7, couches: [{ metal: [830, 13, .9], n: 1, d: 1.1 }, { metal: [3100, 7, .7], n: .4, d: .5 }, { souffle: ['highpass', 4000, .7], n: .6, d: .014 }] }
  };
  // 90 : la même écriture, sur une batterie de studio. Peau, timbre, cymbales ; à peine poussée.
  const STUDIO = {
    b: { nom: 'grosse caisse', n: 1.35, sature: 1.3, large: 0, couches: [{ ton: [165, 52, .028], n: 1, d: .42 }, { ton: [84, 49, .04], n: .5, d: .34 }, { souffle: ['bandpass', 3100, .8], n: .28, d: .012 }, { souffle: ['lowpass', 240, .8], n: .3, d: .09 }] },
    t: { nom: 'caisse claire', n: 1.6, sature: 1.5, large: .4, couches: [{ ton: [262, 188, .012], n: .75, d: .17 }, { ton: [410, 331, .01], n: .35, d: .1 }, { souffle: ['bandpass', 3300, .4], n: .85, d: .23 }, { souffle: ['highpass', 6500, .6], n: .45, d: .15 }, { souffle: ['bandpass', 1500, .7], n: .5, d: .015 }] },
    s: { nom: 'charleston', n: 1.2, sature: 1.1, large: .35, couches: [{ metal: [3950, 14, .9], n: .5, d: .075 }, { souffle: ['highpass', 8800, .7], n: .75, d: .07 }] },
    c: { nom: 'charleston ouverte', n: 1.2, sature: 1.1, large: .4, couches: [{ metal: [3950, 14, .9], n: .5, d: .42 }, { souffle: ['highpass', 8000, .7], n: .7, d: .4 }] },
    p: { nom: 'tom', n: 1.1, sature: 1.3, large: .25, couches: [{ ton: [172, 104, .05], n: 1, d: .5 }, { souffle: ['bandpass', 1400, .7], n: .22, d: .03 }] },
    d: { nom: 'cymbale', n: 1.5, sature: 1.1, large: .9, couches: [{ metal: [2100, 18, 1], n: .6, d: 1.9 }, { souffle: ['highpass', 5200, .6], n: .8, d: 1.3 }] }
  };
  // Au studio, le lieu est la pièce où sont les micros : 80 normale, 90 sèche, A0 grande, C0 grave et ample, F0 petite et aiguë.
  const PIECES = [.55, .06, 1, .4, .9, .3, 1.2, .2], tom = i => ({ nom: 'tom', n: 1.1, sature: 1.3, large: .3, graine: i + 90, couches: [{ ton: [(90 + i * 9) * 1.6, 90 + i * 9, .05], n: 1, d: .45 }, { souffle: ['bandpass', 1500, .7], n: .2, d: .03 }] });
  const salles = {};
  const battre = (k, lieu, studio) => studio ? salles[k + lieu] || (salles[k + lieu] = Object.assign({ piece: PIECES[lieu] }, STUDIO[k] || tom(k.charCodeAt(0) - 97))) : (lieu === 1 ? STUDIO[k] : TAMBOURS[k]) || plaque(k.charCodeAt(0) - 97);
  // Toute autre lettre : une plaque de tôle, plus petite et plus aiguë de a à z.
  function plaque(i) {
    const f = 120 + i * 38;
    return { nom: 'plaque', sature: 5, large: .6, graine: i + 40, couches: [{ metal: [f, 12, .75], n: 1, d: .34 }, { ton: [f * 1.4, f * .8, .02], n: .4, d: .1 }, { souffle: ['bandpass', f * 9, 1], n: .5, d: .025 }] };
  }
  // 80 l'usine · 90 le studio · A0 le hangar · B0 l'établi · C0 la fonderie · D0 la petite pièce · E0 la cale · F0 le jouet
  const LIEUX = [[1, 1], [1, 1], [.86, 1.7], [1.35, .6], [.7, 1.5], [1.7, .5], [.55, 2.2], [2.2, .4]];

  // Le même hasard à chaque écoute : un texte donne toujours le même son.
  function des(graine) {
    let a = graine;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ─── Les sons calculés d'avance, gardés tant que la page est ouverte ───
  const fournee = new Map();
  function cuire(x, cle, secondes, faire) {
    cle += '@' + x.sampleRate;
    let b = fournee.get(cle);
    if (!b) {
      const n = Math.ceil(secondes * x.sampleRate), voies = faire(n, x.sampleRate);
      b = x.createBuffer(voies.length, n, x.sampleRate); voies.forEach((d, i) => b.getChannelData(i).set(d));
      if (fournee.size > 260) fournee.delete(fournee.keys().next().value);
      fournee.set(cle, b);
    }
    return b;
  }
  // Un filtre du second ordre, passé sur un tableau (les formules de Robert Bristow-Johnson).
  function passer(d, sr, genre, f, q, db) {
    const w = 2 * Math.PI * Math.min(.45, f / sr), c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, (db || 0) / 40);
    let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    if (genre === 'lowpass') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (genre === 'highpass') { b1 = -1 - c; b0 = b2 = -b1 / 2; } else if (genre === 'bandpass') { b0 = al; b1 = 0; b2 = -al; }
    else { b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < d.length; i++) { const v = d[i], y = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = y; d[i] = y; }
    return d;
  }
  function niveler(voies, haut) {
    let m = 1e-9; for (const d of voies) for (const v of d) m = Math.max(m, Math.abs(v));
    for (const d of voies) for (let i = 0; i < d.length; i++) d[i] *= haut / m;
    return voies;
  }
  // Un bruit d'une seconde, qui tourne.
  function bruit(x) {
    const s = x.createBufferSource(); s.loop = true;
    s.buffer = cuire(x, 'bruit', 1, n => { const h = des(7); return [Float32Array.from({ length: n }, () => h() * 2 - 1)]; });
    return s;
  }
  // Des scies désaccordées qui ne repartent jamais du même endroit. Chaque voix fait un nombre entier de tours : la boucle ne s'entend pas.
  const TOUR = 3;
  function scies(x, genre, octave) {
    const f0 = 55 * Math.pow(2, octave), ecarts = genre === 'nappe' ? [-19, -11, -5, 0, 6, 12, 20] : [-8, 0, 9];
    return cuire(x, genre + octave, TOUR, (n, sr) => {
      const h = des(11 + octave), g = new Float32Array(n), d = genre === 'nappe' ? new Float32Array(n) : null;
      ecarts.forEach((e, k) => {
        const pas = Math.round(f0 * TOUR * Math.pow(2, e / 1200)) / n; let p = h();
        const cote = d ? k / (ecarts.length - 1) : 0, vg = Math.cos(cote * Math.PI / 2) * .4, vd = Math.sin(cote * Math.PI / 2) * .4;
        for (let i = 0; i < n; i++) {
          let v = 2 * p - 1;                                          // la marche de la scie, adoucie : sans cela, elle siffle faux
          if (p < pas) { const u = p / pas; v -= u + u - u * u - 1; } else if (p > 1 - pas) { const u = (p - 1) / pas; v -= u * u + u + u + 1; }
          g[i] += v * (d ? vg : .5); if (d) d[i] += v * vd;
          p += pas; if (p >= 1) p -= 1;
        }
      });
      return d ? [g, d] : [g];
    });
  }
  // Une guitare : trois cordes pincées (Karplus et Strong), jouées deux fois, à gauche et à droite, dans un ampli et son
  // haut-parleur. Une note courte est étouffée de la paume ; une note tenue sonne.
  // Un ampli à lampes : deux étages qui n'écrasent pas pareil en haut et en bas. Calculé deux fois plus fin, sinon les aigus grincent faux.
  function ampli(s, sr, force) {
    const n = s.length, e = new Float32Array(n * 2), a = Math.tanh(.16);
    for (let i = 0; i < n; i++) { e[2 * i] = s[i]; e[2 * i + 1] = (s[i] + (i + 1 < n ? s[i + 1] : 0)) / 2; }
    for (let i = 0; i < e.length; i++) { const u = e[i], y = Math.tanh(u * force * 6 + .16) - a; e[i] = Math.tanh(y * 1.6 + .12 * u); }
    passer(e, sr * 2, 'lowpass', 15000, .54); passer(e, sr * 2, 'lowpass', 15000, 1.3);
    for (let i = 0; i < n; i++) s[i] = e[2 * i];
  }
  function guitare(x, f, [brillance, force], v, courte, prise) {
    return cuire(x, ['corde', f.toFixed(1), v, +courte, prise].join(), courte ? .42 : 2.6, (n, sr) => niveler([0, 1].map(cote => {
      const s = new Float32Array(n), h = des(Math.round(f) * 7 + cote * 91 + prise * 17);
      [[1, 1], [1.4983, .8], [2, .45]].forEach(([r, niv], k) => {
        const S = courte ? .5 : .5 - brillance * .42, L = sr / (f * r * (1 + (h() - .5) * .0032)) - S, N = Math.floor(L), q = L - N, ligne = new Float32Array(N + 2);
        let bas = 0; for (let i = 0; i < ligne.length; i++) { bas += (h() * 2 - 1 - bas) * (courte ? .35 : .6); ligne[i] = bas; }
        const pince = Math.max(1, Math.round(N * (.13 + h() * .05))), excite = ligne.slice(); for (let i = 0; i < ligne.length; i++) ligne[i] = excite[i] - excite[(i + pince) % ligne.length] * .8;
        const perte = Math.pow(.001, 1 / ((courte ? .38 : 5) * f * r)), T = ligne.length, depart = Math.round(k * .0012 * sr * (.6 + h()));   // les doigts n'attaquent pas ensemble
        let w = 0, avant = 0;
        for (let i = depart; i < n; i++) {
          const a = ligne[(w - N + T * 2) % T], b = ligne[(w - N - 1 + T * 2) % T], y = a + (b - a) * q, z = (y * (1 - S) + avant * S) * perte;
          avant = y; ligne[w] = z; w = (w + 1) % T; s[i] += z * niv;
        }
      });
      const ongle = Float32Array.from({ length: Math.floor(sr * .012) }, (_, i) => (h() * 2 - 1) * Math.exp(-i / (sr * .0022))); passer(ongle, sr, 'bandpass', 2800, .9);
      niveler([s], 1); for (let i = 0; i < ongle.length; i++) s[i] += ongle[i] * (courte ? .5 : .35);
      passer(s, sr, 'highpass', 90, .7); passer(s, sr, 'cloche', 700, .8, 3.5);
      ampli(s, sr, force * [.012, .03, .06, .11, .15, .19, .25, .33][v] * (cote ? .87 : 1));
      passer(s, sr, 'highpass', 65, .7); passer(s, sr, 'cloche', 125, .8, 4); passer(s, sr, 'cloche', 330, .8, 3.5); passer(s, sr, 'cloche', 565, 1.3, -5);
      passer(s, sr, 'cloche', cote ? 1080 : 980, .9, 3); passer(s, sr, 'cloche', cote ? 1520 : 1400, 1.1, 3); passer(s, sr, 'cloche', 2700 + cote * 220, 1, 1); passer(s, sr, 'lowpass', 5400, .75); passer(s, sr, 'lowpass', 6200 - cote * 300, .6);
      const sec = s.slice(); [[.00037, .16], [.00083, -.12], [.0017, .08], [.0031, -.05]].forEach(([r, q]) => { const o = Math.round((r + cote * .00011) * sr); for (let i = o; i < n; i++) s[i] += sec[i - o] * q; });   // les bords du baffle
      for (let i = 0; i < n; i++) s[i] *= Math.min(1, (n - i) / (sr * .05));
      return s;
    }), .8));
  }
  // Une pièce de métal : chaque mode s'éteint à sa vitesse, l'aigu d'abord ; ses deux moitiés ne sont pas tout à fait d'accord.
  function sonnerMetal(n, sr, modes, h, voies) {
    return Array.from({ length: voies }, () => {
      const d = new Float32Array(n);
      modes.forEach(([f, niv, chute]) => {
        if (f > sr * .42) return;
        const w = 2 * Math.PI * f * (1 + (h() - .5) * .006) / sr, k = 2 * Math.cos(w), e = Math.exp(-1 / (chute * sr)), ph = h() * 6.28;
        let a = Math.sin(ph - w), b = Math.sin(ph), g = niv;
        for (let i = 0; i < n && g > 1e-4; i++) { d[i] += b * g; const c = k * b - a; a = b; b = c; g *= e; }
      });
      return d;
    });
  }
  function tole(x, f, [rapports, chute, frappe], prise) {
    return cuire(x, ['metal', f.toFixed(1), rapports.length, chute, prise].join(), Math.min(3, chute * 3), (n, sr) => {
      const h = des(Math.round(f) + prise * 31), modes = [];
      rapports.forEach((r, i) => { const m = (.55 + h() * .45) / (1 + i * .45), c = chute / (1 + i * .55); modes.push([f * r, m, c], [f * r * 1.0035, m * .6, c * .8]); });
      const voies = sonnerMetal(n, sr, modes, h, 2);
      voies.forEach(d => { for (let i = 0; i < sr * .02; i++) d[i] += (h() * 2 - 1) * frappe * Math.exp(-i / (sr * .0035)); });
      return niveler(voies, .8);
    });
  }
  // Un coup entier, avec tout ce qu'il traverse.
  function coup(x, k, T, lieu, prise) {
    const [ton, long] = LIEUX[lieu], fin = T.couches.reduce((m, c) => Math.max(m, c.d * long * 1.5 + (c.fois ? c.fois[c.fois.length - 1] : 0)), 0) + .02;
    return cuire(x, ['coup', k, lieu, prise, T.piece || ''].join(), (T.coupe ? Math.min(fin, T.coupe * long + .03) : fin) + (T.piece ? .28 : 0), (n, sr) => {
      const voies = Array.from({ length: T.large ? 2 : 1 }, () => new Float32Array(n)), h = des((T.graine || k.charCodeAt(0)) * 101 + prise * 13 + 5);
      T.couches.forEach(c => {
        const d = c.d * long, m = Math.min(n, Math.ceil(d * 1.5 * sr)); let couche;
        if (c.metal) {
          const fixe = des((T.graine || k.charCodeAt(0)) * 7 + Math.round(c.metal[0])), modes = [];     // les mêmes modes à chaque prise : c'est le même objet
          for (let i = 0; i < c.metal[1]; i++) { const r = Math.pow(1 + i, 1.05) * (1 + (fixe() - .5) * c.metal[2]) * .9 + .1; modes.push([c.metal[0] * ton * r, (.4 + fixe() * .6) * (.8 + h() * .4) / (1 + i * .16), d / (2.2 + i * .28)]); }
          couche = sonnerMetal(m, sr, modes, h, voies.length);
        } else if (c.ton) {
          const s = new Float32Array(m); let p = 0;
          for (let i = 0; i < m; i++) { const t = i / sr; p += (c.ton[1] + (c.ton[0] - c.ton[1]) * Math.exp(-t / c.ton[2])) * ton * (1 + (prise - 1) * .008) / sr; s[i] = Math.sin(6.2832 * p) * Math.exp(-t * 4 / d); }
          couche = voies.map(() => s);
        } else {
          const commun = Float32Array.from({ length: m }, () => h() * 2 - 1);
          couche = voies.map(() => { const s = commun.map(v => v * (1 - (T.large || 0)) + (h() * 2 - 1) * (T.large || 0)); passer(s, sr, c.souffle[0], c.souffle[1] * Math.sqrt(ton), c.souffle[2]); for (let i = 0; i < m; i++) s[i] *= Math.exp(-i / sr * 5 / d); return s; });
        }
        niveler(couche, 1);
        (c.fois || [0]).forEach((r, q) => { const o = Math.round((r * (1 + (h() - .5) * .3)) * sr), g = c.n * (q ? .55 + h() * .4 : 1); voies.forEach((d2, j) => { const s = couche[j]; for (let i = 0; i < m && i + o < n; i++) d2[i + o] += s[i] * g; }); });
      });
      // Les micros de la pièce : le coup, renvoyé par les murs.
      if (T.piece) {
        const sec = new Float32Array(n); voies.forEach(d => { for (let i = 0; i < n; i++) sec[i] += d[i] / voies.length; }); passer(sec, sr, 'highpass', 110, .7); passer(sec, sr, 'lowpass', 5200, .6);
        const murs = des(k.charCodeAt(0) * 3 + 1);
        if (voies.length === 1) voies.push(voies[0].slice());
        voies.forEach(d => { for (let m = 0; m < 46; m++) { const r = .006 + Math.pow(murs(), 1.5) * .21, o = Math.floor(r * sr), g = T.piece * .3 * Math.exp(-r / .075) * (murs() < .5 ? -1 : 1); for (let i = o; i < n; i++) d[i] += sec[i - o] * g; } });
      }
      const ferme = T.coupe ? T.coupe * long : Infinity;
      niveler(voies, 1);
      voies.forEach(d => { let tenu = 0; for (let i = 0; i < n; i++) { if (!T.pas || i % T.pas === 0) tenu = Math.tanh(d[i] * T.sature); d[i] = tenu * (i / sr > ferme ? Math.exp(-(i / sr - ferme) / .005) : 1) * Math.min(1, i / 20, (n - i) / (sr * .01)); } });
      return niveler(voies, 1);
    });
  }

  const courbes = {};
  function ecraser(x, force, marches, vers) {
    const cle = force.toFixed(2) + '/' + (marches || 0);
    if (!courbes[cle]) {
      const c = new Float32Array(2049), t = Math.tanh(force);
      for (let i = 0; i < c.length; i++) {
        let v = Math.tanh((i / 1024 - 1) * force) / t;
        if (marches) v = Math.round(v * marches) / marches;
        c[i] = v;
      }
      courbes[cle] = c;
    }
    const s = x.createWaveShaper(); s.curve = courbes[cle]; if (!marches) s.oversample = '2x'; s.connect(vers);
    return s;
  }
  function gain(x, v, vers) { const g = x.createGain(); g.gain.value = v; if (vers) g.connect(vers); return g; }
  function filtrer(x, genre, f, q, vers) {
    const b = x.createBiquadFilter(); b.type = genre; b.frequency.value = Math.min(18000, Math.max(20, f)); b.Q.value = q; b.connect(vers);
    return b;
  }
  // Les huit variantes d'une famille : 0 une prise propre, 3 poussée, 7 crasseuse.
  const crasse = v => .35 + v * .23;
  const VOYELLES = [[730, 1090, 2440], [570, 840, 2410], [530, 1840, 2480], [300, 870, 2240], [390, 1990, 2550]];

  // Une note. `noire` : la durée d'un temps, pour ce qui hache en rythme. `rang` : sa place dans le morceau, pour que deux
  // notes ne soient jamais tout à fait pareilles, et que le morceau sonne pourtant pareil à chaque écoute.
  // `prog` + 256 : l'instrument du studio qui porte ce code.
  function sonner(x, sortie, t, duree, prog, h, noire, rang, tot = x.currentTime) {
    const I = prog & 256 ? instrument(prog) : null; if (I && (I.prise || I.banque) && (I.prise || rejouer(x, sortie, t, duree, I, h, rang || 0, des((rang || 0) * 53 + h * 7 + prog), tot))) { if (I.prise) interpreter(x, sortie, t, duree, prog, h, rang, tot); return; }
    const R = I || RECETTES[prog >> 3], v = prog & 7, f = 440 * Math.pow(2, (h - 69) / 12 + (R.octave || 0)), place = rang || 0, sort = des(place * 53 + h * 7 + prog);
    const [a, d, s, r] = R.env, fin = Math.max(t + duree * (duree < .17 && (R.basse || R.nom === 'Acide') ? .72 : .95), t + a), arret = fin + r * 3 + .03;
    if (a > .01) t = Math.max(Math.min(t, tot), t - a * .7);   // un son qui monte lentement part en avance : c'est son milieu qui tombe sur le temps
    const haut = .2 * R.n * (.94 + sort() * .1) * (place % 4 === 0 ? 1.1 : 1) * (1 + Math.max(0, 3 - v) * .1);              // le temps fort appuie un peu
    let but = gain(x, 0, sortie);
    const vol = but.gain;
    vol.setValueAtTime(0, t); vol.linearRampToValueAtTime(haut, t + a);
    vol.setTargetAtTime(haut * s, t + a, d / 3); vol.setTargetAtTime(0, fin, r / 3);
    if (R.basse) {
      const [b, vite] = enregistrer(x, { prise: 'basse' }, h + 12 * (R.octave || 0), Math.floor(sort() * 3)), o = x.createBufferSource();
      const corps = filtrer(x, 'peaking', 105, .8, gain(x, R.basse * 1.6, but)); corps.gain.value = 5;
      o.buffer = b; o.playbackRate.value = vite; o.connect(corps); o.start(t); o.stop(arret);
    }
    if (R.sous) { const o = x.createOscillator(); o.frequency.value = f < 70 ? f : f / 2; o.connect(gain(x, R.sous, but)); o.start(t); o.stop(arret); }
    if (R.hache) {
      const porte = gain(x, 1 - R.hache[1] / 2, but), lfo = x.createOscillator();
      lfo.type = 'square'; lfo.frequency.value = R.hache[0] / (noire || .5);
      lfo.connect(gain(x, R.hache[1] / 2, porte.gain)); lfo.start(t); lfo.stop(arret);
      but = porte;
    }
    if (R.voyelle) {
      const forme = VOYELLES[(h + Math.floor(sort() * 2)) % VOYELLES.length], suite = VOYELLES[(h + 2) % VOYELLES.length], bouche = gain(x, 1), sortieBouche = but;
      forme.forEach((fq, i) => { const b = filtrer(x, 'bandpass', fq, 7 + i * 2, gain(x, [3.2, 2.4, 1.5][i], sortieBouche)); b.frequency.setValueAtTime(fq, t); b.frequency.setTargetAtTime(suite[i], t + .03, .12); bouche.connect(b); });
      but = bouche;
    }
    if (R.ampli) but = ecraser(x, R.ampli[0] * crasse(v), 0, filtrer(x, 'lowpass', R.ampli[1], .8, but));
    const [genre, fo, q, ouvre, chute] = R.filtre, souffleLent = 1 + (R.derive || 0) * Math.sin(place / 64 * 6.2832 + prog), ouvert = (1 + v * .13) * souffleLent * (.93 + sort() * .14);
    const fc = Math.max(fo * ouvert, genre === 'lowpass' ? f * 1.2 : 0);
    const filtres = [filtrer(x, genre, fc, q, but)]; if (R.pente === 2) filtres.push(filtrer(x, genre, fc, .7, filtres[0]));
    if (ouvre !== 1) filtres.forEach(b => { b.frequency.setValueAtTime(Math.min(16000, fc * ouvre), t); b.frequency.setTargetAtTime(fc, t, chute); });
    const fi = filtres[filtres.length - 1];
    let entree = R.sature || R.bits ? ecraser(x, (R.sature || 1) * (R.corde ? 1 : crasse(v)), R.bits, fi) : fi;
    if (R.corde || R.metal) {
      const b = x.createBufferSource(); b.buffer = R.corde ? guitare(x, f, R.corde, v, duree < .17, Math.floor(sort() * 3)) : tole(x, f, R.metal, Math.floor(sort() * 2));
      if (R.corde) { b.playbackRate.setValueAtTime(1.007, t); b.playbackRate.setTargetAtTime(1, t, .022); }
      b.connect(entree); b.start(t); b.stop(arret);
      return;
    }
    entree = gain(x, .6, entree);
    if (R.anneau) {
      const m = gain(x, 0, entree), o = x.createOscillator();
      o.frequency.value = f * R.anneau; o.connect(m.gain); o.start(t); o.stop(arret);
      entree = m;
    }
    let secoue = null;
    if (R.fm) {
      const o = x.createOscillator(), g = gain(x, 0);
      o.frequency.value = f * R.fm[0]; g.gain.setValueAtTime(f * R.fm[1], t); g.gain.setTargetAtTime(f * R.fm[1] * .08, t, R.fm[2]);
      o.connect(g); o.start(t); o.stop(arret); secoue = g;
    }
    R.ondes.forEach(([forme, rapport, niveau, cents]) => {
      const hz = f * rapport, calculee = forme === 'nappe' || forme === 'epaisse', octave = Math.max(0, Math.min(5, Math.round(Math.log2(hz / 55))));
      const o = calculee ? x.createBufferSource() : x.createOscillator(), vitesse = calculee ? o.playbackRate : o.frequency, juste = calculee ? hz / (55 * Math.pow(2, octave)) : hz;
      if (calculee) { o.buffer = scies(x, forme, octave); o.loop = true; } else { o.type = forme; }
      const flou = Math.pow(2, (cents * (1 + v * .2) + (sort() - .5) * 5) / 1200) * juste;
      if (R.glisse) { vitesse.setValueAtTime(flou * R.glisse[0], t); vitesse.exponentialRampToValueAtTime(flou, t + R.glisse[1]); } else vitesse.value = flou;
      if (secoue && !calculee) secoue.connect(o.frequency);
      o.connect(gain(x, niveau, entree)); if (calculee) o.start(t, sort() * (TOUR - .1)); else o.start(t); o.stop(arret);
    });
    if (R.souffle) {
      const [g2, rap, etroit, niv, ch] = R.souffle, b = bruit(x), e = gain(x, niv, entree);
      if (ch) e.gain.setTargetAtTime(0, t, ch);
      b.connect(filtrer(x, g2, f * rap, etroit, e)); b.start(t, sort()); b.stop(arret);
    }
  }

  // Un coup. Une majuscule frappe plus fort.
  // Un batteur appuie sur les temps : [une case sur tant est un temps fort, la force des autres]. Une majuscule reste pleine.
  const APPUIS = { b: [4, .84], t: [4, .74], s: [2, .65], c: [2, .8] };
  function frapper(x, sortie, t, prog, lettre, rang, c = 0) {
    const k = lettre.toLowerCase(), T = battre(k, (prog >> 4) & 7, prog & 256), sort = des((rang || 0) * 29 + k.charCodeAt(0));
    const b = x.createBufferSource(), fort = lettre < 'a', A = APPUIS[k], appui = fort || !A || c % A[0] === 0 ? 1 : A[1], leger = (k === 'b' ? .97 + sort() * .06 : .9 + sort() * .14) * appui;
    b.buffer = coup(x, k, T, (prog >> 4) & 7, Math.floor(sort() * 3));
    b.playbackRate.value = k === 'b' ? 1 : .985 + sort() * .03;
    b.connect(gain(x, (fort ? 1.3 : 1) * .5 * leger * (T.n || 1), appui < 1 && k !== 'b' ? filtrer(x, 'lowpass', 5000 + 9000 * appui, .5, sortie) : sortie)); b.start(t);
  }
  // Tout ce qu'un morceau demande de calculer, avant qu'il parte : rien ne se fabrique pendant qu'il joue.
  function preparer(x, M) {
    M.pistes.forEach(p => p.notes.forEach(n => {
      if (p.prog > 127) { const k = n.s.toLowerCase(); for (let i = 0; i < 3; i++) coup(x, k, battre(k, (p.prog >> 4) & 7, M.studio), (p.prog >> 4) & 7, i); return; }
      const I = M.studio ? instrument(p.prog) : null; if (I && I.banque && !fichiers(I.banque).some(c => ruban(x, c).rate)) return; if (I && I.prise) { for (let i = 0; i < 3; i++) enregistrer(x, I, n.h + 12 * (I.octave || 0), i); return; }
      const R = I || RECETTES[p.prog >> 3], f = 440 * Math.pow(2, (n.h - 69) / 12 + (R.octave || 0));
      if (R.basse) for (let i = 0; i < 3; i++) enregistrer(x, { prise: 'basse' }, n.h + 12 * (R.octave || 0), i);
      if (R.corde) for (let i = 0; i < 3; i++) guitare(x, f, R.corde, p.prog & 7, n.d * 30 / M.tempo < .17, i);
      else if (R.metal) for (let i = 0; i < 2; i++) tole(x, f, R.metal, i);
      else R.ondes.forEach(([forme, r]) => { if (forme === 'nappe' || forme === 'epaisse') scies(x, forme, Math.max(0, Math.min(5, Math.round(Math.log2(f * r / 55))))); });
    }));
  }

  // La table : un hangar qui résonne, un écho, le grondement sous le marteau, une copie écrasée glissée dessous (la crasse),
  // un plafond. `pompe` : tout s'écrase sous le marteau, puis remonte.
  function table(x, croche) {
    const pas = croche || .2, plafond = ecraser(x, 1.1, 0, gain(x, .88, x.destination)), serre = x.createDynamicsCompressor();
    serre.threshold.value = -12; serre.ratio.value = 2.6; serre.knee.value = 10; serre.attack.value = .018; serre.release.value = .14; serre.connect(plafond);
    const clair = filtrer(x, 'highshelf', 5200, .7, serre), creux = filtrer(x, 'peaking', 300, .8, clair); clair.gain.value = 2; creux.gain.value = -1.5;   // un peu d'air, moins de boue
    const tout = filtrer(x, 'highpass', 30, .7, gain(x, .74, creux)), voix = gain(x, .85, tout), coups = gain(x, 1, tout);
    const presse = x.createDynamicsCompressor(); presse.threshold.value = -34; presse.ratio.value = 14; presse.attack.value = .002; presse.release.value = .09;
    coups.connect(presse); presse.connect(ecraser(x, 7, 0, filtrer(x, 'bandpass', 1300, .35, gain(x, .09, serre))));
    voix.connect(filtrer(x, 'highpass', 260, .7, ecraser(x, 5, 0, filtrer(x, 'lowpass', 5200, .7, gain(x, .06, serre)))));
    // Les guitares ont leur voie : la grosse caisse ne les écrase pas. Le groupe joue dans une pièce courte, les machines dans une plus longue.
    const guitares = gain(x, .85, tout), retour = gain(x, .7, clair);
    guitares.connect(filtrer(x, 'highpass', 260, .7, ecraser(x, 5, 0, filtrer(x, 'lowpass', 5200, .7, gain(x, .04, serre)))));
    const piece = (nom, long, murs, vers, grave) => {
      const c = x.createConvolver();
      c.buffer = cuire(x, nom, long * 1.15, (n, sr) => [0, 1].map(k => {
        const d = new Float32Array(n), h = des(31 + k + murs.length * 10); let lisse = 0;
        for (let i = Math.floor(.012 * sr); i < n; i++) { const s = i / sr; lisse += (h() * 2 - 1 - lisse) * (.75 - .6 * Math.sqrt(i / n)); d[i] = lisse * Math.exp(-6.9 * s / long) * .55; }   // les aigus meurent d'abord
        murs.forEach((s, m) => { d[Math.floor((s + k * .0013) * sr)] += (m % 2 ? -.6 : .7) * (1 - m * .13); });
        return d;
      }));
      c.connect(vers); return filtrer(x, 'highpass', grave, .7, c);                                      // le grave reste sec : c'est lui qui frappe
    };
    const studio = piece('piece', .53, [.006, .01, .016, .023, .035], gain(x, .5, clair), 180), entreeSalle = piece('hangar', 1.25, [.027, .041, .067, .097], gain(x, .4, retour), 240);
    coups.connect(gain(x, .3, studio)); guitares.connect(gain(x, .14, studio)); voix.connect(gain(x, .24, entreeSalle)); coups.connect(gain(x, .08, entreeSalle)); guitares.connect(gain(x, .06, entreeSalle));
    // L'écho rebondit d'un côté à l'autre, trois croches plus tard.
    const g = x.createDelay(2), d = x.createDelay(2), va = filtrer(x, 'bandpass', 1500, .4, g), pg = x.createStereoPanner(), pd = x.createStereoPanner();
    const regler = c => { g.delayTime.value = d.delayTime.value = Math.min(1.9, c * 3); }; regler(pas);
    pg.pan.value = -.8; pd.pan.value = .8; g.connect(pg); d.connect(pd); pg.connect(retour); pd.connect(retour); g.connect(gain(x, .5, d)); d.connect(gain(x, .42, g)); voix.connect(gain(x, .11, va));
    const sol = gain(x, .1, serre);
    return {
      voix, coups, guitares, sortie: plafond, regler,
      pompe(t, c) {
        const long = Math.min(.42, (c || pas) * 3.4);
        [voix.gain, retour.gain].forEach((p, i) => { const plein = i ? 1 : .85; p.setTargetAtTime(plein * .5, t, .003); p.setTargetAtTime(plein, t + .012, .0435); });
        // Le grondement : la queue du marteau, renvoyée par les murs, entre deux coups.
        const b = x.createBufferSource(), e = gain(x, 0, sol);
        b.buffer = cuire(x, 'sol', .5, (n, sr) => { const h = des(77), s = Float32Array.from({ length: n }, (_, i) => (h() * 2 - 1) * .8 + Math.sin(6.2832 * 46 * i / sr) * .25); passer(s, sr, 'lowpass', 95, 1.2); passer(s, sr, 'lowpass', 130, .8); niveler([s], 1); for (let i = 0; i < n; i++) s[i] = Math.tanh(s[i] * 3); passer(s, sr, 'lowpass', 210, .7); return niveler([s], .8); });
        e.gain.setValueAtTime(0, t); e.gain.setValueAtTime(0, t + long * .22); e.gain.linearRampToValueAtTime(1, t + long * .45); e.gain.linearRampToValueAtTime(0, t + long);
        b.connect(e); b.start(t); b.stop(t + long + .01);
      }
    };
  }
  // ─── LE STUDIO : ```mdmix 120 studio. Les mêmes codes jouent des instruments, dans l'ordre de General MIDI. ───
  // `prise` : une note calculée une fois tous les trois demi-tons, puis lue plus vite ou plus lentement, comme le ferait un échantillonneur.
  const INSTRUMENTS = [
    { de: 0x00, nom: 'Piano', banque: 'piano', prise: 'piano', voile: [5200, 1500], fin: .22, n: 1.5 },
    { de: 0x04, nom: 'Piano électrique', banque: 'rhodes', prise: 'rhodes', voile: [4200, 700], fin: .16, tremolo: [5.2, .16], n: 0.75 },
    { de: 0x08, nom: 'Glockenspiel', banque: 'celesta', monte: 1, prise: 'celesta', voile: [9000, 0], fin: .5, n: 0.8 },
    { de: 0x0B, nom: 'Vibraphone', banque: 'vibraphone', prise: 'vibraphone', voile: [7000, 0], fin: .5, tremolo: [4.6, .35], n: 0.85 },
    { de: 0x0C, nom: 'Marimba', banque: 'marimba', prise: 'marimba', voile: [6000, 0], fin: .3, n: 1 },
    { de: 0x10, nom: 'Orgue', prise: 'orgue', tourne: true, voile: [3400, 500], attaque: .006, fin: .05, n: 0.65 },
    { de: 0x13, nom: 'Orgue d’église', banque: 'eglise', prise: 'orgue', tourne: true, voile: [3400, 500], attaque: .006, fin: .05, n: 0.65 },
    { de: 0x18, nom: 'Guitare acoustique', banque: 'acoustique', prise: 'acoustique', voile: [9000, 0], fin: .12, n: 2.1 },
    { de: 0x1A, nom: 'Guitare claire', banque: 'claire', prise: 'claire', voile: [7000, 0], fin: .1, n: 1.3 },
    { de: 0x1D, nom: 'Guitare saturée', banque: 'saturee', prise: 'saturee', voile: [9000, 0], fin: .05, n: 0.75 },
    { de: 0x20, nom: 'Contrebasse', prise: 'contrebasse', octave: -1, voile: [5000, 0], fin: .09, n: 2.2 },
    { de: 0x21, nom: 'Basse', prise: 'basse', octave: -1, voile: [1500, 700], fin: .06, n: 1.8 },
    { de: 0x26, nom: 'Basse synthé', octave: -1, ondes: [['epaisse', 1, 1, 0]], sous: .8, pente: 2, derive: .25, sature: 1.4, filtre: ['lowpass', 260, 2, 7, .13], env: [.003, .4, .7, .05], n: 0.6 },
    { de: 0x28, nom: 'Violons', banque: 'violons', prise: 'violons', tourne: true, voile: [4200, 700], ouvre: [.45, .09], attaque: .07, fin: .16, n: 2 },
    { de: 0x2D, nom: 'Pizzicato', banque: 'pizzicato', prise: 'pizzicato', voile: [6000, 0], fin: .25, n: 2 },
    { de: 0x2E, nom: 'Harpe', banque: 'harpe', prise: 'harpe', voile: [6000, 0], fin: .7, n: 1.6 },
    { de: 0x30, nom: 'Orchestre à cordes', banque: 'cordes', prise: 'cordes', tourne: true, voile: [3200, 600], ouvre: [.4, .16], attaque: .13, fin: .4, n: 1.9 },
    { de: 0x34, nom: 'Chœur', banque: 'choeur', prise: 'choeur', tourne: true, voile: [4800, 0], attaque: .14, fin: .35, n: 1.7 },
    { de: 0x35, nom: 'Voix de femme', banque: 'femme', prise: 'choeur', tourne: true, voile: [4800, 0], attaque: .06, fin: .14, vibrato: [5.6, 34, .22], n: 1.7, b: 1.3 },
    { de: 0x36, nom: 'Voix d’homme', banque: 'homme', monte: -1, octave: -1, prise: 'choeur', tourne: true, voile: [4800, 0], attaque: .06, fin: .14, vibrato: [5.1, 26, .28], n: 1.7, b: 1.2 },
    { de: 0x37, nom: 'Chœur', banque: 'choeur', prise: 'choeur', tourne: true, voile: [4800, 0], attaque: .14, fin: .35, n: 1.7 },
    { de: 0x38, nom: 'Trompette', banque: 'trompette', prise: 'cuivres', tourne: true, voile: [2600, 650], ouvre: [.16, .045], attaque: .025, fin: .09, n: 1.9 },
    { de: 0x39, nom: 'Trombone', banque: 'trombone', prise: 'cuivres', tourne: true, voile: [2600, 650], ouvre: [.16, .045], attaque: .025, fin: .09, n: 1.9 },
    { de: 0x3D, nom: 'Cuivres', banque: 'cuivres', prise: 'cuivres', tourne: true, voile: [2600, 650], ouvre: [.16, .045], attaque: .025, fin: .09, n: 1.9 },
    { de: 0x40, nom: 'Saxophone', banque: 'saxophone', prise: 'saxophone', tourne: true, voile: [3000, 500], ouvre: [.3, .04], attaque: .03, fin: .08, n: 1.5 },
    { de: 0x48, nom: 'Flûte', banque: 'flute', prise: 'flute', tourne: true, voile: [6000, 0], attaque: .05, fin: .1, n: 0.75 },
    { de: 0x50, nom: 'Synthé solo', fin: .13, banque: 'solo', ondes: [['nappe', 1, 1, 0], ['epaisse', 1, .4, 0]], sature: 1.1, filtre: ['lowpass', 3600, 1.1, 1.8, .16], env: [.005, .3, .8, .13], n: 1.2 },
    { de: 0x58, nom: 'Nappe', fin: .7, banque: 'nappe', ondes: [['nappe', 1, 1, 0], ['nappe', .5, .5, 0], ['sine', 1, .35, 0]], derive: .5, sature: .8, filtre: ['lowpass', 1300, .8, .45, .6], env: [.25, .5, .95, .8], n: 1.1 },
    { de: 0x60, nom: 'Nappe claire', fin: .8, banque: 'nappeclaire', ondes: [['nappe', 1, .8, 0], ['nappe', 2, .5, 4]], derive: .4, sature: .8, filtre: ['lowpass', 4600, .8, .4, .5], env: [.16, .5, .9, .9], n: 1.1 },
    { de: 0x68, nom: 'Cithare', banque: 'luth', prise: 'luth', voile: [8000, 0], fin: .3, n: 2 },
    { de: 0x6C, nom: 'Kalimba', banque: 'kalimba', prise: 'kalimba', voile: [6000, 0], fin: .5, n: 1 }
  ];
  const instrument = prog => { let r = INSTRUMENTS[0]; for (const i of INSTRUMENTS) if (i.de <= (prog & 127)) r = i; return r; };
  // Les cordes pincées. S : ce que la corde perd d'aigu à chaque tour ; pince : où le doigt l'attaque ; corps : la caisse ou le micro.
  const PINCEES = {
    acoustique: { S: .2, t60: 3.6, pince: .17, exc: .8, ongle: .12, corps: [[108, 1.6, 5], [212, 1.6, 4], [480, .9, -4], [3400, .9, 5]], lp: 11000, d: 2.8, double: .5 },
    claire: { S: .24, t60: 4.6, pince: .23, exc: .6, ongle: .04, corps: [[480, .8, -3], [2300, 1, 4]], pousse: 1.5, lp: 5600, d: 2.8, double: 1 },
    saturee: { S: .3, t60: 7, pince: .14, exc: .6, corps: [[760, .8, 6]], pousse: 26, baffle: true, lp: 5200, d: 2.8, double: 1 },
    basse: { S: .36, t60: 6, pince: .19, exc: .34, ongle: .03, corps: [[85, .8, 4], [260, .9, -3], [820, 1, 4]], pousse: 1.7, lp: 4200, d: 2.6, double: 0 },
    contrebasse: { S: .42, t60: 1.8, pince: .28, exc: .2, ongle: .05, corps: [[98, 1.2, 5], [190, 1.4, 3], [700, 1, 2]], lp: 2600, d: 1.8, double: 0 },
    harpe: { S: .3, t60: 2.8, pince: .42, exc: .32, corps: [[240, 1, 3]], lp: 7000, d: 2.6, double: .5 },
    luth: { S: .1, t60: 1.9, pince: .1, exc: .95, ongle: .12, corps: [[320, 1.4, 5], [2900, 1.2, 5]], lp: 10000, d: 1.8, double: .4 },
    pizzicato: { S: .44, t60: .5, pince: .3, exc: .28, corps: [[290, 1.3, 5], [900, 1, 2]], lp: 4500, d: .6, double: 1, joueurs: 3 }
  };
  const LAMES = {
    celesta: [[1, 2.76, 5.4, 8.9], 1.1, .25], vibraphone: [[1, 3.98, 10.6], 2.4, .1], marimba: [[1, 3.93, 9.6], .34, .5], kalimba: [[1, 5.8, 13.2], .75, .3]
  };
  // Ceux qui tiennent la note : plusieurs joueurs, chacun son vibrato. Tout fait un nombre entier de tours : la boucle ne s'entend pas.
  const TENUES = {
    violons: { joueurs: 5, vibrato: 13, ecart: 7, corps: [[300, 1.2, 3], [1000, .9, -3], [2700, 1.1, 5]], hp: 170, air: .012 },
    cordes: { joueurs: 9, vibrato: 11, ecart: 9, corps: [[260, 1, 3], [1100, .9, -3], [2500, 1, 3]], hp: 90, air: .015 },
    cuivres: { joueurs: 4, vibrato: 4, ecart: 5, corps: [[520, 1, 3], [1500, 1.1, 5]], hp: 110, air: .004 },
    saxophone: { joueurs: 1, vibrato: 11, ecart: 0, corps: [[560, 1.6, 7], [1250, 2, 5], [2700, 2, 5]], hp: 120, air: .02, carre: .55 },
    choeur: { joueurs: 7, vibrato: 15, ecart: 10, voix: [[640, 5, 1], [1080, 6, .6], [2650, 8, .22], [3400, 8, .12]], hp: 120, air: .05 }
  };

  // Un son qui doit tourner passe deux fois dans le filtre : on garde le second tour, déjà installé.
  function tourner(d, faire) { const e = new Float32Array(d.length * 2); e.set(d); e.set(d, d.length); faire(e); d.set(e.subarray(d.length)); return d; }

  function pianoter(n, sr, f, h) {
    const B = .00038 * Math.pow(f / 220, 1.3), T = 3.4 * Math.pow(220 / f, .55), pente = .1 + .17 * Math.pow(f / 220, .55);
    const modes = [];
    for (let k = 1; k < 60; k++) {
      const fk = k * f * Math.sqrt(1 + B * k * k), niv = (Math.abs(Math.sin(Math.PI * k * .123)) + .06) * Math.exp(-(k - 1) * pente); if (fk > 10000 || niv < 6e-4) break;
      modes.push([fk, niv, T / (1 + .16 * k), h()]);
    }
    return [0, 1].map(c => {
      const d = new Float32Array(n);
      modes.forEach(([fk, niv, tau, al], k) => {
        const cote = 1 + (c ? 1 : -1) * .3 * Math.sin(k * 1.9 + al * 6);
        // Trois cordes par note, presque d'accord : l'une s'éteint vite, l'autre chante longtemps.
        [[1 - .00016 - al * .00012, .78, tau * .2], [1 + .00014, .34, tau]].forEach(([r, q, ch]) => {
          const w = 6.2831853 * fk * r / sr, m = 2 * Math.cos(w), e = Math.exp(-1 / (ch * sr)); let a = -Math.sin(w) * .4, b = 0, g = niv * q * cote; const p0 = al * .9; a = Math.sin(p0 - w); b = Math.sin(p0);
          for (let i = 0; i < n && g > 4e-5; i++) { d[i] += b * g; const z = m * b - a; a = b; b = z; g *= e; }
        });
      });
      const bruitM = new Float32Array(Math.floor(sr * .06)); for (let i = 0; i < bruitM.length; i++) bruitM[i] = (h() * 2 - 1) * Math.exp(-i / (sr * .007));
      passer(bruitM, sr, 'lowpass', Math.min(5000, 900 + f * 3), .8);
      for (let i = 0; i < bruitM.length; i++) d[i] += bruitM[i] * .5 + Math.sin(i * 6.283 * 98 / sr) * Math.exp(-i / (sr * .016)) * .16;
      for (let i = 0; i < sr * .0015; i++) d[i] *= i / (sr * .0015);
      passer(d, sr, 'cloche', 190, .9, 2.5); passer(d, sr, 'cloche', 420, .9, -2.5);
      for (let i = Math.floor(n * .8); i < n; i++) d[i] *= (n - i) / (n * .2);
      return d;
    });
  }
  function pincer(n, sr, f, P, h) {
    const t = new Float32Array(n), L = sr / f - P.S, N = Math.floor(L), q = L - N, T = N + 2, brut = new Float32Array(T), ligne = new Float32Array(T);
    let bas = 0; for (let i = 0; i < T; i++) { bas += (h() * 2 - 1 - bas) * P.exc; brut[i] = bas; }
    let moy = 0; for (const v of brut) moy += v / T;
    const pince = Math.max(1, Math.round(N * (P.pince + h() * .03))); for (let i = 0; i < T; i++) ligne[i] = brut[i] - moy - (brut[(i + pince) % T] - moy) * .9;
    const perte = Math.pow(.001, 1 / (P.t60 * Math.pow(220 / f, .35) * f)); let w = 0, avant = 0;
    for (let i = 0; i < n; i++) { const a = ligne[(w - N + T * 2) % T], b = ligne[(w - N - 1 + T * 2) % T], y = a + (b - a) * q, z = (y * (1 - P.S) + avant * P.S) * perte; avant = y; ligne[w] = z; w = w + 1 === T ? 0 : w + 1; t[i] = z; }
    return t;
  }
  function corder(n, sr, f, P, h) {
    const une = c => {
      const d = new Float32Array(n);
      for (let j = 0; j < (P.joueurs || 1); j++) { const s = pincer(n, sr, f * (1 + (P.joueurs || P.double === 1 ? (h() - .5) * .0026 : 0)), P, h), o = Math.floor((P.joueurs ? h() * .014 : c * .0004 * P.double) * sr); for (let i = o; i < n; i++) d[i] += s[i - o]; }
      if (P.ongle) for (let i = 0; i < sr * .012; i++) d[i] += (h() * 2 - 1) * P.ongle * Math.exp(-i / (sr * .0022));
      passer(d, sr, 'highpass', Math.min(70, f * .7), .7); P.corps.forEach(([fq, q, g]) => passer(d, sr, 'cloche', fq * (1 + c * .035), q, g));
      niveler([d], 1);
      if (P.pousse) for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * P.pousse + .08) - .08;
      if (P.baffle) { passer(d, sr, 'highpass', 85, .7); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * 1.6); passer(d, sr, 'cloche', 420, .9, -5); passer(d, sr, 'cloche', 2600 + c * 240, 1.1, 5); passer(d, sr, 'lowpass', 4600, .7); }
      passer(d, sr, 'lowpass', P.lp, .7);
      for (let i = Math.floor(n * .85); i < n; i++) d[i] *= (n - i) / (n * .15);
      return d;
    };
    return P.double ? [une(0), une(1)] : [une(0)];
  }
  function tenir(n, sr, f, P, h) {
    const g = new Float32Array(n), d = new Float32Array(n), S = n / sr;
    for (let j = 0; j < P.joueurs; j++) {
      const cote = P.joueurs > 1 ? j / (P.joueurs - 1) : .5, vg = Math.cos(cote * 1.5708), vd = Math.sin(cote * 1.5708);
      const tours = Math.round(f * S * Math.pow(2, (h() - .5) * 2 * P.ecart / 1200)), vib = Math.round((4.9 + h() * 1.2) * S), prof = tours * P.vibrato * (.7 + h() * .6) / 1731 / (vib * 6.2832), ph = h(), pv = h() * 6.28, lent = 1 + Math.floor(h() * 3), pl = h() * 6.28, pas = tours / n;
      for (let i = 0; i < n; i++) {
        const u = i / n; let p = ph + tours * u + prof * Math.sin(6.2831853 * vib * u + pv); p -= Math.floor(p);
        let v = 2 * p - 1; if (p < pas) { const z = p / pas; v -= z + z - z * z - 1; } else if (p > 1 - pas) { const z = (p - 1) / pas; v -= z * z + z + z + 1; }
        if (P.carre) { let p2 = p + .42; if (p2 >= 1) p2 -= 1; let v2 = 2 * p2 - 1; if (p2 < pas) { const z = p2 / pas; v2 -= z + z - z * z - 1; } else if (p2 > 1 - pas) { const z = (p2 - 1) / pas; v2 -= z * z + z + z + 1; } v -= v2 * P.carre; }
        v *= 1 + .16 * Math.sin(6.2831853 * lent * u + pl); g[i] += v * vg; d[i] += v * vd;
      }
    }
    const air = Float32Array.from({ length: n }, () => h() * 2 - 1); tourner(air, e => passer(e, sr, 'bandpass', Math.min(6000, 2200 + f), .5));
    return [g, d].map(s => {
      for (let i = 0; i < n; i++) s[i] += air[i] * P.air * 14;
      if (P.voix) { const somme = new Float32Array(n); P.voix.forEach(([fq, q, niv]) => { const b = s.slice(); tourner(b, e => { passer(e, sr, 'bandpass', fq, q); }); for (let i = 0; i < n; i++) somme[i] += b[i] * niv * 3; }); for (let i = 0; i < n; i++) s[i] = somme[i] + s[i] * .05; }
      tourner(s, e => { passer(e, sr, 'highpass', Math.min(P.hp, f * .8), .7); (P.corps || []).forEach(([fq, q, db]) => passer(e, sr, 'cloche', fq, q, db)); });
      return s;
    });
  }
  function orguer(n, sr, f) {
    const S = n / sr, tirettes = [[.5, .7], [1, .9], [1.5, .55], [2, .5], [3, .22], [4, .2], [6, .06], [8, .1]], cabine = Math.round(6.4 * S);
    return [0, 1].map(c => { const d = new Float32Array(n); tirettes.forEach(([r, niv]) => { const w = 6.2831853 * Math.round(f * r * S) / n, prof = Math.min(1.6, f * r / 700); for (let i = 0; i < n; i++) { const l = 6.2831853 * cabine * i / n + c * 2.2; d[i] += Math.sin(w * i + prof * Math.sin(l)) * niv * (1 + (r > 1.4 ? .28 : .1) * Math.cos(l)); } }); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * .75); return d; });
  }
  function rhoder(n, sr, f, h) {
    const w = 6.2831853 * f / sr, d = new Float32Array(n), T = 2 * Math.pow(220 / f, .35);
    for (let i = 0; i < n; i++) { const t = i / sr, a = Math.exp(-t / T), tige = Math.exp(-t / .055) * .55 * Math.min(1, 600 / f); d[i] = Math.sin(w * i + (.35 + .95 * Math.exp(-t / .45)) * Math.sin(w * i)) * a + Math.sin(w * i + tige * Math.sin(w * 14 * i)) * a * .4; const v = d[i] * 1.1 + .28; d[i] = Math.tanh(v) - Math.tanh(.28); }
    for (let i = 0; i < sr * .02; i++) d[i] = d[i] * Math.min(1, i / (sr * .002)) + (h() * 2 - 1) * .05 * Math.exp(-i / (sr * .003));
    passer(d, sr, 'highpass', 60, .7); for (let i = Math.floor(n * .8); i < n; i++) d[i] *= (n - i) / (n * .2); return [d];
  }
  function flutter(n, sr, f, h) {
    const S = n / sr, w = 6.2831853 * Math.round(f * S) / n, vib = Math.round(5.1 * S), air = Float32Array.from({ length: n }, () => h() * 2 - 1), d = new Float32Array(n);
    tourner(air, e => { passer(e, sr, 'bandpass', f * 2, 1.4); passer(e, sr, 'highpass', 400, .7); });
    for (let i = 0; i < n; i++) { const l = Math.sin(6.2831853 * vib * i / n), p = w * i + f * .0035 / 5.1 * l; d[i] = (Math.sin(p) + .3 * Math.sin(2 * p + .4) + .13 * Math.sin(3 * p + 1) + .04 * Math.sin(4 * p)) * (1 + .1 * l) + air[i] * .55; }
    return [d];
  }
  // Une note prise au studio, à la hauteur la plus proche ; `prise` change d'une fois à l'autre.
  function enregistrer(x, I, h, prise) {
    const base = Math.round(h / 3) * 3, f = 440 * Math.pow(2, (base - 69) / 12), g = I.prise, P = PINCEES[g] || TENUES[g], s = g === 'piano' ? Math.min(4.2, 1.2 + 2.6 * Math.pow(220 / f, .5)) : g === 'rhodes' ? 2.8 : LAMES[g] ? LAMES[g][1] * 2.4 : I.tourne ? 3 : P.d, varie = PINCEES[g] ? prise : 0;
    return [cuire(x, ['studio', g, base, varie].join(), s, (n, sr) => {
      const hz = des(base * 131 + varie * 17 + g.length);
      const voies = g === 'piano' ? pianoter(n, sr, f, hz) : g === 'rhodes' ? rhoder(n, sr, f, hz) : g === 'orgue' ? orguer(n, sr, f) : g === 'flute' ? flutter(n, sr, f, hz) : PINCEES[g] ? corder(n, sr, f, P, hz) : TENUES[g] ? tenir(n, sr, f, P, hz)
        : sonnerMetal(n, sr, LAMES[g][0].map((r, i) => [f * r, [1, .34, .16, .08][i], LAMES[g][1] * Math.pow(330 / f, .3) / (1 + i * 2.6)]), hz, 2).map(d => { for (let i = 0; i < sr * .015; i++) d[i] = d[i] * Math.min(1, i / (sr * .001)) + (hz() * 2 - 1) * LAMES[g][2] * .3 * Math.exp(-i / (sr * .0025)); for (let i = Math.floor(n * .8); i < n; i++) d[i] *= (n - i) / (n * .2); return d; });
      return niveler(voies, .8);
    }), Math.pow(2, (h - base) / 12)];
  }
  // ─── LES VRAIES PRISES : mdmix-sons/, un ruban par instrument. Sans eux, les mêmes instruments sont calculés. ───
  // Chaque prise : [sa hauteur, son début, sa durée, et pour une note tenue le début et la fin de sa boucle], en secondes.
  const balise = typeof document !== 'undefined' && document.currentScript;
  const dossier = !balise || !balise.src ? '' : new URL(balise.getAttribute('data-sons') || 'mdmix-sons/', balise.src).href;
  const rubans = new Map(), lectures = {}, melange2 = { cuivres: [['trombone', 0, 61], ['trompette', 61, 999]] };
  const fichiers = b => (melange2[b] || [[b]]).map(m => m[0]);
  // Un fichier de sons se lit une fois, par une balise <script> : la seule façon qui marche aussi depuis un dossier du disque.
  function apporter(c) {
    if (racine.MDMIX_SONS && racine.MDMIX_SONS[c]) return Promise.resolve(racine.MDMIX_SONS[c]);
    const d = MDMIX.dossier === null ? dossier : MDMIX.dossier;
    return lectures[c] || (lectures[c] = new Promise((ok, non) => {
      if (!d || typeof document === 'undefined') { non(); return; }
      const e = document.createElement('script'); e.src = d + c + '.js';
      e.onload = () => { const S = racine.MDMIX_SONS && racine.MDMIX_SONS[c]; if (S) ok(S); else non(); };
      e.onerror = () => { delete lectures[c]; e.remove(); non(); };
      document.head.appendChild(e);
    }));
  }
  function ruban(x, c) {
    const cle = c + '@' + x.sampleRate; let R = rubans.get(cle);
    if (!R) {
      R = { p: null, b: null }; rubans.set(cle, R);
      R.pret = apporter(c).then(S => new Promise((ok, non) => {
        const o = Uint8Array.from(atob(S.d), z => z.charCodeAt(0)), p = x.decodeAudioData(o.buffer, ok, non); if (p && p.catch) p.catch(non);
      }).then(b => {
        // Chaque navigateur ajoute au début un peu de silence, ou l'enlève : on mesure ce décalage une fois.
        let i = 0; const v = []; for (let k = 0; k < b.numberOfChannels; k++) v.push(b.getChannelData(k)); while (i < b.length && v.every(d => Math.abs(d[i]) <= .03)) i++;
        R.ecart = i / b.sampleRate - S.t0; if (Math.abs(R.ecart) > .1) R.ecart = 0; R.p = S.p; R.a = attaques(b, S.p, R.ecart); R.b = b;
      })).catch(() => { R.rate = true; });
    }
    return R;
  }
  // Un archet, un souffle mettent du temps à sonner : pour chaque prise, l'instant où elle atteint la moitié de sa force d'attaque.
  // Sans en tenir compte, les cordes arrivent un dixième de seconde après la batterie.
  function attaques(b, p, ecart) {
    const F = b.sampleRate, pas = Math.round(F * .002), v = []; for (let k = 0; k < b.numberOfChannels; k++) v.push(b.getChannelData(k));
    return p.map(q => {
      const o = Math.round((q[1] + ecart) * F), e = []; let fort = 0;
      for (let k = 0; k < 200; k++) { let s = 0; for (const d of v) for (let j = o + k * pas; j < o + (k + 1) * pas; j++) s += (d[j] || 0) * (d[j] || 0); e.push(s); }
      const l = e.map((_, k) => Math.max(...e.slice(Math.max(0, k - 4), k + 1))); fort = Math.max(...l);
      return Math.min(.13, Math.max(0, l.findIndex(s => s >= fort / 4)) * pas / F);
    });
  }
  // Ce qu'il reste à lire et à décoder avant de jouer M ; null quand tout est là. Un fichier manqué se redemande à la fois suivante.
  function attendre(x, M, encore) {
    if (!M.studio) return null;
    const r = []; M.pistes.forEach(p => { if (p.prog < 128 && p.notes.length) { const I = instrument(p.prog); if (I.banque) fichiers(I.banque).forEach(c => { let R = ruban(x, c); if (R.rate && encore) { rubans.delete(c + '@' + x.sampleRate); R = ruban(x, c); } if (!R.b && !R.rate) r.push(R.pret); }); } });
    return r.length ? Promise.all(r) : null;
  }
  function rejouer(x, sortie, t, duree, I, h, place, sort, tot) {
    const M = melange2[I.banque], c = M ? M.find(m => h >= m[1] && h < m[2])[0] : I.banque;
    const R = ruban(x, c); if (!R.b) return false;
    h += 12 * (I.monte || 0); let d = 1e9; for (const p of R.p) d = Math.min(d, Math.abs(p[0] - h));
    const choix = R.p.filter(p => Math.abs(p[0] - h) < d + .5), P = choix[place % choix.length], v = Math.pow(2, (h - P[0]) / 12 + (sort() - .5) * 3 / 1200);
    const appui = (.86 + sort() * .12) * (place % 8 === 0 ? 1.12 : place % 4 === 0 ? 1.05 : 1), niv = .62 * (I.b || 1) * appui, a = P[3] ? .012 : .0015, o = x.createBufferSource(), e = gain(x, 0, sortie), voulu = R.a[R.p.indexOf(P)] / v;
    // La note part en avance, de la durée de son attaque ; ce qui tomberait avant `tot` se prend dans la prise, déjà lancée.
    t += sort() * .006; const juste = t; t = Math.max(Math.min(t, tot), t - voulu); const saut = (voulu - (juste - t)) * v, debut = P[1] + R.ecart + saut;
    let fin = Math.max(juste + duree * .98, t + a); if (!P[3]) fin = Math.min(fin, t + (P[2] - saut) / v);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(niv, t + a); e.gain.setValueAtTime(niv, fin); e.gain.setTargetAtTime(0, fin, I.fin / 3);
    o.buffer = R.b; o.playbackRate.value = v; o.connect(filtrer(x, 'lowpass', Math.min(17000, 6500 + 11000 * appui), .5, e));
    // Une voix ne tremble pas tout de suite : le vibrato entre après l'attaque, et jamais deux fois à la même vitesse.
    if (I.vibrato && fin - t > I.vibrato[2] + .1) {
      const w = x.createOscillator(), g = gain(x, 0, o.playbackRate), t1 = t + I.vibrato[2], arret = fin + I.fin * 3 + .05; w.frequency.value = I.vibrato[0] * (.94 + sort() * .12); w.connect(g);
      g.gain.setValueAtTime(0, t1); g.gain.linearRampToValueAtTime(v * I.vibrato[1] * Math.LN2 / 1200, t1 + .35); w.start(t1); w.stop(arret);
    }
    if (P[3]) { o.loop = true; o.loopStart = debut - saut + P[3]; o.loopEnd = debut - saut + P[4]; o.start(t, debut); o.stop(fin + I.fin * 3 + .05); } else o.start(t, debut, Math.min(P[2] - saut, (fin - t + I.fin * 3 + .05) * v));
    return true;
  }
  function interpreter(x, sortie, t, duree, prog, h, rang, tot = x.currentTime) {
    const I = instrument(prog); if (I.banque && rejouer(x, sortie, t, duree, I, h, rang || 0, des((rang || 0) * 53 + h * 7 + prog), tot)) return;
    const v = prog & 7, place = rang || 0, sort = des(place * 53 + h * 7 + prog), haut = h + 12 * (I.octave || 0);
    const [b, vitesse] = enregistrer(x, I, haut, Math.floor(sort() * 3)), o = x.createBufferSource(), e = gain(x, 0, sortie), f = 440 * Math.pow(2, (haut - 69) / 12);
    const appui = (.86 + sort() * .12) * (place % 8 === 0 ? 1.12 : place % 4 === 0 ? 1.05 : 1), niv = .26 * I.n * appui, a = I.attaque || .0015, fin = Math.max(t + duree * .98, t + a), retard = I.tourne ? sort() * .004 : sort() * .006;
    t = Math.max(Math.min(t, tot), t + retard - (a > .01 ? a / 2 : 0)); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(niv, t + a); e.gain.setValueAtTime(niv, Math.max(fin, t + a)); e.gain.setTargetAtTime(0, Math.max(fin, t + a), I.fin / 3);
    let vers = e; const arret = fin + I.fin * 3 + .05;
    if (I.tremolo) { const g = gain(x, 1 - I.tremolo[1] / 2, e), l = x.createOscillator(); l.frequency.value = I.tremolo[0]; l.connect(gain(x, I.tremolo[1] / 2, g.gain)); l.start(t); l.stop(arret); vers = g; }
    const clair = Math.max((I.voile[0] + I.voile[1] * v) * (.75 + appui * .3), f * 1.6), fi = filtrer(x, 'lowpass', clair, .6, vers);
    if (I.ouvre) { fi.frequency.setValueAtTime(Math.max(clair * I.ouvre[0], f), t); fi.frequency.setTargetAtTime(Math.min(16000, clair), t, I.ouvre[1]); }
    o.buffer = b; o.playbackRate.value = vitesse * Math.pow(2, (sort() - .5) * 4 / 1200); o.connect(fi);
    if (I.tourne) { o.loop = true; o.start(t, sort() * 2.5); } else o.start(t);
    o.stop(arret);
  }

  // La table du studio : une salle de concert, une colle légère, rien d'écrasé.
  function tableStudio(x, croche) {
    const plafond = ecraser(x, .9, 0, gain(x, .88, x.destination)), colle = x.createDynamicsCompressor();
    colle.threshold.value = -18; colle.ratio.value = 2.4; colle.knee.value = 10; colle.attack.value = .02; colle.release.value = .18;
    const garde = x.createDynamicsCompressor(); garde.threshold.value = -5; garde.ratio.value = 20; garde.knee.value = 0; garde.attack.value = .001; garde.release.value = .06; colle.connect(garde); garde.connect(gain(x, .82, plafond));
    const air = filtrer(x, 'highshelf', 7000, .7, colle), corps = filtrer(x, 'peaking', 340, .8, air); air.gain.value = 2.5; corps.gain.value = -2;
    const tout = gain(x, .8, filtrer(x, 'highpass', 30, .7, corps)), voix = gain(x, .9, tout), guitares = gain(x, .9, tout), coups = gain(x, 1, tout);
    const appui = x.createDynamicsCompressor(); appui.threshold.value = -30; appui.ratio.value = 6; appui.attack.value = .012; appui.release.value = .08; coups.connect(appui); appui.connect(gain(x, .38, air));
    const salle = x.createConvolver();
    salle.buffer = cuire(x, 'salle', 2.2, (n, sr) => [0, 1].map(c => {
      const d = new Float32Array(n), h = des(131 + c); let l = 0; const t0 = Math.floor(.019 * sr);
      for (let i = t0; i < n; i++) { const s = (i - t0) / sr; l += (h() * 2 - 1 - l) * (.12 + .55 * Math.exp(-s / .5)); d[i] = l * Math.exp(-s / .36) * Math.min(1, s / .02 + .3); }
      for (let k = 0; k < 14; k++) d[Math.floor((.009 + h() * .055) * sr)] += (h() < .5 ? -1 : 1) * .5 * Math.exp(-k * .12);
      return niveler([d], .5)[0];
    }));
    const envoi = filtrer(x, 'highpass', 260, .7, salle); salle.connect(gain(x, .3, air)); voix.connect(gain(x, .22, envoi)); guitares.connect(gain(x, .16, envoi)); coups.connect(gain(x, .1, envoi));
    return { voix, coups, guitares, sortie: plafond, regler() {}, pompe(t) { voix.gain.setTargetAtTime(.72, t, .004); voix.gain.setTargetAtTime(.9, t + .05, .05); } };
  }

  const cote = i => [0, -.3, .3, -.15, .2, -.5, .5][i % 7];

  // ═══ 3. JOUER ══════════════════════════════════════════════════════════════

  let ctx = null, maitre = null, actif = null;
  const maitres = {};
  function sono(studio = 0) {
    if (!ctx) ctx = new (racine.AudioContext || racine.webkitAudioContext)();
    if (!maitres[studio]) { const m = maitres[studio] = studio ? tableStudio(ctx) : table(ctx); m.ecran = ctx.createAnalyser(); m.ecran.fftSize = 1024; m.sortie.connect(m.ecran); }
    maitre = maitres[studio];
  }

  const session = seul => { try { navigator.audioSession.type = seul ? 'ambient' : 'playback'; } catch (e) { /* pas de réglage ici */ } };

  // Un morceau tout entier dans une table, à partir de la case `depuis` ; pour l'écoute comme pour les essais.
  function poserNotes(x, T, bus, M, muets, t0, p0, de, a, boucle) {
    const croche = 30 / M.tempo;
    if (de === p0) M.pistes.forEach((p, i) => { if (p.v) bus[i].volume.setValueAtTime(force(p.v(p0 % M.L)), x.currentTime); });
    for (let k = Math.floor(de / M.L); k <= (boucle ? Math.floor(a / M.L) : 0); k++) {
      M.pistes.forEach((p, i) => {
        if (muets.has(i)) return;
        // Le volume se règle un rien avant la note : son attaque a déjà la bonne force.
        if (p.v) for (let q = Math.max(k * M.L, Math.ceil(de * 4) / 4); q < Math.min(a, (k + 1) * M.L); q += .25) {
          bus[i].volume.setTargetAtTime(force(p.v(q % M.L)), Math.max(x.currentTime, t0 + (q - p0) * croche - .012), .006);
        }
        p.notes.forEach(n => {
          const c = k * M.L + n.c;
          if (c < de || c >= a) return;
          const t = Math.max(x.currentTime, t0 + (c - p0) * croche);
          if (p.prog > 127) { frapper(x, bus[i], t, p.prog + M.studio, n.s, n.c + i * 5, n.c); if ((n.s === 'b' || n.s === 'B') && (!p.v || p.v(n.c) > 2)) T.pompe(t, croche); }
          else sonner(x, bus[i], t, n.d * croche, p.prog + M.studio, n.h, croche * 2, n.c, Math.max(x.currentTime, t0));
        });
      });
    }
  }
  function lignes(x, T, M) {
    return M.pistes.map((p, i) => { const s = x.createStereoPanner(); const g = gain(x, p.v ? force(p.v(0)) : 1, p.prog > 127 ? T.coups : p.prog >> 3 === 3 ? T.guitares || T.voix : T.voix); s.pan.value = p.prog > 127 ? 0 : cote(i); s.connect(g); s.volume = g.gain; return s; });
  }

  if (racine.document) document.addEventListener('visibilitychange', () => { if (actif && actif.joue && !actif.pause) actif.prevoir(); });

  class Lecteur {
    constructor(src, info) { this.pos = 0; this.joue = false; this.boucle = true; this.muets = new Set(); this.vue = null; this.changer(src, info); }
    changer(src, info) {
      if (this.src === src && this.info === info) return;
      if (this.joue) this.pos = this.ici();
      this.src = src; this.info = info; this.M = lire(src, info);
      this.muets = new Set([...this.muets].filter(i => i < this.M.pistes.length));
      if (this.joue) { if (this.M.pistes.length) this.partir(null); else this.arreter(); }
    }
    // L'horloge du son avance par paliers (10 à 25 ms selon l'appareil) : la bande suit celle de l'écran, ramenée doucement vers le son.
    entendu(t) {
      const vrai = ctx.currentTime - (ctx.outputLatency || 0), h = this.horloge;
      if (!h || ctx.state !== 'running') { this.horloge = { t, s: vrai }; return vrai; }
      const dt = (t - h.t) / 1000, prevu = h.s + dt, ecart = vrai - prevu;
      h.s = Math.abs(ecart) > .1 ? vrai : prevu + ecart * (1 - Math.exp(-Math.max(0, dt) / .5)); h.t = t;
      return h.s;
    }
    ici(t = performance.now()) { return this.joue && !this.pause ? Math.max(this.p0, this.p0 + (this.entendu(t) - this.t0) / (30 / this.M.tempo)) : this.pos; }
    couper() {
      clearInterval(this.minuteur); this.attente = null;
      if (!this.bus) return;
      const g = this.g; this.bus = null;
      g.forEach(n => { n.gain.setTargetAtTime(0, ctx.currentTime, .015); setTimeout(() => n.disconnect(), 200); });
    }
    // `seul` : parti sans qu'on le demande (« autoplay »). Le mode silencieux de l'iPhone le fait alors taire.
    partir(seul, suite) {
      if (!this.M.pistes.length) return;
      if (actif && actif !== this) actif.arreter();
      actif = this;
      sono(this.M.studio); if (seul !== null) session(seul === true); ctx.resume(); this.couper();
      this.pos = this.boucle ? this.pos % this.M.L : this.pos >= this.M.L ? 0 : this.pos;
      const v = gain(ctx, 1, maitre.voix), c = gain(ctx, 1, maitre.coups), u = gain(ctx, 1, maitre.guitares);
      this.g = [v, c, u]; this.bus = lignes(ctx, { voix: v, coups: c, guitares: u }, this.M);
      // Les vraies prises se lisent une fois ; le départ les attend, douze secondes au plus, sauf si la musique joue déjà.
      const manque = attendre(ctx, this.M, !this.joue && !suite);
      if (manque && !this.joue && !suite) {
        const m = this.attente = {}; this.joue = true; this.pause = true;
        Promise.race([manque, new Promise(fini => setTimeout(fini, 12000))]).then(() => {
          if (this.attente !== m || !this.joue || actif !== this) return;
          this.joue = false; this.partir(null, true);
        });
        if (this.vue) this.vue.suivre(); return;
      }
      this.attente = null; this.pause = false;
      preparer(ctx, this.M); maitre.regler(30 / this.M.tempo);
      this.p0 = this.prevu = this.pos; this.t0 = ctx.currentTime + .08; this.joue = true; this.horloge = null;
      const prevoir = () => {
        // La page est partie (document fermé, texte redessiné sans ce bloc) : la musique aussi.
        if (this.vue && !this.vue.el.isConnected) { this.arreter(); return; }
        // Une page occupée (un diagramme qui se dessine) ne doit pas trouer la musique : six dixièmes d'avance, deux secondes quand l'onglet
        // est caché et que ses minuteries ralentissent. L'avance se prend par petits bouts, pour ne pas figer l'image.
        const cachee = racine.document && document.hidden, croche = 30 / this.M.tempo;
        const a = Math.min(this.p0 + (ctx.currentTime + (cachee ? 2 : .6) - this.t0) / croche, cachee ? Infinity : Math.max(this.prevu, this.p0 + (ctx.currentTime - this.t0) / croche) + .2 / croche);
        if (a > this.prevu) { poserNotes(ctx, maitre, this.bus, this.M, this.muets, this.t0, this.p0, this.prevu, a, this.boucle); this.prevu = a; }
      };
      this.prevoir = prevoir; prevoir(); this.minuteur = setInterval(prevoir, 40);
      if (this.vue) this.vue.suivre();
    }
    arreter() {
      if (this.joue) this.pos = this.ici();
      this.joue = false; this.couper();
      if (actif === this) actif = null;
      if (this.vue) this.vue.suivre();
    }
    aller(p) { this.pos = Math.max(0, this.boucle ? p : Math.min(p, this.M.L)); if (this.joue) { this.joue = false; this.partir(null); } else if (this.vue) this.vue.dessiner(); }
  }

  // ═══ 4. LE TEXTE EN COULEURS ═══════════════════════════════════════════════
  // La teinte est celle de la piste, la clarté dit la hauteur ; un dièse est souligné.

  const TEINTES = ['#FFC21A', '#ECE6D6', '#57C9AE', '#F07FA8', '#C3EE3C', '#86A9CF', '#E08F5C'];
  const melange = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

  function colorer(src, M) {
    const morceau = (classe, texte, style) => { const e = document.createElement('span'); e.className = classe; e.textContent = texte; if (style) e.style.color = style; return e; };
    const par = new Map(M.pistes.map((p, i) => [p.n, [p, i]])), f = document.createDocumentFragment();
    String(src).split('\n').forEach((l, n, tous) => {
      const v = par.get(n);
      if (M.volumes.has(n)) {
        const i = M.volumes.get(n).piste, T = TEINTES[(i < 0 ? 1 : i) % 7];
        for (const c of l) f.append(/[\d<>]/.test(c) ? morceau('mm-v', c, T) : c === '|' ? morceau('mm-b', c) : c);
      } else if (!v) f.append(M.fautes.has(n + ':*') ? morceau('mm-x', l) : l);
      else {
        const [p, i] = v, T = TEINTES[i % 7], hs = p.notes.map(q => q.h), bas = Math.min(...hs), haut = Math.max(...hs);
        const code = morceau('mm-code', l.slice(0, 2)); code.style.background = T; f.append(code);
        const h = new Map(); p.notes.forEach(q => h.set(p.cases[q.c][1], q.h));
        for (let k = 2; k < l.length; k++) {
          const c = l[k];
          if (h.has(k)) { const q = haut > bas ? (h.get(k) - bas) / (haut - bas) : .5; f.append(morceau(c >= 'A' && c <= 'Z' ? 'mm-n mm-d' : 'mm-n', c, melange(T, '#FFFFFF', q * .55))); }
          else if (c === '|') f.append(morceau(M.fautes.has(n + ':' + k) ? 'mm-x' : 'mm-b', c));
          else if (c === ' ') f.append(morceau('mm-b', '·'));
          else f.append(morceau('mm-t', c, melange(T, '#111111', .45)));
        }
      }
      if (n < tous.length - 1) f.append('\n');
    });
    return f;
  }

  // ═══ 5. LA BANDE ═══════════════════════════════════════════════════════════

  const ROUGE = '#FF2E17', NOIR = '#0E0E0D', OS = '#ECE6D6';
  const POLICE = '"DIN Condensed","Haettenschweiler","Impact","Arial Narrow",sans-serif';
  // La tenue d'une note prend la trame de sa piste, comme une photocopie : lisible sans les couleurs.
  const trames = {};
  function trame(ctx2, i, encre, fond) {
    const cle = i % 7 + encre + fond;
    if (!trames[cle]) {
      const c = document.createElement('canvas'), k = 2; c.width = c.height = 8 * k;
      const g = c.getContext('2d'); g.scale(k, k);
      if (fond) { g.fillStyle = fond; g.fillRect(0, 0, 8, 8); }
      g.fillStyle = g.strokeStyle = encre; g.lineWidth = 2.6;
      const trait = (...l) => { g.beginPath(); for (let j = 0; j < l.length; j += 4) { g.moveTo(l[j], l[j + 1]); g.lineTo(l[j + 2], l[j + 3]); } g.stroke(); };
      [() => trait(-2, 10, 10, -2, -6, 6, 6, -6, 2, 14, 14, 2),
       () => { g.fillRect(0, 0, 8, 2); g.fillRect(0, 4, 8, 2); },
       () => { for (const [a, b] of [[2, 2], [6, 6]]) { g.beginPath(); g.arc(a, b, 1.6, 0, 7); g.fill(); } },
       () => { g.fillRect(0, 0, 3, 8); g.fillRect(5, 0, 1, 8); },
       () => { g.fillRect(0, 0, 4, 4); g.fillRect(4, 4, 4, 4); },
       () => trait(-2, -2, 10, 10, 6, -2, 14, 6, -6, 2, 6, 14),
       () => { g.fillRect(0, 0, 8, 1.6); g.fillRect(0, 0, 1.6, 8); }][i % 7]();
      trames[cle] = c;
    }
    const p = ctx2.createPattern(trames[cle], 'repeat');
    p.setTransform(new DOMMatrix([.5, 0, 0, .5, 0, 0]));
    return p;
  }
  // Une note : la lettre frappée dans un bloc plein, puis sa tenue en trame.
  function bloc(g, x, y, w, h, tete, i, encre, fond, lettre, corps) {
    g.fillStyle = encre; g.fillRect(x, y, tete, h);
    if (w > tete) {
      g.save(); g.translate(x + tete, y); g.fillStyle = trame(g, i, encre, ''); g.fillRect(0, 0, w - tete, h); g.restore();
      g.fillStyle = encre; g.fillRect(x + tete, y, w - tete, 2); g.fillRect(x + tete, y + h - 2, w - tete, 2); g.fillRect(x + w - 2, y, 2, h);
    }
    if (h >= 14) { g.fillStyle = fond; g.font = '700 ' + corps + 'px ' + POLICE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lettre, x + tete / 2, y + h / 2 + corps * .09); }
  }
  // Une piste dont le volume bouge : la note maigrit avec lui, et son profil court au sol.
  const taille = (p, c) => p.v ? .3 + .7 * Math.min(1.25, p.v(c) / NORMAL) : 1;
  function profil(g, p, X, sol, haut, a, b, couleur) {
    g.beginPath(); g.moveTo(X(a), sol);
    for (let c = a; c < b; c += .25) { const y = sol - p.v(c) / 9 * haut; g.lineTo(X(c), y); if (Math.abs(p.v(c + .249) - p.v(c)) > .8) g.lineTo(X(c + .25), y); }
    g.lineTo(X(b), sol - p.v(b - .001) / 9 * haut); g.lineTo(X(b), sol); g.closePath(); g.fillStyle = couleur; g.fill();
  }
  let grain = null;
  function salir(g, W, H, dx) {
    if (!grain) {
      grain = document.createElement('canvas'); grain.width = grain.height = 256;
      const q = grain.getContext('2d'), h = des(5);
      q.fillStyle = OS;
      for (let i = 0; i < 520; i++) { q.globalAlpha = .05 + h() * .22; const t = h() < .94 ? 1 : 2.5; q.fillRect(h() * 256, h() * 256, t, t); }
      q.globalAlpha = .07; for (let i = 0; i < 5; i++) q.fillRect(h() * 256, 0, 1, 256);
    }
    const p = g.createPattern(grain, 'repeat'); p.setTransform(new DOMMatrix([1, 0, 0, 1, dx, 0])); g.fillStyle = p; g.fillRect(0, 0, W, H);
  }

  const COPIER = 'M9 9h11v12H9zM15 9V3H4v12h5';
  class Vue {
    constructor(el, lecteur) {
      this.el = el; this.lecteur = lecteur; lecteur.vue = this;
      const calme = racine.matchMedia ? racine.matchMedia('(prefers-reduced-motion:reduce)') : null;
      this.calme = () => !!(calme && calme.matches);
      this.monter();
    }
    monter() {
      const f = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; };
      const bouton = (c, t, geste) => {
        const b = f('button', c, t); b.type = 'button';
        b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); geste(b); });
        return b;
      };
      const L = this.lecteur, tete = f('div', 'mm-tete'), marque = f('span', 'mm-marque'), barre = f('i', '', '|');
      marque.append('md', barre, 'mix', f('small', 'mm-version', VERSION)); marque.setAttribute('translate', 'no');
      this.tempo = f('span', 'mm-tempo');
      this.jouer = bouton('mm-jouer', dire('Écouter'), () => L.joue ? L.arreter() : L.partir());
      const icone = this.icone = (b, mot, trait) => { b.title = dire(mot); b.setAttribute('aria-label', b.title); b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="' + trait + '"/></svg>'; };
      const debut = bouton('mm-debut', '', () => L.aller(0)); icone(debut, 'Au début', 'M5 4v16M20 5 10 12l10 7z');
      this.boucle = bouton('mm-boucle', '', b => { if (L.joue) L.pos = L.ici() % L.M.L; L.boucle = !L.boucle; b.setAttribute('aria-pressed', L.boucle); if (L.joue) { L.joue = false; L.partir(); } else this.dessiner(); });
      icone(this.boucle, 'En boucle', 'M4 12V6h15M15 2l4 4-4 4M20 12v6H5M9 22l-4-4 4-4'); this.boucle.setAttribute('aria-pressed', L.boucle);
      tete.append(marque, this.tempo, this.jouer, debut, this.boucle);
      // Sortir : deux fichiers, sous la barre. Pas sur une diapositive, ni là où l'hôte ne sait pas donner un fichier.
      this.sorties = f('div', 'mm-sorties'); this.sorties.hidden = true;
      if (MDMIX.livrer && !this.el.closest('.slide')) {
        this.copie = bouton('mm-copier', '', () => this.copier()); icone(this.copie, 'Copier le morceau', COPIER); tete.append(this.copie);
        this.sortir = bouton('mm-sortir', '', b => { this.sorties.hidden = !this.sorties.hidden; b.setAttribute('aria-expanded', !this.sorties.hidden); });
        icone(this.sortir, 'Exporter', 'M12 16V3M6 9l6-6 6 6M4 14v7h16v-7'); this.sortir.setAttribute('aria-expanded', 'false'); tete.append(this.sortir);
        for (const [genre, mot] of [['wav', 'Le son, prêt à écouter'], ['midi', 'Les notes, pour GarageBand ou Logic']]) {
          const b = bouton('mm-' + genre, '', () => this.exporter(genre, b)); b.append(f('b', '', genre.toUpperCase()), f('span', '', dire(mot))); this.sorties.append(b);
        }
      }
      this.bande = f('div', 'mm-bande'); this.toile = f('canvas');
      this.toile.setAttribute('role', 'img'); this.toile.setAttribute('aria-label', dire('La bande de musique, qui se déroule de droite à gauche'));
      this.etiquettes = f('div', 'mm-pistes'); this.bande.append(this.toile, this.etiquettes);
      this.avis = f('div', 'mm-avis');
      this.texte = f('div', 'mm-texte'); this.texte.setAttribute('translate', 'no');
      this.el.replaceChildren(tete, this.sorties, this.bande, this.avis, this.texte);
      this.el.classList.add('mm-pret');
      this.g = this.toile.getContext('2d');
      this.relire(); this.toucher();
      if (racine.ResizeObserver) { this.suivi = new ResizeObserver(() => { if (this.bande.clientWidth && this.bande.clientWidth !== this.W) { this.taille(); this.dessiner(); } }); this.suivi.observe(this.bande); }
    }
    // Le bloc entier, clôtures et tempo compris : prêt à coller dans un document, ou dans une demande à un assistant.
    async copier() {
      const i = [this.el.getAttribute('data-tempo'), this.el.hasAttribute('data-studio') && 'studio', this.el.hasAttribute('data-autoplay') && 'autoplay'].filter(Boolean);
      try { await MDMIX.copier(['```mdmix', ...i].join(' ') + '\n' + this.lecteur.src + '\n```\n'); } catch (e) { return; }
      this.icone(this.copie, 'Copié', 'M4 13l5 5L20 6'); clearTimeout(this.copieVue);
      this.copieVue = setTimeout(() => this.icone(this.copie, 'Copier le morceau', COPIER), 1800);
    }
    async exporter(genre, b) {
      const L = this.lecteur, boutons = this.sorties.querySelectorAll('button'), mot = b.lastChild, avant = mot.textContent, titre = titreDe(this.el);
      boutons.forEach(x => { x.disabled = true; }); mot.textContent = dire('Préparation…');
      try {
        await new Promise(fini => setTimeout(fini, 30));   // le mot s'affiche avant le calcul
        const M = L.M, muets = new Set(L.muets), octets = genre === 'wav' ? await wav(M, muets, v => { mot.textContent = dire('Préparation…') + ' ' + Math.round(v * 100) + ' %'; }) : midi(M, muets, titre);
        await MDMIX.livrer(new Blob([octets], { type: genre === 'wav' ? 'audio/wav' : 'audio/midi' }), titre + (genre === 'wav' ? '.wav' : '.mid'), b);
        mot.textContent = avant;
      } catch (e) { mot.textContent = dire(e && e.mot || 'Impossible de préparer ce fichier.'); setTimeout(() => { mot.textContent = avant; }, 6000); }
      boutons.forEach(x => { x.disabled = !L.M.pistes.length; });
    }
    relire() {
      const L = this.lecteur, M = L.M;
      this.tempo.textContent = '♩ ' + M.tempo;
      this.avis.textContent = M.avis.slice(0, 2).map(expliquer).join(' ') + (M.avis.length > 2 ? ' +' + (M.avis.length - 2) : '');
      this.avis.hidden = !M.avis.length;
      this.texte.replaceChildren(colorer(L.src, M));
      this.taille();
      this.etiquettes.replaceChildren(...M.pistes.map((p, i) => {
        const b = document.createElement('button'); b.type = 'button';
        b.textContent = p.prog.toString(16).toUpperCase().padStart(2, '0') + ' ' + nomDe(p.prog + (M.studio || 0));
        b.style.top = 28 + i * this.LH + 'px'; b.style.background = TEINTES[i % 7];
        b.title = dire('Couper ou remettre cette piste'); b.setAttribute('aria-pressed', L.muets.has(i));
        b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (L.muets.has(i)) L.muets.delete(i); else L.muets.add(i); b.setAttribute('aria-pressed', L.muets.has(i)); if (L.joue) { L.pos = L.ici(); L.joue = false; L.partir(); } else this.dessiner(); });
        return b;
      }));
      this.suivre();
    }
    taille() {
      const n = Math.max(1, this.lecteur.M.pistes.length), r = Math.min(3, racine.devicePixelRatio || 1);
      this.W = this.bande.clientWidth || 640; this.el.classList.toggle('mm-etroit', this.W < 518); this.el.classList.toggle('mm-mini', this.W < 325);   // cinq boutons : le nom laisse sa place
      this.pas = Math.min(46, Math.max(26, this.W / 22)); this.LH = Math.round(Math.min(84, Math.max(50, 420 / n))); this.H = 24 + n * this.LH + 38;
      this.toile.width = Math.round(this.W * r); this.toile.height = Math.round(this.H * r); this.toile.style.height = this.H + 'px';
      this.g.setTransform(r, 0, 0, r, 0, 0); this.r = r;
    }
    suivre() {
      const L = this.lecteur;
      this.jouer.textContent = L.joue ? L.pause ? '…' : dire('Pause') : dire('Écouter'); this.jouer.setAttribute('aria-pressed', L.joue);
      this.jouer.disabled = !L.M.pistes.length; if (this.sortir) this.sortir.disabled = this.jouer.disabled;
      this.dessiner();
      if (!L.joue || this.tourne) return;
      this.tourne = true;
      const image = t => {
        if (!L.joue || L.vue !== this) { this.tourne = false; return; }
        if (!L.boucle && L.ici() >= L.M.L + 2) { this.tourne = false; L.arreter(); L.pos = 0; this.dessiner(); return; }
        this.dessiner(t); requestAnimationFrame(image);
      };
      requestAnimationFrame(image);
    }
    dessiner(t) {
      const { g, W, H, LH, pas, lecteur: L } = this, M = L.M, P = L.ici(t), haut0 = 24, bas0 = H - 38;
      const tete0 = Math.round(W * .3), page = Math.max(4, Math.floor((W - tete0) / pas) - 1);
      // Animations réduites : la bande avance page par page, et c'est le repère qui bouge.
      const base = this.calme() ? Math.floor(P / page) * page : P, X = c => tete0 + (c - base) * pas, tete = X(P);
      g.fillStyle = NOIR; g.fillRect(0, 0, W, H); salir(g, W, H, -(base * pas) % 256);
      const k0 = Math.max(0, Math.floor((base - tete0 / pas - 8) / M.L)), k1 = L.boucle ? Math.floor((base + (W - tete0) / pas) / M.L) : 0;
      // La règle graduée : une encoche par croche, un numéro par mesure.
      g.fillStyle = '#6A675D';
      for (let c = Math.max(0, Math.floor(base - tete0 / pas)); X(c) < W; c++) g.fillRect(X(c), haut0 - (c % 2 ? 4 : 8), 1.5, c % 2 ? 4 : 8);
      g.font = '700 19px ' + POLICE; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      for (let k = k0; k <= k1; k++) M.barres.forEach((b, j) => {
        const bx = X(k * M.L + b); if (bx < -40 || bx > W || (j === M.barres.length - 1 && L.boucle)) return;
        g.fillStyle = '#3A382F'; g.fillRect(bx - 1, haut0, j ? 1.5 : 4, bas0 - haut0);
        if (j < M.barres.length - 1) { g.fillStyle = '#A8A496'; g.fillText(String(j + 1).padStart(2, '0'), bx + 5, 17); }
      });
      let coup = 9;
      M.pistes.forEach((p, i) => {
        const y0 = haut0 + i * LH, hs = p.notes.map(n => n.h), bas = Math.min(...hs), haut = Math.max(...hs), mu = L.muets.has(i), bat = p.prog > 127;
        if (i) { g.fillStyle = '#2A2822'; g.fillRect(0, y0, W, 1); }
        const plein = Math.min(28, LH * .46), utile = LH - 12;
        if (p.v) for (let k = k0; k <= k1; k++) { const a = k * M.L; g.globalAlpha = mu ? .12 : .34; profil(g, p, c => X(a + c), y0 + LH - 1, LH * .5, 0, M.L, TEINTES[i % 7]); g.globalAlpha = 1; }
        for (let k = k0; k <= k1; k++) for (const n of p.notes) {
          const c = k * M.L + n.c, x = X(c), w = (bat ? 1 : n.d) * pas - 3;
          if (bat && !mu && L.joue && P >= c && (n.s === 'b' || n.s === 'B')) coup = Math.min(coup, P - c);
          if (x > W || x + w < 0) continue;
          // Une note monte avec sa hauteur ; un coup, lui, est un bloc planté au sol, haut comme il est fort.
          const h = Math.max(9, plein * taille(p, n.c)), hh = bat ? Math.max(8, utile * n.h * Math.min(1, taille(p, n.c))) : h, y = bat ? y0 + LH - 6 - hh : y0 + LH - 6 - h - (haut > bas ? (n.h - bas) / (haut - bas) : .4) * (utile - h - 4);
          const vif = L.joue && P >= c && P < c + n.d, passe = (L.joue || P > 0) && P >= c + (bat ? 1 : n.d), T = TEINTES[i % 7];
          g.globalAlpha = mu ? .18 : passe ? .4 : 1;
          if (passe) { g.strokeStyle = T; g.lineWidth = 1.5; g.strokeRect(x + 1, y + 1, w - 2, hh - 2); }
          else if (vif) bloc(g, x - 2, y - 3, w + 4, hh + 6, Math.min(pas - 3, w) + 4, i, '#FFFFFF', NOIR, n.s, Math.min(30, hh * .95));
          else bloc(g, x, y, w, hh, Math.min(pas - 3, w), i, T, NOIR, n.s, Math.min(26, hh * .9));
          g.globalAlpha = 1;
        }
      });
      // Le son lui-même, en bas : l'oscilloscope.
      g.fillStyle = '#050505'; g.fillRect(0, bas0, W, H - bas0); g.fillStyle = '#2A2822'; g.fillRect(0, bas0, W, 1);
      g.strokeStyle = L.joue ? ROUGE : '#5B584E'; g.lineWidth = 1.5; g.beginPath();
      const my = (bas0 + H) / 2;
      if (L.joue && maitre) {
        const d = this.onde || (this.onde = new Uint8Array(maitre.ecran.fftSize)); maitre.ecran.getByteTimeDomainData(d);
        for (let i = 0; i < d.length; i += 3) { const x = i / d.length * W, y = my + Math.max(-17, Math.min(17, (d[i] - 128) / 128 * 24)); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      } else { g.moveTo(0, my); g.lineTo(W, my); }
      g.stroke();
      g.fillStyle = ROUGE; g.fillRect(tete - 1.5, 0, 3, bas0); g.fillRect(tete - 7, 0, 14, 7);
      // Le marteau secoue l'image : quelques tranches se décalent un instant.
      const secousse = 1 - coup * (30 / M.tempo) / .11;
      if (secousse > 0 && !this.calme()) {
        const h = des(1 + Math.floor(P - coup + .5)), r = this.r;
        for (let i = 0; i < 4; i++) {
          const y = Math.floor(h() * (bas0 - 20)), e = 6 + Math.floor(h() * 20), dx = (h() - .5) * 34 * secousse;
          g.drawImage(this.toile, 0, y * r, W * r, e * r, dx, y, W, e);
        }
      }
      this.marquer(P);
    }
    // La colonne jouée s'allume aussi dans le texte.
    marquer(P) {
      const L = this.lecteur, c = Math.floor(P) % L.M.L;
      if (this.colonne === c && this.jouait === L.joue) return;
      this.colonne = c; this.jouait = L.joue;
      // Mesurer d'abord, changer ensuite : dans l'autre ordre, la page se recalcule au milieu d'une image.
      const t = this.texte, vus = [], rangs = L.joue && t.offsetParent ? this.rangs() : null; let g = null;
      if (rangs) L.M.pistes.forEach(p => { const x = p.cases[c], e = x && rangs[p.n] && rangs[p.n][x[1]]; if (e) vus.push(e); });
      if (vus.length) { const x = vus[0].offsetLeft, d = t.scrollLeft; if (x < d + 30 || x > d + t.clientWidth - 60) g = x - 60; }
      (this.vifs || []).forEach(e => e.classList.remove('mm-vif')); vus.forEach(e => e.classList.add('mm-vif')); this.vifs = vus;
      if (g !== null) t.scrollLeft = g;
    }
    rangs() {
      if (this.rangsDe === this.texte.firstChild) return this.rangsLus;
      const r = []; let n = 0, k = 0;
      this.texte.childNodes.forEach(e => {
        const t = e.textContent;
        if (e.nodeType === 1) { (r[n] = r[n] || [])[k] = e; k += t.length; }
        else for (const c of t) { if (c === '\n') { n++; k = 0; } else k++; }
      });
      this.rangsDe = this.texte.firstChild; return (this.rangsLus = r);
    }
    toucher() {
      const L = this.lecteur, t = this.toile; let doigt = null;
      t.addEventListener('pointerdown', e => { if (e.button) return; doigt = { x: e.clientX, p: L.ici(), j: L.joue }; MDMIX.tenir(true); try { t.setPointerCapture(e.pointerId); } catch (x) { /* un doigt simulé */ } });
      t.addEventListener('pointermove', e => {
        if (!doigt) return;
        const dx = e.clientX - doigt.x;
        if (!doigt.tire && Math.abs(dx) < 5) return;
        if (!doigt.tire) { doigt.tire = true; if (L.joue) L.arreter(); }
        L.aller(doigt.p - dx / this.pas);
      });
      const fin = () => { if (!doigt) return; const d = doigt; doigt = null; MDMIX.tenir(false); if (d.tire && d.j) L.partir(); };
      t.addEventListener('pointerup', fin); t.addEventListener('pointercancel', fin);
      t.addEventListener('click', e => e.stopPropagation());
    }
  }

  // ═══ 6. LA PLANCHE — tout le morceau sur papier, pour le PDF, Word, les livres et les vignettes ═══

  function planche(M, largeur) {
    const W = largeur || 1600, marge = 40, cale = 190, encre = '#141412', papier = '#F1ECDF';
    const systemes = []; let de = 0;
    while (de < M.L) {   // des lignes de 32 cases, coupées sur une barre
      const bornes = M.barres.filter(b => b > de && b <= de + 32), a = bornes.length ? bornes[bornes.length - 1] : Math.min(M.L, de + 32);
      systemes.push([de, a]); de = a;
    }
    const montres = systemes.slice(0, 12), LH = 52, SH = Math.max(1, M.pistes.length) * LH + 34, H = 110 + montres.length * SH + 20;
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    const pas = (W - marge * 2 - cale) / Math.max(16, ...montres.map(([a, b]) => b - a));
    g.fillStyle = papier; g.fillRect(0, 0, W, H);
    g.fillStyle = encre; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = '700 74px ' + POLICE;
    g.fillText('md', marge, 82); let x = marge + g.measureText('md').width + 6;
    g.fillStyle = ROUGE; g.fillRect(x, 22, 9, 70); x += 15; g.fillStyle = encre; g.fillText('mix', x, 82);
    g.textAlign = 'right'; g.font = '700 40px ' + POLICE; g.fillText('♩ ' + M.tempo, W - marge, 80);
    montres.forEach(([a, b], s) => {
      const y1 = 110 + s * SH;
      M.pistes.forEach((p, i) => {
        const y0 = y1 + 20 + i * LH, hs = p.notes.map(n => n.h), bas = Math.min(...hs), haut = Math.max(...hs), bat = p.prog > 127;
        g.fillStyle = encre; g.fillRect(marge, y0 + 13, cale - 14, 26);
        g.fillStyle = papier; g.font = '700 20px ' + POLICE; g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillText(p.prog.toString(16).toUpperCase().padStart(2, '0') + '  ' + nomDe(p.prog + (M.studio || 0)), marge + 8, y0 + 28, cale - 30);
        g.fillStyle = '#B9B3A2'; g.fillRect(marge + cale, y0 + LH - 1, (b - a) * pas, 1);
        if (p.v) profil(g, p, c => marge + cale + (c - a) * pas, y0 + LH - 1, LH * .5, a, b, '#CFC8B4');
        p.notes.forEach(n => {
          const d = bat ? 1 : n.d, debut = Math.max(a, n.c), fin = Math.min(b, n.c + d);
          if (fin <= debut) return;
          const h = bat ? Math.max(8, (LH - 8) * n.h * Math.min(1, taille(p, n.c))) : Math.max(9, Math.min(30, 26 * taille(p, n.c))), y = bat ? y0 + LH - 3 - h : y0 + LH - 4 - h - (haut > bas ? (n.h - bas) / (haut - bas) : .4) * (LH - h - 8);
          bloc(g, marge + cale + (debut - a) * pas + 1, y, (fin - debut) * pas - 3, h, debut === n.c ? Math.min(pas - 3, (fin - debut) * pas - 3) : 0, i, encre, papier, debut === n.c ? n.s : '', Math.min(24, h * .9));
        });
      });
      M.barres.forEach((m, j) => {
        if (m < a || m > b) return;
        const bx = marge + cale + (m - a) * pas; g.fillStyle = '#8C8778'; g.fillRect(bx - 1, y1 + 4, 1.5, SH - 14);
        if (m < b && j < M.barres.length - 1) { g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '700 17px ' + POLICE; g.fillText(String(j + 1).padStart(2, '0'), bx + 4, y1 + 16); }
      });
    });
    if (montres.length < systemes.length) { g.fillStyle = encre; g.font = '700 30px ' + POLICE; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText('…', W - marge, H - 12); }
    return c;
  }

  // ═══ 6 bis. SORTIR — le son en WAV, les notes en MIDI. Une piste coupée ne sort pas. ═══

  // Ce que l'oreille entend, calculé d'un trait, sans attendre la lecture : 16 bits, stéréo, la fin du son comprise.
  const TROP_LONG = 600;
  async function wav(M, muets = new Set(), avance = () => {}) {
    const croche = 30 / M.tempo, duree = M.L * croche, avant = .05, queue = 3, F = ctx && ctx.sampleRate === 44100 ? 44100 : 48000;
    if (duree > TROP_LONG) throw Object.assign(new Error('trop long'), { mot: 'Ce morceau dépasse 10 minutes. Exportez plutôt ses notes, en MIDI.' });
    const x = new (racine.OfflineAudioContext || racine.webkitOfflineAudioContext)(2, Math.ceil(F * (avant + duree + queue)), F);
    const manque = attendre(x, M, true); if (manque) await Promise.race([manque, new Promise(fini => setTimeout(fini, 30000))]);
    preparer(x, M);
    const T = M.studio ? tableStudio(x, croche) : table(x, croche);
    // Les notes se posent par tranches de quatre secondes, juste avant leur tour : toutes d'un coup, un long morceau n'en finirait pas.
    const bus = lignes(x, T, M), tranche = x.suspend ? Math.max(1, Math.ceil(4 / croche)) : M.L, poser = c => poserNotes(x, T, bus, M, muets, avant, 0, c, Math.min(M.L, c + tranche), false);
    poser(0);
    for (let c = tranche; c < M.L; c += tranche) x.suspend(c * croche - .2).then(() => { avance(c / M.L); poser(c); x.resume(); });
    const b = await x.startRendering(), g = b.getChannelData(0), d = b.getChannelData(1), de = Math.round(avant * F);
    let a = b.length; while (a > de && Math.abs(g[a - 1]) < .003 && Math.abs(d[a - 1]) < .003) a--;   // sous −50 dB, le silence
    if (a <= de) throw new Error('silence');
    const n = Math.max(a - de, Math.round(duree * F)), fondu = Math.round(Math.min(.3, (n - duree * F) / F + .01) * F), o = new DataView(new ArrayBuffer(44 + n * 4));
    const mot = (k, s) => { for (let i = 0; i < 4; i++) o.setUint8(k + i, s.charCodeAt(i)); };
    mot(0, 'RIFF'); o.setUint32(4, 36 + n * 4, true); mot(8, 'WAVE'); mot(12, 'fmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 2, true);
    o.setUint32(24, F, true); o.setUint32(28, F * 4, true); o.setUint16(32, 4, true); o.setUint16(34, 16, true); mot(36, 'data'); o.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) {
      const k = de + i, f = 32767 * Math.min(1, (n - i) / fondu);
      for (let v = 0; v < 2; v++) o.setInt16(44 + i * 4 + v * 2, k < b.length ? Math.round(Math.max(-1, Math.min(1, (v ? d : g)[k])) * f) : 0, true);
    }
    return new Uint8Array(o.buffer);
  }

  // Les sons d'usine n'existent dans aucun logiciel : chacun prend l'instrument le plus proche de General MIDI, à sa hauteur entendue.
  const VOISINS = [[114], [14], [18], [30, 0, 7], [38, -12], [50], [54], [80], [87], [76], [81], [89, -12], [100], [107], [113], [103]];
  const PEAUX = { b: 36, t: 38, s: 42, c: 46, p: 45, d: 49 }, OUTILS = { b: 36, t: 38, s: 42, c: 54, p: 45, d: 56 };
  const TOMS = [41, 43, 45, 47, 48, 50], TOLES = [77, 76, 68, 67, 53, 81], CAISSES = [16, 0, 8, 0, 16, 8, 16, 24];
  function midi(M, muets = new Set(), titre = '') {
    const NOIRE = 480, pas = NOIRE / 2, fin = Math.round(M.L * pas), octets = [];
    const long = v => { const r = [v & 127]; while (v >>= 7) r.unshift(v & 127 | 128); return r; };
    const texte = (genre, s) => { const c = Array.from(s, z => z.charCodeAt(0)); return [255, genre, ...long(c.length), ...c]; };
    // Les noms de piste s'écrivent sans accents : le format n'en connaît pas, et chaque logiciel les lirait à sa façon.
    const simple = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").replace(/œ/g, 'oe'), pur = s => /^[ -~]+$/.test(s);
    const bloc4 = (nom, d) => { octets.push(...Array.from(nom, z => z.charCodeAt(0)), d.length >>> 24, d.length >> 16 & 255, d.length >> 8 & 255, d.length & 255); for (const v of d) octets.push(v); };
    const piste = evs => {
      const d = []; let t = 0; evs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);   // au même instant : les réglages, les fins, puis les débuts
      evs.forEach(([q, , e]) => { d.push(...long(q - t), ...e); t = q; }); d.push(...long(Math.max(0, fin - t)), 255, 47, 0); bloc4('MTrk', d);
    };
    const jouees = M.pistes.map((p, i) => [p, i]).filter(([p, i]) => p.notes.length && !muets.has(i));
    bloc4('MThd', [0, 1, 0, jouees.length + 1, NOIRE >> 8, NOIRE & 255]);
    const us = Math.round(6e7 / M.tempo), tete = [[0, 0, texte(3, pur(simple(titre)) ? simple(titre) : 'md-mix')], [0, 0, [255, 81, 3, us >> 16, us >> 8 & 255, us & 255]]];
    let chiffre = '';
    for (let j = 0; j + 1 < M.barres.length; j++) {
      const w = M.barres[j + 1] - M.barres[j]; if (!w || w > 64) continue;
      const [haut, bas] = w % 8 === 0 ? [4, 2] : w % 2 ? [w, 3] : [w / 2, 2], c = haut + '/' + bas;
      if (c !== chiffre) tete.push([M.barres[j] * pas, 0, [255, 88, 4, haut, bas, 24, 8]]); chiffre = c;
    }
    piste(tete);
    let canal = 0;
    jouees.forEach(([p, i]) => {
      const bat = p.prog > 127, I = M.studio && !bat ? instrument(p.prog) : null, lieu = p.prog >> 4 & 7, peaux = M.studio || lieu === 1;
      const k = bat ? 9 : canal++ % 15, c = bat || k < 9 ? k : k + 1, V = VOISINS[p.prog >> 3 & 15];
      const prog = bat ? CAISSES[lieu] : I ? p.prog : V[0], monte = bat ? 0 : I ? 12 * ((I.banque ? I.monte : I.octave) || 0) : V[1] || 0;
      const nom = p.prog.toString(16).toUpperCase().padStart(2, '0') + ' ', dit = simple(nomDe(p.prog + (M.studio || 0)));
      const evs = [[0, 0, texte(3, nom + (pur(dit) ? dit : nomDe(p.prog + (M.studio || 0), 'en')))], [0, 0, [192 | c, prog]], [0, 0, [176 | c, 7, 100]], [0, 0, [176 | c, 10, bat ? 64 : 64 + Math.round(63 * cote(i))]]];
      // Le volume écrit devient l'« expression » : 100 est le 7 du texte.
      let dernier = -1; const regle = (q, v) => { const e = Math.max(0, Math.min(127, Math.round(100 * Math.sqrt(force(v))))); if (e !== dernier) evs.push([q, 0, [176 | c, 11, e]]); dernier = e; };
      if (p.v) for (let q = 0; q < M.L; q += .25) regle(Math.round(q * pas), p.v(q)); else regle(0, NORMAL);
      p.notes.forEach(n => {
        const q = Math.round(n.c * pas), lettre = n.s.toLowerCase(), rang = lettre.charCodeAt(0) - 97, temps = n.c % 8 === 0 ? 1.1 : n.c % 4 === 0 ? 1.04 : 1;
        const hs = bat ? [(peaux ? PEAUX : OUTILS)[lettre] || (M.studio ? TOMS : TOLES)[Math.floor(rang * 6 / 26)]] : !I && V[2] ? [n.h, n.h + V[2]] : [n.h];
        const f = bat ? (n.s < 'a' ? 120 : lettre === 's' ? 82 : 98) : Math.round(88 * temps), d = bat ? pas / 2 : Math.round(n.d * pas) - 10;
        hs.forEach(h => { const m = Math.max(0, Math.min(127, h + monte)); evs.push([q, 2, [144 | c, m, f]], [Math.min(fin, q + d), 1, [128 | c, m, 0]]); });
      });
      piste(evs);
    });
    return Uint8Array.from(octets);
  }

  // Le nom du fichier : le titre juste au-dessus du morceau.
  function titreDe(el) {
    let t = ''; document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(h => { if (h.compareDocumentPosition(el) & 4 && h.textContent.trim()) t = h.textContent; });
    return t.replace(/[\/\\:*?"<>|#\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim() || 'md-mix';
  }
  function telecharger(fichier, nom) {
    const a = document.createElement('a'), u = URL.createObjectURL(fichier); a.href = u; a.download = nom; a.hidden = true;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  function copier(texte) {
    const vieux = () => { const z = document.createElement('textarea'); z.value = texte; z.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(z); z.select(); const fait = document.execCommand('copy'); z.remove(); if (!fait) throw new Error('copie'); };
    return navigator.clipboard ? navigator.clipboard.writeText(texte).catch(vieux) : new Promise(ok => { vieux(); ok(); });
  }
  const dansUneApp = () => { try { return location.protocol === 'file:' && !!racine.webkit.messageHandlers; } catch (e) { return false; } };

  // ═══ 7. LES MOTS ═══════════════════════════════════════════════════════════

  const ORDRE = ['en', 'de', 'es', 'it', 'ja', 'ko', 'zh-Hans', 'pt-BR', 'nl', 'ru', 'uk', 'tr', 'vi', 'hi'];
  const MOTS = {
    'Écouter': 'Play|Abspielen|Escuchar|Ascolta|再生|재생|播放|Ouvir|Afspelen|Слушать|Слухати|Dinle|Nghe|सुनें',
    'Pause': 'Pause|Pause|Pausa|Pausa|一時停止|일시정지|暂停|Pausar|Pauze|Пауза|Пауза|Duraklat|Tạm dừng|रोकें',
    'Copier le morceau': 'Copy the piece|Stück kopieren|Copiar la pieza|Copia il brano|曲をコピー|곡 복사|复制乐曲|Copiar a peça|Stuk kopiëren|Копировать пьесу|Копіювати твір|Parçayı kopyala|Sao chép bản nhạc|रचना कॉपी करें',
    'Copié': 'Copied|Kopiert|Copiado|Copiato|コピーしました|복사됨|已复制|Copiado|Gekopieerd|Скопировано|Скопійовано|Kopyalandı|Đã sao chép|कॉपी हो गया',
    'Exporter': 'Export|Exportieren|Exportar|Esporta|書き出す|내보내기|导出|Exportar|Exporteer|Экспортировать|Експортувати|Dışa aktar|Xuất|निर्यात करें',
    'Le son, prêt à écouter': 'The sound, ready to play|Der Klang, direkt anzuhören|El sonido, listo para escuchar|Il suono, pronto da ascoltare|音声。そのまま再生できます|바로 들을 수 있는 소리|声音，可直接播放|O som, pronto para ouvir|Het geluid, klaar om te beluisteren|Звук, готовый к прослушиванию|Звук, готовий до прослуховування|Ses, dinlemeye hazır|Âm thanh, nghe được ngay|ध्वनि, सुनने के लिए तैयार',
    'Les notes, pour GarageBand ou Logic': 'The notes, for GarageBand or Logic|Die Noten, für GarageBand oder Logic|Las notas, para GarageBand o Logic|Le note, per GarageBand o Logic|音符。GarageBandやLogic用|GarageBand나 Logic에서 쓸 음표|音符，用于 GarageBand 或 Logic|As notas, para o GarageBand ou o Logic|De noten, voor GarageBand of Logic|Ноты для GarageBand или Logic|Ноти для GarageBand або Logic|Notalar, GarageBand veya Logic için|Các nốt nhạc, cho GarageBand hoặc Logic|सुर, GarageBand या Logic के लिए',
    'Préparation…': 'Preparing…|Wird vorbereitet …|Preparando…|Preparazione…|準備中…|준비 중…|正在准备…|Preparando…|Voorbereiden…|Подготовка…|Підготовка…|Hazırlanıyor…|Đang chuẩn bị…|तैयार हो रहा है…',
    'Impossible de préparer ce fichier.': 'This file couldn’t be prepared.|Diese Datei konnte nicht vorbereitet werden.|No se ha podido preparar este archivo.|Impossibile preparare questo file.|このファイルを準備できませんでした。|이 파일을 준비할 수 없습니다.|无法准备此文件。|Não foi possível preparar este arquivo.|Dit bestand kon niet worden voorbereid.|Не удалось подготовить этот файл.|Не вдалося підготувати цей файл.|Bu dosya hazırlanamadı.|Không thể chuẩn bị tệp này.|यह फ़ाइल तैयार नहीं की जा सकी।',
    'Ce morceau dépasse 10 minutes. Exportez plutôt ses notes, en MIDI.': 'This piece is longer than 10 minutes. Export its notes instead, as MIDI.|Dieses Stück ist länger als 10 Minuten. Exportieren Sie stattdessen die Noten als MIDI.|Esta pieza dura más de 10 minutos. Exporte mejor sus notas, en MIDI.|Questo brano supera i 10 minuti. Esporta piuttosto le note, in MIDI.|この曲は10分を超えています。代わりに音符をMIDIで書き出してください。|이 곡은 10분이 넘습니다. 대신 음표를 MIDI로 내보내세요.|此乐曲超过 10 分钟。请改为导出 MIDI 音符。|Esta peça passa de 10 minutos. Exporte antes as notas, em MIDI.|Dit stuk duurt langer dan 10 minuten. Exporteer liever de noten, als MIDI.|Эта пьеса длиннее 10 минут. Экспортируйте лучше её ноты в MIDI.|Цей твір довший за 10 хвилин. Краще експортуйте його ноти в MIDI.|Bu parça 10 dakikadan uzun. Bunun yerine notalarını MIDI olarak dışa aktarın.|Bản nhạc này dài hơn 10 phút. Hãy xuất các nốt nhạc dưới dạng MIDI.|यह रचना 10 मिनट से लंबी है। इसके बजाय इसके सुर MIDI में निर्यात करें।',
    'Au début': 'Back to start|Zum Anfang|Al principio|All’inizio|最初に戻る|처음으로|回到开头|Ao início|Naar het begin|В начало|На початок|Başa dön|Về đầu|शुरुआत में',
    'En boucle': 'Loop|Schleife|En bucle|In loop|ループ|반복|循环|Em loop|Herhalen|По кругу|По колу|Döngü|Lặp lại|लूप',
    'Couper ou remettre cette piste': 'Mute or unmute this track|Diese Spur stummschalten oder wieder einschalten|Silenciar o reactivar esta pista|Disattiva o riattiva questa traccia|このトラックをミュート／解除|이 트랙 끄기 또는 켜기|静音或恢复此音轨|Silenciar ou reativar esta faixa|Dit spoor dempen of weer aanzetten|Выключить или включить эту дорожку|Вимкнути або ввімкнути цю доріжку|Bu parçayı kapat veya aç|Tắt hoặc bật lại track này|इस ट्रैक को बंद या चालू करें',
    'La bande de musique, qui se déroule de droite à gauche': 'The music tape, moving from right to left|Das Musikband, das von rechts nach links läuft|La cinta de música, que avanza de derecha a izquierda|Il nastro della musica, che scorre da destra a sinistra|右から左へ流れる音楽のテープ|오른쪽에서 왼쪽으로 흐르는 음악 테이프|从右向左移动的音乐纸带|A fita de música, que corre da direita para a esquerda|De muziekband, die van rechts naar links loopt|Музыкальная лента, движется справа налево|Музична стрічка, рухається справа наліво|Sağdan sola akan müzik şeridi|Dải nhạc chạy từ phải sang trái|दाएँ से बाएँ चलती संगीत की पट्टी',
    'Ligne {n} : elle doit commencer par un instrument, de 00 à FF.': 'Line {n}: it must start with an instrument, from 00 to FF.|Zeile {n}: Sie muss mit einem Instrument beginnen, von 00 bis FF.|Línea {n}: debe empezar por un instrumento, de 00 a FF.|Riga {n}: deve iniziare con uno strumento, da 00 a FF.|{n} 行目：00 から FF までの楽器で始めてください。|{n}번째 줄: 00부터 FF까지의 악기로 시작해야 합니다.|第 {n} 行：必须以乐器代码 00 到 FF 开头。|Linha {n}: deve começar com um instrumento, de 00 a FF.|Regel {n}: moet beginnen met een instrument, van 00 tot FF.|Строка {n}: она должна начинаться с инструмента, от 00 до FF.|Рядок {n}: він має починатися з інструмента, від 00 до FF.|Satır {n}: 00 ile FF arasında bir çalgıyla başlamalı.|Dòng {n}: phải bắt đầu bằng một nhạc cụ, từ 00 đến FF.|पंक्ति {n}: यह 00 से FF तक के किसी वाद्य से शुरू होनी चाहिए।',
    'Ligne {n}, mesure {m} : {a} signes au lieu de {b}, le reste est un silence.': 'Line {n}, bar {m}: {a} characters instead of {b}, the rest is silent.|Zeile {n}, Takt {m}: {a} Zeichen statt {b}, der Rest ist Stille.|Línea {n}, compás {m}: {a} signos en lugar de {b}, el resto es silencio.|Riga {n}, battuta {m}: {a} segni invece di {b}, il resto è silenzio.|{n} 行目・{m} 小節：{b} 文字のところ {a} 文字です。残りは無音になります。|{n}번째 줄, {m}마디: {b}자가 아니라 {a}자입니다. 나머지는 쉼입니다.|第 {n} 行第 {m} 小节：应为 {b} 个字符，实为 {a} 个，其余为静音。|Linha {n}, compasso {m}: {a} sinais em vez de {b}, o resto é silêncio.|Regel {n}, maat {m}: {a} tekens in plaats van {b}, de rest is stilte.|Строка {n}, такт {m}: {a} знаков вместо {b}, остальное — тишина.|Рядок {n}, такт {m}: {a} знаків замість {b}, решта — тиша.|Satır {n}, ölçü {m}: {b} yerine {a} işaret, kalanı sessizlik.|Dòng {n}, ô nhịp {m}: {a} ký tự thay vì {b}, phần còn lại là khoảng lặng.|पंक्ति {n}, ताल-खंड {m}: {b} की जगह {a} चिह्न, बाकी मौन है।',
    'Tôle frappée': 'Struck sheet metal|Geschlagenes Blech|Chapa golpeada|Lamiera percossa|叩いた鉄板|두드린 철판|敲击铁皮|Chapa batida|Geslagen plaatstaal|Удар по листу|Удар по листу|Dövülmüş sac|Tôn gõ|पिटी चादर',
    'Tuyaux': 'Pipes|Rohre|Tubos|Tubi|パイプ|파이프|铁管|Canos|Buizen|Трубы|Труби|Borular|Ống thép|पाइप',
    'Orgue grinçant': 'Grinding organ|Knarrende Orgel|Órgano chirriante|Organo stridente|軋むオルガン|삐걱대는 오르간|刺耳风琴|Órgão rangente|Knarsend orgel|Скрипучий орган|Скрипучий орган|Gıcırtılı org|Đàn ống rít|चरमराता ऑर्गन',
    'Guitare saturée': 'Distorted guitar|Verzerrte Gitarre|Guitarra distorsionada|Chitarra distorta|歪んだギター|디스토션 기타|失真吉他|Guitarra distorcida|Vervormde gitaar|Гитара с перегрузом|Гітара з перевантаженням|Distorsiyonlu gitar|Guitar méo tiếng|विकृत गिटार',
    'Basse machine': 'Machine bass|Maschinenbass|Bajo de máquina|Basso macchina|マシンベース|머신 베이스|机械贝斯|Baixo de máquina|Machinebas|Машинный бас|Машинний бас|Makine bası|Bass máy|मशीनी बेस',
    'Cordes froides': 'Cold strings|Kalte Streicher|Cuerdas frías|Archi freddi|冷たい弦|차가운 현악|冰冷弦乐|Cordas frias|Koude strijkers|Холодные струнные|Холодні струнні|Soğuk yaylılar|Dây lạnh|ठंडे तार',
    'Voix de robot': 'Robot voice|Roboterstimme|Voz de robot|Voce di robot|ロボットの声|로봇 목소리|机器人声|Voz de robô|Robotstem|Голос робота|Голос робота|Robot sesi|Giọng robot|रोबोट की आवाज़',
    'Sirène': 'Siren|Sirene|Sirena|Sirena|サイレン|사이렌|警笛|Sirene|Sirene|Сирена|Сирена|Siren|Còi hụ|सायरन',
    'Acide': 'Acid|Acid|Ácido|Acido|アシッド|애시드|酸性|Ácido|Acid|Кислота|Кислота|Asit|Acid|एसिड',
    'Vapeur': 'Steam|Dampf|Vapor|Vapore|蒸気|증기|蒸汽|Vapor|Stoom|Пар|Пара|Buhar|Hơi nước|भाप',
    'Scie': 'Saw|Säge|Sierra|Sega|のこぎり|톱|锯|Serra|Zaag|Пила|Пилка|Testere|Cưa|आरी',
    'Bourdon': 'Drone|Brummen|Zumbido|Ronzio|ドローン|드론음|低鸣|Zumbido grave|Bromtoon|Гул|Гул|Uğultu|Tiếng rền|गूँज',
    'Radio': 'Radio|Radio|Radio|Radio|ラジオ|라디오|无线电|Rádio|Radio|Радио|Радіо|Radyo|Radio|रेडियो',
    'Ressort': 'Spring|Feder|Muelle|Molla|ばね|스프링|弹簧|Mola|Veer|Пружина|Пружина|Yay|Lò xo|स्प्रिंग',
    'Enclume': 'Anvil|Amboss|Yunque|Incudine|金床|모루|铁砧|Bigorna|Aambeeld|Наковальня|Ковадло|Örs|Cái đe|निहाई',
    'Parasites': 'Static|Störgeräusch|Interferencias|Disturbi|ノイズ|잡음|杂讯|Interferência|Ruis|Помехи|Завади|Parazit|Nhiễu|शोर',
    'Batterie': 'Drums|Schlagzeug|Batería|Batteria|ドラム|드럼|架子鼓|Bateria|Drums|Ударные|Ударні|Davul|Trống|ड्रम',
    'Piano': 'Piano|Klavier|Piano|Pianoforte|ピアノ|피아노|钢琴|Piano|Piano|Фортепиано|Фортепіано|Piyano|Piano|पियानो',
    'Piano électrique': 'Electric piano|E-Piano|Piano eléctrico|Piano elettrico|エレクトリックピアノ|일렉트릭 피아노|电钢琴|Piano elétrico|Elektrische piano|Электропиано|Електропіано|Elektrikli piyano|Piano điện|इलेक्ट्रिक पियानो',
    'Glockenspiel': 'Glockenspiel|Glockenspiel|Glockenspiel|Glockenspiel|グロッケン|글로켄슈필|钟琴|Glockenspiel|Klokkenspel|Глокеншпиль|Глокеншпіль|Glockenspiel|Glockenspiel|ग्लॉकनश्पील',
    'Vibraphone': 'Vibraphone|Vibraphon|Vibráfono|Vibrafono|ビブラフォン|비브라폰|颤音琴|Vibrafone|Vibrafoon|Вибрафон|Вібрафон|Vibrafon|Vibraphone|वाइब्राफ़ोन',
    'Marimba': 'Marimba|Marimba|Marimba|Marimba|マリンバ|마림바|马林巴|Marimba|Marimba|Маримба|Маримба|Marimba|Marimba|मारिम्बा',
    'Orgue': 'Organ|Orgel|Órgano|Organo|オルガン|오르간|风琴|Órgão|Orgel|Орган|Орган|Org|Đàn organ|ऑर्गन',
    'Orgue d’église': 'Church organ|Kirchenorgel|Órgano de iglesia|Organo a canne|パイプオルガン|파이프 오르간|管风琴|Órgão de igreja|Kerkorgel|Церковный орган|Церковний орган|Kilise orgu|Đàn ống nhà thờ|चर्च ऑर्गन',
    'Guitare acoustique': 'Acoustic guitar|Akustikgitarre|Guitarra acústica|Chitarra acustica|アコースティックギター|어쿠스틱 기타|木吉他|Violão|Akoestische gitaar|Акустическая гитара|Акустична гітара|Akustik gitar|Guitar mộc|अकूस्टिक गिटार',
    'Guitare claire': 'Clean guitar|Cleane Gitarre|Guitarra limpia|Chitarra pulita|クリーンギター|클린 기타|清音吉他|Guitarra limpa|Cleane gitaar|Чистая гитара|Чиста гітара|Temiz gitar|Guitar tiếng sạch|साफ़ गिटार',
    'Contrebasse': 'Double bass|Kontrabass|Contrabajo|Contrabbasso|コントラバス|콘트라베이스|低音提琴|Contrabaixo|Contrabas|Контрабас|Контрабас|Kontrbas|Contrabass|डबल बेस',
    'Basse': 'Bass|Bass|Bajo|Basso|ベース|베이스|贝斯|Baixo|Bas|Бас|Бас|Bas|Bass|बेस',
    'Basse synthé': 'Synth bass|Synthbass|Bajo sintetizado|Basso synth|シンセベース|신스 베이스|合成贝斯|Baixo synth|Synthbas|Синтбас|Синтбас|Synth bas|Bass synth|सिंथ बेस',
    'Violons': 'Violins|Violinen|Violines|Violini|バイオリン|바이올린|小提琴|Violinos|Violen|Скрипки|Скрипки|Kemanlar|Violin|वायलिन',
    'Pizzicato': 'Pizzicato|Pizzicato|Pizzicato|Pizzicato|ピチカート|피치카토|拨弦|Pizzicato|Pizzicato|Пиццикато|Піцикато|Pizzicato|Pizzicato|पिज़िकाटो',
    'Harpe': 'Harp|Harfe|Arpa|Arpa|ハープ|하프|竖琴|Harpa|Harp|Арфа|Арфа|Arp|Đàn hạc|हार्प',
    'Orchestre à cordes': 'String orchestra|Streichorchester|Orquesta de cuerda|Orchestra d’archi|弦楽合奏|현악 합주|弦乐团|Orquestra de cordas|Strijkorkest|Струнный оркестр|Струнний оркестр|Yaylı orkestra|Dàn dây|तार-वाद्य समूह',
    'Voix de femme': 'Female voice|Frauenstimme|Voz de mujer|Voce femminile|女声|여성 목소리|女声|Voz feminina|Vrouwenstem|Женский голос|Жіночий голос|Kadın sesi|Giọng nữ|महिला की आवाज़',
    'Voix d’homme': 'Male voice|Männerstimme|Voz de hombre|Voce maschile|男声|남성 목소리|男声|Voz masculina|Mannenstem|Мужской голос|Чоловічий голос|Erkek sesi|Giọng nam|पुरुष की आवाज़',
    'Chœur': 'Choir|Chor|Coro|Coro|合唱|합창|合唱|Coro|Koor|Хор|Хор|Koro|Hợp xướng|कोरस',
    'Trompette': 'Trumpet|Trompete|Trompeta|Tromba|トランペット|트럼펫|小号|Trompete|Trompet|Труба|Труба|Trompet|Kèn trumpet|ट्रम्पेट',
    'Trombone': 'Trombone|Posaune|Trombón|Trombone|トロンボーン|트롬본|长号|Trombone|Trombone|Тромбон|Тромбон|Trombon|Kèn trombone|ट्रॉम्बोन',
    'Cuivres': 'Brass|Blechbläser|Metales|Ottoni|ブラス|금관|铜管|Metais|Koperblazers|Медные духовые|Мідні духові|Bakır nefesliler|Kèn đồng|पीतल वाद्य',
    'Saxophone': 'Saxophone|Saxophon|Saxofón|Sassofono|サックス|색소폰|萨克斯|Saxofone|Saxofoon|Саксофон|Саксофон|Saksafon|Saxophone|सैक्सोफ़ोन',
    'Flûte': 'Flute|Flöte|Flauta|Flauto|フルート|플루트|长笛|Flauta|Fluit|Флейта|Флейта|Flüt|Sáo|बाँसुरी',
    'Synthé solo': 'Lead synth|Solo-Synth|Sintetizador solista|Synth solista|シンセリード|신스 리드|合成主音|Synth solo|Solosynth|Соло-синтезатор|Соло-синтезатор|Solo synth|Synth độc tấu|सोलो सिंथ',
    'Nappe': 'Pad|Fläche|Colchón|Tappeto|パッド|패드|铺底|Pad|Pad|Пэд|Пед|Pad|Pad|पैड',
    'Nappe claire': 'Bright pad|Helle Fläche|Colchón brillante|Tappeto brillante|明るいパッド|밝은 패드|明亮铺底|Pad brilhante|Helder pad|Светлый пэд|Світлий пед|Parlak pad|Pad sáng|चमकीला पैड',
    'Cithare': 'Zither|Zither|Cítara|Cetra|箏|치터|筝|Cítara|Citer|Цитра|Цитра|Kanun|Đàn tranh|ज़िथर',
    'Kalimba': 'Kalimba|Kalimba|Kalimba|Kalimba|カリンバ|칼림바|卡林巴琴|Kalimba|Kalimba|Калимба|Калімба|Kalimba|Kalimba|कलिम्बा',
    'Machines': 'Machines|Maschinen|Máquinas|Macchine|機械|기계|机器|Máquinas|Machines|Машины|Машини|Makineler|Máy móc|मशीनें'
  };
  function langue() { try { return (racine.OKIA && racine.OKIA.langue && racine.OKIA.langue()) || 'fr'; } catch (e) { return 'fr'; } }
  function dire(mot, en) {
    const l = en || MDMIX.langue || langue(); if (l === 'fr' || !MOTS[mot]) return mot;
    const k = Math.max(0, ORDRE.indexOf(l)); return MOTS[mot].split('|')[k] || mot;
  }
  function nomDe(prog, l) { return prog & 256 ? dire(prog & 128 ? 'Batterie' : instrument(prog).nom, l) : dire(prog > 127 ? ((prog >> 4) & 7) === 1 ? 'Batterie' : 'Machines' : RECETTES[prog >> 3].nom, l); }
  function expliquer(a) {
    return dire(a.genre === 'mesure' ? 'Ligne {n}, mesure {m} : {a} signes au lieu de {b}, le reste est un silence.' : 'Ligne {n} : elle doit commencer par un instrument, de 00 à FF.')
      .replace('{n}', a.ligne).replace('{m}', a.mesure).replace('{a}', a.a).replace('{b}', a.b);
  }

  // ═══ 8. DANS UNE PAGE ══════════════════════════════════════════════════════

  // Une plaque noire à angles vifs, dans tous les thèmes : c'est une machine, pas un tableau.
  const STYLE = `
.okia-mdmix { display: block; margin: 1.2em 0; background: #0E0E0D; color: #ECE6D6; border-radius: 0; overflow: hidden; font: 16px/1.4 -apple-system, system-ui, sans-serif; color-scheme: dark; -webkit-user-select: none; user-select: none; }
.okia-mdmix:not(.mm-pret) { padding: 14px; } .okia-mdmix:not(.mm-pret) pre { margin: 0; padding: 0; background: none; color: inherit; white-space: pre; overflow-x: auto; }
.okia-mdmix button { appearance: none; -webkit-appearance: none; margin: 0; border: 0; border-radius: 0; font: 700 21px/1 "DIN Condensed", "Haettenschweiler", "Impact", "Arial Narrow", sans-serif; letter-spacing: .02em; cursor: pointer; touch-action: manipulation; }
.okia-mdmix button:focus-visible { outline: 3px solid #fff; outline-offset: -3px; }
.mm-tete { display: flex; align-items: stretch; background: #ECE6D6; color: #0E0E0D; }
.mm-marque, .mm-tempo { display: flex; align-items: center; padding: 3px 14px 0; font: 700 34px/1 "DIN Condensed", "Haettenschweiler", "Impact", "Arial Narrow", sans-serif; }
.mm-marque i { font-style: normal; color: #FF2E17; padding: 0 1px; } .mm-version { align-self: flex-end; margin: 0 0 11px 4px; font: 600 11px/1 -apple-system, system-ui, sans-serif; color: #5F594B; } .mm-tempo { font-size: 26px; margin-right: auto; white-space: nowrap; } .mm-marque + .mm-tempo { padding-left: 4px; }
.okia-code-tete + .okia-mdmix { margin-top: 0; } .okia-code-tete + .okia-mdmix .mm-marque { display: none; } .okia-code-tete + .okia-mdmix .mm-tempo { padding-left: 14px; }
.okia-mdmix .mm-tete button { display: grid; place-items: center; min-width: 48px; min-height: 48px; padding: 0 11px; background: transparent; color: #0E0E0D; }
.okia-mdmix .mm-tete .mm-jouer { background: #FF2E17; color: #0E0E0D; min-width: 104px; padding-top: 4px; font-size: 25px; }
.okia-mdmix .mm-tete .mm-jouer[aria-pressed=true] { background: #0E0E0D; color: #FF2E17; } .okia-mdmix .mm-tete button:disabled { opacity: .35; cursor: default; }
.okia-mdmix .mm-tete .mm-boucle[aria-pressed=false] { opacity: .3; }
.mm-sorties { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 2px; background: #0E0E0D; padding: 2px 0; } .mm-sorties[hidden] { display: none; }
.okia-mdmix .mm-sorties button { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 8px 14px; background: #2B2921; color: #ECE6D6; text-align: left; } .okia-mdmix .mm-sorties button:disabled { cursor: default; color: #A8A496; }
.okia-mdmix .mm-sorties b { font-size: 24px; padding-top: 3px; color: #FF6A55; min-width: 44px; } .okia-mdmix .mm-sorties span { font: 500 15px/1.3 -apple-system, system-ui, sans-serif; letter-spacing: 0; }
.okia-mdmix .mm-tete .mm-sortir[aria-expanded=true] { background: #0E0E0D; color: #ECE6D6; }
.mm-bande { position: relative; touch-action: pan-y; cursor: grab; } .mm-bande:active { cursor: grabbing; } .mm-bande canvas { display: block; width: 100%; max-width: none; margin: 0; border-radius: 0; }
.okia-mdmix .mm-pistes button { position: absolute; left: 0; height: 22px; padding: 3px 9px 0 7px; font-size: 16px; color: #0E0E0D; white-space: nowrap; }
.okia-mdmix .mm-pistes button::after { content: ""; position: absolute; inset: -11px -8px; } .okia-mdmix .mm-pistes button[aria-pressed=true] { background: #45423A !important; color: #A8A496; text-decoration: line-through; }
.okia-mdmix .mm-avis { margin: 0; padding: 9px 14px; background: #FF2E17; color: #0E0E0D; font-weight: 600; font-size: 15px; } .okia-mdmix .mm-avis[hidden] { display: none; }
.okia-mdmix .mm-texte { margin: 0; padding: 12px 14px 14px; border: 0; border-radius: 0; background: #171613; color: #A8A496; font: 500 15px/24px ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-variant-ligatures: none; white-space: pre; overflow-x: auto; position: relative; -webkit-user-select: text; user-select: text; }
.mm-texte .mm-code { color: #0E0E0D; font-weight: 700; padding: 2px 0; } .mm-texte .mm-n { font-weight: 700; } .mm-texte .mm-d { text-decoration: underline 2px; text-underline-offset: 4px; } .mm-texte .mm-b { color: #5B584E; }
.mm-texte .mm-x { color: #FF8A7A; text-decoration: underline wavy #FF2E17 2px; text-underline-offset: 4px; } .mm-texte .mm-vif { background: #FF2E17; color: #0E0E0D !important; }
.okia-mdmix-image { display: block; width: 100%; height: auto; }
@media (max-width: 480px) { .mm-marque { font-size: 28px; padding: 3px 8px 0 10px; } .mm-tempo { font-size: 22px; padding-right: 4px; } .okia-mdmix .mm-tete .mm-jouer { min-width: 88px; font-size: 22px; } .okia-mdmix .mm-tete button { min-width: 44px; padding-left: 9px; padding-right: 9px; } }
.mm-etroit .mm-marque, .mm-mini .mm-tempo { display: none; } .okia-mdmix.mm-mini .mm-jouer { margin-right: auto; } .okia-mdmix.mm-etroit .mm-tempo { padding: 3px 2px 0 11px; } .okia-mdmix.mm-etroit .mm-tete button:not(.mm-jouer) { min-width: 42px; padding: 0 7px; }
@media print { .okia-mdmix.mm-fige { display: none !important; } }
@media (forced-colors: active) { .okia-mdmix button { border: 1px solid; } }`;
  function habiller() {
    if (document.getElementById('okia-mdmix-style')) return;
    const s = document.createElement('style'); s.id = 'okia-mdmix-style'; s.textContent = STYLE; (document.head || document.documentElement).appendChild(s);
  }

  // Chaque <div class="okia-mdmix" data-tempo="120"><pre>…</pre></div> devient un lecteur. Le même bloc redessiné
  // pendant qu'il joue (son texte changé dans l'éditeur) continue, avec les nouvelles notes.
  function poser(conteneur) {
    habiller();
    Array.prototype.forEach.call(conteneur.querySelectorAll('.okia-mdmix:not(.mm-pret)'), (el, rang) => {
      const pre = el.querySelector('pre'), src = pre ? pre.textContent.replace(/\n$/, '') : '', info = reglages(el);
      let L = actif && actif.rang === rang && actif.vue && !actif.vue.el.isConnected ? actif : null;
      if (L) { if (L.vue.suivi) L.vue.suivi.disconnect(); L.vue = null; L.changer(src, info); } else L = new Lecteur(src, info);
      L.rang = rang; el.mdmix = L; el.setAttribute('data-source', src);
      new Vue(el, L);
    });
  }
  // « autoplay » sur la ligne d'ouverture (```mdmix 126 autoplay) : le premier de ces morceaux part avec la lecture.
  // L'hôte l'appelle quand on lit pour de bon ; ni l'éditeur, ni un aperçu, ni un export ne le font. `cle` dit le
  // document : redessiné, il ne repart pas ; un autre fait taire le précédent. Sans clé, chaque morceau part une fois.
  let lu, attente = null;
  // À appeler pendant un geste, quand la page se dessine ensuite : le son a sa permission d'avance.
  function eveiller() { session(true); sono(); ctx.resume(); }
  function demarrer(conteneur, cle) {
    if (cle !== undefined) {
      if (cle === lu) return;
      if (lu !== undefined && actif) { const L = actif; L.arreter(); L.pos = 0; if (L.vue) L.vue.dessiner(); }
      lu = cle;
    }
    if (attente) attente();
    const premier = () => { const e = Array.prototype.find.call(conteneur.querySelectorAll('.okia-mdmix[data-autoplay]'), x => x.mdmix && x.mdmix.M.pistes.length); return e && !e.mdmix.lance ? e.mdmix : null; };
    if (!premier()) return;
    const essayer = () => {
      const L = premier();
      if (!L || L.joue) { fin(); return; }
      sono(); ctx.resume();
      const partir = () => { if (attente !== fin) return; fin(); const M = premier(); if (M) { M.lance = true; M.partir(true); } };
      if (ctx.state === 'running') partir(); else ctx.resume().then(partir, () => {});
    };
    // Un navigateur refuse le son avant un premier geste : la musique l'attend. Un geste sur la bande est un ordre, pas une permission.
    const geste = e => { if (e.target && e.target.closest && e.target.closest('.okia-mdmix')) fin(); else essayer(); };
    const visible = () => { if (!document.hidden) essayer(); };
    const fin = attente = () => { attente = null; ['click', 'touchend', 'keydown'].forEach(g => document.removeEventListener(g, geste, true)); document.removeEventListener('visibilitychange', visible); };
    ['click', 'touchend', 'keydown'].forEach(g => document.addEventListener(g, geste, true));
    document.addEventListener('visibilitychange', visible);
    visible();
  }
  const reglages = el => (el.getAttribute('data-tempo') || '') + (el.hasAttribute('data-studio') ? ' studio' : '');
  function image(el, largeur) {
    const M = el.mdmix ? el.mdmix.M : lire(el.getAttribute('data-source') || el.textContent, reglages(el));
    if (!M.pistes.length) return null;
    const c = planche(M, largeur); return { png: c.toDataURL('image/png').split(',')[1], w: c.width, h: c.height };
  }

  // Un texte ordinaire devient un air : ses lettres sur les tuyaux, ses mesures sur la basse.
  function chanter(mots) {
    const s = String(mots).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z ]+/g, ' ').trim();
    if (!s) return null;
    const m = s.match(/.{1,8}/g).map(x => x.padEnd(8));
    return '```mdmix 126\n08|' + m.join('|') + '|\n20|' + m.map((_, i) => i % 2 ? 'ddddcccc' : 'aaaaaaaa').join('|') + '|\n80|' + m.map(() => 'b-tsb-ts').join('|') + '|\n```';
  }

  const MDMIX = racine.MDMIX = { version: VERSION, lire, habiller, hauteur, colorer, planche, image, poser, chanter, sonner, frapper, table, lignes, poserNotes, preparer, expliquer, nomDe, dire,
    RECETTES, TAMBOURS, STUDIO, INSTRUMENTS, attendre, tableStudio, wav, midi, titreDe, TEINTES, Lecteur, demarrer, eveiller, langue: null, dossier: null, livrer: typeof document === 'undefined' || dansUneApp() ? null : telecharger, copier, tenir() {}, arreter() { if (actif) actif.arreter(); }, joue: () => !!actif };
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (document.hidden) MDMIX.arreter(); });
  if (typeof module !== 'undefined' && module.exports) module.exports = MDMIX;
})(typeof window !== 'undefined' ? window : globalThis);
