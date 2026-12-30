# Le format md|mix

[English](SPEC.md) · [Retour au README](README.fr.md)

Ce texte décrit ce que lit le lecteur de ce dépôt, [`mdmix.js`](mdmix.js). Un morceau est un texte ordinaire. Aucune erreur ne l’arrête : ce qui ne se lit pas est signalé, et le reste joue.

## Le bloc

Dans du Markdown, un morceau est un bloc de code. Sa ligne d’ouverture s’écrit :

```text
```mdmix [tempo] [studio] [autoplay]
```

- Le nom est `mdmix`, `md|mix` ou `md-mix`, en majuscules ou en minuscules. La clôture compte trois accents graves ou tildes, ou plus.
- **tempo** : les battements par minute, un nombre entier. 120 s’il manque ; ramené entre 30 et 300.
- **studio** : les codes jouent de [vrais instruments](#avec-studio) au lieu de [l’usine](#à-lusine).
- **autoplay** : le premier de ces morceaux part avec la lecture du document, ou quand sa diapositive arrive. Un navigateur attend un premier geste.

Les lignes vides sont ignorées. Le morceau tourne en boucle.

## Une piste

```text
20|aaaaaaaa|aaaaaaCc|
```

- Deux chiffres hexadécimaux, de `00` à `FF` : l’instrument.
- Un `|` facultatif, puis les signes, un par **croche**.

| Signe | Sens |
|---|---|
| `a` à `z` | Une note, ou un coup sur une piste de percussion |
| `A` à `Z` | La même note un demi-ton plus haut, ou un coup plus fort |
| espace | Un silence |
| `-` | La note d’avant continue. Après un silence, il reste un silence |
| `\|` | Une barre de mesure. Elle ne dure rien |
| tout autre signe | Un silence |

Une lettre accentuée vaut sa lettre simple. Un tiret demi-cadratin vaut un `-` et un tiret cadratin en vaut deux, car certains claviers les remplacent pendant la frappe.

Une piste joue une note à la fois. Plusieurs pistes peuvent avoir le même instrument : c’est ainsi qu’on écrit un accord.

## La hauteur

Les lettres montent les touches blanches d’un piano depuis le la 2 (110 Hz). Une majuscule ajoute un demi-ton : `E` sonne donc comme `f`, et `B` comme `c`.

| | la | si | do | ré | mi | fa | sol |
|---|---|---|---|---|---|---|---|
| depuis le la 2 | `a` | `b` | `c` | `d` | `e` | `f` | `g` |
| depuis le la 3 | `h` | `i` | `j` | `k` | `l` | `m` | `n` |
| depuis le la 4 (440 Hz) | `o` | `p` | `q` | `r` | `s` | `t` | `u` |
| depuis le la 5 | `v` | `w` | `x` | `y` | `z` | | |

Les octaves sont numérotées à l’anglaise et changent au do : `c` est le do 3, `j` le do 4, celui du milieu du piano. Les basses sonnent une octave plus bas que ce qui est écrit.

## Les mesures

- Une barre remet toutes les pistes ensemble. La mesure *n* commence au même moment dans chaque piste.
- Une mesure est aussi longue que sa version la plus longue parmi les pistes. Une plus courte est complétée par du silence **et signalée** ; une vide n’est pas une erreur.
- Rien n’oblige à huit signes. Huit font une mesure à quatre temps, la plus facile à compter.
- Le `|` en fin de ligne est facultatif.
- Une piste écrite d’une seule mesure se déroule d’une traite depuis le début, quelles que soient les mesures des autres, et n’est jamais signalée.
- Un morceau dure au moins huit signes. Une piste qui finit plus tôt se tait jusqu’à la boucle.

## Le volume

```text
40|hh hj h |hh hO h |mm mo m |
  |2<<<<<<<|<<<<<<<9|7       |
