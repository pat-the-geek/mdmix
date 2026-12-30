<p align="center"><img src="images/mdmix.fr.svg" width="100%" alt="md|mix : une usine au soleil levant, posée sur une bande de musique. Les lettres arrivent de la droite et deviennent des notes de couleur en passant la tête de lecture rouge."></p>

<p align="center">
<b><a href="https://ok-ia.ch/mdviewerweb?lang=fr#md=zZZNbsIwEIX3PsVI3daIv5IisamIewE4ACa2S1FQpMaKWMzh64mdQmgprmpVHedJX54meRMni9zBUpelfLuHKcjBYcDYZrM5qMPrEcbZjD0OcQsApP8ArhBCfQd_Ms_Wz8Pmw6iZAGog3QL7K7DWrtdou9Ae2BbaDtdzuqpuoU7v2BCGbJwhSClJAZay5-SQFzJdjzGGFEA60FqTPIgXEffOYrKUUqQARp2lf2TJJ0k6f4rOEUKQkI0iZ4oAyQFIV5ycFxyNOzO9Hu3OdOcIrnlclrst6YrTZinFgXTqMS5aa36WFTYWMM9zKIoCTo4IhWw6i5ppt6vo2AfYl5fOqkq21zFZTdXUTscOVpdO5Dy7xi_cN35h2fiFq8ovZJFzjxe-cHENsmR7NLqZNcdZoqxJRBabPCd7tmTfEfeFvIPqKydZVt-pPjns_2zNj76jLFHWQ0QP_Syxdw">Écouter</a></b> &nbsp;·&nbsp;
<a href="SPEC.fr.md">Le format</a> &nbsp;·&nbsp;
<a href="#exemples">Exemples</a> &nbsp;·&nbsp;
<a href="prompts/">Prompts pour les IA</a> &nbsp;·&nbsp;
<a href="https://ok-ia.ch/mdviewer/coulisses-mdmix.html">Toute l’histoire</a> &nbsp;·&nbsp;
<a href="README.md">English</a>
</p>

# md|mix

**md|mix est un petit langage pour écrire de la musique dans un document Markdown.** Une ligne est une piste, une lettre est une note. Il est fait pour être généré par des IA : vous dites l’ambiance, l’assistant écrit les lettres, et vous gardez un texte que vous pouvez relire et corriger. Il existe aussi juste pour le fun.

````markdown
```mdmix 126
20|aaaaaaaa|aaaaaaCc|
80|b-tsb-ts|b-tsbbts|
```
````