```

Une ligne qui commence par **deux espaces**, ou directement par `|`, et ne contient que des chiffres, `<`, `>`, `|` et des espaces règle le volume de la piste juste au-dessus. Placée avant la première piste, elle règle le morceau entier.

- Un chiffre de `0` à `9` vaut jusqu’au suivant. `0` se tait, `7` est la normale, celle où chaque piste commence.
- `<` et `>` glissent en ligne droite de la dernière valeur au prochain chiffre. C’est le chiffre qui dit où l’on va ; le sens du signe est là pour qui lit.
- Sans chiffre après lui, `<` monte jusqu’à 9 et `>` descend jusqu’à 0, au bout de la suite de signes.
- Un espace ne change rien.
- Le volume du morceau multiplie celui de la piste, la normale étant 7 ; le résultat s’arrête à 9.

Le lecteur fait d’un volume *v* un gain de (*v* / 7)<sup>1,6</sup>.

## À l’usine

Sans `studio`, les codes de `00` à `7F` sont seize familles de huit. Le dernier chiffre va du plus propre au plus sale : `20` est une basse machine propre, `27` une crasseuse.

| Codes | Son |
|---|---|
| `00`–`07` | Tôle frappée |
| `08`–`0F` | Tuyaux |
| `10`–`17` | Orgue grinçant |
| `18`–`1F` | Guitare saturée |
| `20`–`27` | Basse machine |
| `28`–`2F` | Cordes froides |
| `30`–`37` | Voix de robot |
| `38`–`3F` | Sirène |
| `40`–`47` | Acide |
| `48`–`4F` | Vapeur |
| `50`–`57` | Scie |
| `58`–`5F` | Bourdon |
| `60`–`67` | Radio |
| `68`–`6F` | Ressort |
| `70`–`77` | Enclume |
| `78`–`7F` | Parasites |

De `80` à `FF`, les lettres sont des coups, et le premier chiffre choisit la pièce : `8` l’usine, `9` une batterie de studio, `A` un hangar plus grave et plus long, jusqu’à `F`, un jouet.

| Lettre | `80`, l’usine | `90`, la batterie de studio |
|---|---|---|
| `b` | marteau | grosse caisse |
| `t` | presse | caisse claire |
| `s` | étincelle | charleston |
| `c` | chaîne | charleston ouverte |
| `p` | baril | tom |
| `d` | enclume | cymbale |
| toute autre | une plaque de tôle, plus petite et plus aiguë de `a` à `z` | la même plaque |

Un coup a sa propre durée : un `-` après lui ne l’allonge pas.

## Avec studio

Les codes sont les programmes du General MIDI, en hexadécimal **à partir de 00**, chaque famille réduite à quelques instruments.

| Codes | Instrument |
|---|---|
| `00`–`03` | Piano |
| `04`–`07` | Piano électrique |
| `08`–`0A` | Glockenspiel |
| `0B` | Vibraphone |
| `0C`–`0F` | Marimba |
| `10`–`12` | Orgue |
| `13`–`17` | Orgue d’église |
| `18`–`19` | Guitare acoustique |
| `1A`–`1C` | Guitare claire |
| `1D`–`1F` | Guitare saturée |
| `20` | Contrebasse |
| `21`–`25` | Basse |
| `26`–`27` | Basse synthé |
| `28`–`2C` | Violons |
| `2D` | Pizzicato |
| `2E`–`2F` | Harpe |
| `30`–`33` | Orchestre à cordes |
| `34`, `37` | Chœur |
| `35` | Voix de femme, sur « a » |
| `36` | Voix d’homme, sur « a », une octave sous ce qui est écrit |
| `38` | Trompette |
| `39`–`3C` | Trombone |
| `3D`–`3F` | Cuivres |
| `40`–`47` | Saxophone |
| `48`–`4F` | Flûte |
| `50`–`57` | Synthé solo |
| `58`–`5F` | Nappe |
| `60`–`67` | Nappe claire |
| `68`–`6B` | Cithare |
| `6C`–`7F` | Kalimba |

De `80` à `FF`, tous les codes jouent la batterie de studio, chaque premier chiffre dans sa pièce ; les autres lettres sont des toms.

## Les erreurs

Un lecteur devrait en nommer deux, et jouer le reste :

- une ligne qui ne commence pas par deux chiffres hexadécimaux : *Ligne 3 : elle doit commencer par un instrument, de 00 à FF.* La ligne est ignorée.
- une mesure plus courte que la même mesure ailleurs : *Ligne 1, mesure 2 : 7 signes au lieu de 8, le reste est un silence.*

La ligne 1 est la première à l’intérieur du bloc.

## Le lire depuis un programme

```js
import MDMIX from './mdmix.js';
const morceau = MDMIX.lire('20|aaaaaaaa|\n80|b-tsb-ts|', '126');

morceau.tempo              // 126
morceau.L                  // 8, la longueur en croches
morceau.barres             // [0, 8], où commencent les mesures, puis la fin
morceau.pistes[0].prog     // 32, l’instrument (0x20)
morceau.pistes[0].notes    // [{ c: 0, d: 1, s: 'a', h: 45 }, …] début, durée, lettre, numéro MIDI
morceau.avis               // les erreurs ; MDMIX.expliquer(erreur) les dit en mots
```

Sur une piste de percussion, `h` est la force du coup, pas une hauteur.