C’est un morceau entier : une basse machine, une batterie d’usine, deux mesures en boucle. [L’écouter](https://ok-ia.ch/mdviewerweb?lang=fr#md=U1ZwSiwuVkjMS1FIKSrNLebiSkhIyE3JzaxQMDQy4zIyqEmEAijDObmGy8KgJkm3pBiEIYwkIAOkkQsA).

<p align="center"><img src="images/player.png" width="760" alt="Le lecteur de md|mix : six pistes de couleur défilent devant une tête de lecture rouge, avec l’onde du son et le texte du morceau en dessous."></p>

Ce dépôt contient le format, le lecteur ([`mdmix.js`](mdmix.js), un seul fichier, sans bibliothèque ni réseau) et 25 instruments enregistrés, dont deux voix. Il vient d’[OK-ia md Viewer](https://ok-ia.ch/mdviewer/), où md|mix arrive avec la version 1.9, actuellement en test. [md Viewer for Web](https://ok-ia.ch/mdviewerweb?lang=fr) le joue déjà dans un navigateur.

## Le langage en cinq règles

1. **Le tempo** suit le nom du langage : `126` battements par minute.
2. **Les deux premiers signes** d’une ligne choisissent l’instrument, en hexadécimal. De `00` à `7F` il joue des notes, de `80` à `FF` il frappe.
3. **Chaque signe dure une croche.** De `a` à `z`, on monte les touches blanches depuis le la 2 ; une majuscule monte d’un demi-ton.
4. **Un espace est un silence**, `-` tient la note, `|` ferme la mesure.
5. **Une ligne qui commence par deux espaces** règle le volume de la piste du dessus.

<p align="center"><img src="images/keyboard.svg" width="100%" alt="Les 26 lettres sur un clavier de piano : a est le la 2, h le la 3, o le la 4, v le la 5. Les majuscules sont les touches noires."></p>

Sur ce clavier, les notes portent leur nom anglais : A est la, B si, C do. Pour aller plus vite, doublez le tempo : à 276, chaque signe devient une double croche à 138. Tout le reste, jusqu’aux cas particuliers, est dans **[SPEC.fr.md](SPEC.fr.md)**.

### Le volume s’écrit aussi

```mdmix 126
40|hh hj h |hh hO h |mm mo m |ll lN l |
  |2<<<<<<<|<<<<<<<9|9       |        |
```

Un chiffre de 0 à 9 vaut jusqu’au suivant : 0 se tait, 7 est la normale, 9 pousse. `<` monte et `>` descend en douceur vers le prochain chiffre.

## Exemples

| Morceau | Ce qu’il montre | |
|---|---|---|
| [Basse et batterie](examples/bass-and-drums.md) | Le plus petit morceau qui en est déjà un | [Écouter](https://ok-ia.ch/mdviewerweb?lang=fr#md=U1ZwSiwuVkjMS1FIKSrNLebiSkhIyE3JzaxQMDQy4zIyqEmEAijDObmGy8KgJkm3pBiEIYwkIAOkkQsA) |
| [De loin, puis plus rien](examples/volume.md) | Le volume d’une piste, et celui du morceau entier | [Écouter](https://ok-ia.ch/mdviewerweb?lang=fr#md=bY_LCgIxDEX3-YoLbhVqEXFA3Agu9RfazgxWaWZACyrk450-xIUeCDkkBG5mONgb7MO-5oi-H3Aeh57IGMMdX55Y6jUBgsof2RW0kFZiK1X2rXQT7cR3RRslbhHvqYq4j-RJdDEf0EqJ9_BXeGQ5JWEGj2BICAhHBEjKp7cFqb2R5idoeore) |
| [Majeur ou mineur ?](examples/major-or-minor.fr.md) | Une leçon en deux mesures, où une seule lettre change | [Écouter](https://ok-ia.ch/mdviewerweb?lang=fr#md=VVBLTsQwDN3nFJbYTqIOHGA2XcIGwb4htTpBSdzJB43QHAix4BK9GHahGs3C1vOLn_PsO3iy79gyUIPok6CDUj22M0QsLWPZQUCIy3dEmL1NZOA1IRRsTAesNSO4o00T7oD7IVgYWe2XLxYEPyU0Sg3DEMfoz7DvOii1jZ5U112c1lriCoRFBhKXnlO_sRMDiSuQqUrtDfQ2FTg1DGJ0NS0ubrzpqtfng7o38Gj_mz-oFZhttstPhTlw4YL1mTcJW8vKFopvWcQPBl6ouSN-ylESRd71duPZl8qZ_i7hqM2YDTyjo5TkG00JMDkSj1hW4XZonv8L) |
| [Cave, 4 heures](examples/cellar-4-am.md) | Six pistes d’usine, sales et rapides | [Écouter](https://ok-ia.ch/mdviewerweb?lang=fr#md=zZZNbsIwEIX3PsVI3daIv5IisamIewE4ACa2S1FQpMaKWMzh64mdQmgprmpVHedJX54meRMni9zBUpelfLuHKcjBYcDYZrM5qMPrEcbZjD0OcQsApP8ArhBCfQd_Ms_Wz8Pmw6iZAGog3QL7K7DWrtdou9Ae2BbaDtdzuqpuoU7v2BCGbJwhSClJAZay5-SQFzJdjzGGFEA60FqTPIgXEffOYrKUUqQARp2lf2TJJ0k6f4rOEUKQkI0iZ4oAyQFIV5ycFxyNOzO9Hu3OdOcIrnlclrst6YrTZinFgXTqMS5aa36WFTYWMM9zKIoCTo4IhWw6i5ppt6vo2AfYl5fOqkq21zFZTdXUTscOVpdO5Dy7xi_cN35h2fiFq8ovZJFzjxe-cHENsmR7NLqZNcdZoqxJRBabPCd7tmTfEfeFvIPqKydZVt-pPjns_2zNj76jLFHWQ0QP_Syxdw) |
| [Salon](examples/salon.md) | Onze pistes, de vrais instruments | [Écouter](https://ok-ia.ch/mdviewerweb?lang=fr#md=7VhbboMwEPz3KVbqtyWStFEq5Ra9AA8rgPEjECr1Yw_fdamrtiYRopZC2zhMmDjDyOyOHJE7eMqUNYylaaqFrl9gnezg1D-L2rJdgvA-fkpyeusBciK5I3Nmjn2_OJ-YNTrB8DpPikkasTAftl5Fq1HGeQZZBnjg3B2ABecFFAVgybk7xjSCcwFCXNRc14clCVZ8GE43EOlJ6UmoaSZo5vnE6lms9bBkjRIUWAJWIEETUIGBloA1NHRqYESj6XNHuKSZ5xOrRrHW42oUa03LI5Zi8Ea0J60nxpNQ033TsNVjvGxLZRUBD5XUkoBSmdYQsKwb0xBGNI22nSVc0lzXh9G9PfzZHMUhbJMsbk0y2FCVJ3Ww-35o9ATNPB-Xo83CarTZDwP358gWt_88Ryposgl-mEONnaCZ53PL0e_MkQ22hjYIQqjpJmjm-dxyNCFH96tF5qjlduik9v0_0dzX_rc0h73_qvt81THmM437v4S9Ag) |
| [Studio](examples/studio.md) | Les machines de l’usine, prises du côté propre | [Écouter](https://ok-ia.ch/mdviewerweb?lang=fr#md=7ZXPasMwDMbvfgrBzoI2rGV9ju0B3DTkv-2UZbCDHr6y47BDYBjigzFxEPpFFh9E_oLf4HP-qTojhJRSVar7heL9JG4nAr_2QhkVSqtcplCJOaOYMO-Eaf6KphNzRt-wPLvgkZ5Oij6qEtMRRbwZ3RHBhoc7UM1gw0MN9GCw4YFPqWGw4aFJT0ecb9TCCIaDni4ZloAeFAcZlxRQzxt66dEOqYGB0wA0ucSVXHVE8UEtLotwhXpTaQIqueoI_kcuCd5rKYH1UR9wAtueLqAnD53DR2E-GgOmu-0ZAnry0Dl8FOCjyznbb1s8YpA0J_tCarUGwIg9tquPNNLTJd6a_no0DmhnxHE9zPK_j6SU4gU) |

Les liens ouvrent [md Viewer for Web](https://ok-ia.ch/mdviewerweb?lang=fr). Le morceau voyage dans le lien lui-même : rien n’est gardé sur un serveur.

Pour les écouter depuis ce dépôt, téléchargez-le et ouvrez [`index.html`](index.html). La page joue tous les exemples, avec un champ où changer les lettres.

## Façons de s’en servir

### Dans un document Markdown

Écrivez un bloc de code nommé `mdmix`. md Viewer en fait un lecteur ; ailleurs, sur GitHub compris, il reste un texte lisible. Ajoutez `studio` pour de vrais instruments, `autoplay` pour que la musique parte avec le document :

````markdown
```mdmix 90 studio autoplay
00|h-------|f-------|j-------|g-------|
28|l-------|j-------|n-------|k-------|
```
````

### Avec une IA

Une IA qui écrit du texte ne produit pas de son. Mais une musique en lettres, elle sait l’écrire :

- tout est du texte, dans un bloc de code, sans fichier à joindre ;
- un signe vaut toujours une croche : pour vérifier une mesure, il suffit de compter ses signes ;
- les règles sont assez courtes pour tenir dans la demande ;
- une erreur est nommée, piste et mesure, et l’IA peut se corriger.

Trois prompts à copier ; les deux premiers contiennent les règles :

- **[Composer un morceau](prompts/compose.fr.md)** : la demande qui a donné « Cave, 4 heures ».
- **[D’une vidéo à md|mix](prompts/from-a-video.fr.md)** : joignez une vidéo, recevez un arrangement de sa musique.
- **[La musique d’un rapport](prompts/from-a-report.fr.md)** : une piste par thème, et une fin comme celle du texte.

**Si votre assistant sait ouvrir une page web**, inutile de copier les règles. Demandez-lui, avec vos mots :

```text
Lis https://raw.githubusercontent.com/pat-the-geek/mdmix/main/AI.md puis écris-moi un md|mix lent et triste.
```

[`AI.md`](AI.md) est écrit pour l’assistant, en anglais : les règles, les instruments, ce qu’il faut vérifier, et comment répondre avec un lien qui joue le morceau. Il vous répond dans votre langue.

**Si vous utilisez souvent md|mix**, installez la [skill](skills/mdmix/) : l’assistant la charge de lui-même quand vous parlez de md|mix, vérifie chaque mesure avec un petit script et calcule le lien. Pour Claude Code :

```bash
git clone https://github.com/pat-the-geek/mdmix && mkdir -p ~/.claude/skills && cp -R mdmix/skills/mdmix ~/.claude/skills/
```

Pour Codex, copiez le même dossier dans `~/.agents/skills/`. Dans l’app Claude, ajoutez-le sous forme de fichier ZIP dans les réglages, à la rubrique des skills.

### Dans un article

Un texte sur la musique parle de sons que le lecteur n’entend pas. Ici, l’exemple joue au milieu de l’explication. [Krautrock : ce qui change quand le rythme reste](https://ok-ia.ch/mdviewerweb?lang=fr&doc=/mdviewer/exemples/krautrock.md) est un article écrit par un assistant, Codex, et traduit en anglais par un autre, dot, avec trois petites études originales à écouter en lisant.

### Pour apprendre et enseigner

On peut suivre un morceau sans connaître le solfège. [Majeur ou mineur ?](examples/major-or-minor.fr.md) est une leçon en deux mesures, avec trois questions. On coupe une piste pour suivre les autres, on compte les signes pour voir un rythme, on change une lettre et on réécoute.

Écoutez une leçon avant de la donner : une IA peut se tromper de note. Et md|mix n’apprend pas à lire une portée.

### Dans une page web

```html
<script src="mdmix.js"></script>
<div class="okia-mdmix" data-tempo="126"><pre>
20|aaaaaaaa|aaaaaaCc|
80|b-tsb-ts|b-tsbbts|
</pre></div>
<script>MDMIX.langue = 'fr'; MDMIX.poser(document)</script>
```

`MDMIX.poser` fait de chaque bloc un lecteur. Pour de vrais instruments, ajoutez `data-studio` au bloc et gardez les fichiers utiles dans un dossier `mdmix-sons`, à côté de `mdmix.js` ; chacun n’est lu que si un morceau le joue. Sans eux, `studio` joue des instruments calculés. Pour que la musique parte avec la page, ajoutez `data-autoplay` et appelez `MDMIX.demarrer(document)` ; un navigateur attend le premier geste.

Le lecteur parle 15 langues, le français par défaut : `en` `de` `es` `it` `ja` `ko` `zh-Hans` `pt-BR` `nl` `ru` `uk` `tr` `vi` `hi`.

### Pour sortir la musique

Deux boutons terminent la barre du lecteur. **Copier** prend le bloc entier, prêt à coller dans un document ou une demande. **Exporter** en fait un fichier :

- **WAV** : le son tel que vous l’entendez, une fois, avec sa résonance jusqu’au bout ;
- **MIDI** : les notes, pour GarageBand, Logic ou un autre logiciel de musique. Un son d’usine devient l’instrument General MIDI le plus proche.

Une piste coupée n’y est pas : c’est ainsi qu’on exporte une piste seule. Depuis un script :

```js
const morceau = MDMIX.lire(texte, '90 studio');
MDMIX.midi(morceau);         // Uint8Array, aussi dans Node
await MDMIX.wav(morceau);    // Uint8Array, dans un navigateur
MDMIX.livrer = null;         // avant poser : ni copie, ni export
```

### Pour vérifier un morceau

```bash
node check.mjs examples/salon.md fr
```

La ligne et la mesure en faute sont nommées, et la commande finit par un code d’erreur. Pratique quand une IA vient d’écrire quelque chose.

### Avec un son à soi

Un son d’usine est une recette : quelques ondes, un filtre, une enveloppe. Remplacez-en une avant d’appeler `MDMIX.poser`. L’entrée 8 répond aux codes `40` à `47` :

```js
MDMIX.RECETTES[8] = { nom: 'Mon son',
  ondes: [['sawtooth', 1, 1, -9], ['square', 2, .4, 9]],
  sature: 6, filtre: ['lowpass', 900, 8, 5, .2],
  env: [.002, .3, .6, .05], n: .8 };
```

Les mots d’une recette sont expliqués en tête de la partie 2 de `mdmix.js`. Pour entendre un son se construire étape par étape, avec des curseurs, voyez [toute l’histoire](https://ok-ia.ch/mdviewer/coulisses-mdmix.html).

## Comment le son est fait

**À l’usine**, rien n’est enregistré. Chaque son est calculé pendant que vous écoutez, en seize familles et deux batteries : la guitare est une corde simulée, le métal une somme de sons purs qui ne s’accordent pas entre eux. La batterie et les guitares jouent dans une pièce courte, les machines dans un hangar plus long. Chaque coup de marteau baisse un instant les machines, jamais les guitares. Le batteur appuie sur les temps et joue plus léger entre eux. Deux notes ne sont jamais tout à fait pareilles, mais ce hasard dépend de leur place dans le morceau : le même texte donne toujours les mêmes sons.

**Avec `studio`**, des enregistrements jouent, chaque instrument à quelques hauteurs ; le lecteur prend le plus proche et le fait tourner un peu plus vite ou un peu moins vite. Les basses, l’orgue et la batterie restent calculés.

**Le nombre après le logo** est la version du moteur, aussi dans `MDMIX.version`. Il monte quand un morceau ne sonne plus pareil. La version 2.0 rééquilibre le groupe : une grosse caisse qui ne couvre plus tout, des guitares plus pleines, une corde pincée dans la basse machine. Le texte des morceaux n’a pas changé. La version 2.1 ajoute deux vraies voix, une femme et un homme, avec `studio`.

## Ce que md|mix ne fait pas

- Tous les signes ont la même durée : pas de triolet, et pour des doubles croches il faut doubler le tempo.
- Une piste joue une note à la fois. Pour un accord, il faut plusieurs lignes.
- Sans `studio`, les codes suivent l’ordre des familles du General MIDI, mais pas leur son : `00` n’est pas un piano, c’est de la tôle.
- Les instruments enregistrés n’ont qu’une façon de jouer : ni legato, ni pédale. Un musicien fait mieux.
- Il écrit des fichiers MIDI, mais n’en lit pas.

Écrire la musique en simples lettres n’est pas une idée neuve : Chris Walshaw notait déjà ainsi des airs folk dans les années 1980, et c’est devenu la [notation ABC](https://abcnotation.com/history). md|mix lui doit un salut.

Il reste petit exprès. Pour des partitions à imprimer, voyez [abcjs](https://github.com/paulrosen/abcjs) ; pour programmer de la musique en direct, [Strudel](https://strudel.cc).

## Dans ce dépôt

| | |
|---|---|
| [`SPEC.fr.md`](SPEC.fr.md) | Le format, précisément |
| [`AI.md`](AI.md) · [`skills/`](skills/mdmix/) | Les règles, pour un assistant |
| [`mdmix.js`](mdmix.js) | L’analyseur, les sons et le lecteur |
| [`mdmix-sons/`](mdmix-sons/) | Les instruments enregistrés, et [d’où ils viennent](mdmix-sons/README.md) |
| [`examples/`](examples/) · [`prompts/`](prompts/) | Des morceaux, et des demandes pour une IA |
| [`index.html`](index.html) | Une page pour écouter et essayer |
| [`check.mjs`](check.mjs) · [`test/`](test/) | Un vérificateur pour le terminal, et les tests : `node --test` |

## Licence

Le programme, le format, les exemples et les prompts sont sous [licence MIT](LICENSE) : vous pouvez les utiliser, les modifier et les vendre, en gardant la mention de licence. Vous pouvez aussi écrire votre propre lecteur.

Les enregistrements de `mdmix-sons/` gardent la licence de leur source : CC0, sauf le piano électrique, de Jeffrey Learman, et la voix de femme, tirée de VocalSet, de Julia Wilkins, Prem Seetharaman, Alison Wahl et Bryan Pardo, tous deux sous CC BY 4.0. Merci à eux, ainsi qu’à Versilian Studios, FreePats et Karoryfer Samples, qui les offrent à tous : [le détail](mdmix-sons/README.md).

Fait par [OK-ia](https://ok-ia.ch).
