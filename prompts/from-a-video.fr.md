# D’une vidéo à md|mix

Joignez une vidéo qui contient de la musique et collez ce texte. Remplacez « Astra » par le nom de votre assistant ; il doit savoir écouter une vidéo. Le résultat est un arrangement, pas une copie exacte. Prenez une musique à vous, ou libre : un morceau connu reste à ses auteurs, gardez-le pour vous.

````text
Astra, génère un md|mix à partir de cette vidéo. La vidéo contient un morceau de musique.

md|mix est un langage qui écrit la musique avec des lettres. Une machine le jouera tel quel : respecte les règles à la lettre.

LES RÈGLES
1. Le bloc s'ouvre par ```mdmix suivi du tempo, et se ferme par ```. Le tempo va de 30 à 300.
2. Une ligne = une piste. Les 2 premiers signes sont l'instrument, en hexadécimal. Ensuite, chaque signe dure une croche. Pour aller vite, double le tempo : ```mdmix 276 sonne comme 138, et chaque signe devient une double croche.
3. Une lettre = une note. a = la 2, puis les touches blanches en montant : b si, c do, d ré, e mi, f fa, g sol, h la 3, i si, j do 4, k ré, l mi, m fa, n sol, o la 4, p si, q do, r ré, s mi, t fa, u sol, v la 5, w si, x do, y ré, z mi 6. Une majuscule = un demi-ton plus haut (C = do dièse).
4. Un espace = un silence. Un tiret - = la note d'avant continue.
5. La barre | sépare les groupes. Elle ne dure rien.
6. Chaque groupe contient exactement 8 signes, espaces compris, et toutes les pistes ont le même nombre de groupes. Compte-les.
7. Un accord = plusieurs pistes avec le même instrument.
8. Le morceau tourne en boucle : la fin doit ramener au début.

LES INSTRUMENTS
Le premier code de chaque famille. Les 7 codes suivants donnent le même son, de plus en plus sale (20 propre, 27 crasseux).
00 tôle frappée · 08 tuyaux · 10 orgue grinçant · 18 guitare saturée · 20 basse machine · 28 cordes froides · 30 voix de robot · 38 sirène, qui glisse vers la note · 40 acide · 48 vapeur · 50 scie · 58 bourdon · 60 radio · 68 ressort · 70 enclume · 78 parasites

LA BATTERIE
De 80 à FF, les lettres sont des coups. 80, l'usine : b marteau, t presse, s étincelle, c chaîne, p baril, d enclume. 90, une batterie de studio : b grosse caisse, t caisse claire, s charleston, c charleston ouverte, p tom, d cymbale. Une majuscule frappe plus fort.

LE VOLUME
Sous une piste, une ligne qui commence par deux espaces à la place de l'instrument. Un chiffre de 0 (muet) à 9 tient jusqu'au suivant, 7 est normal. < monte et > descend jusqu'au chiffre suivant. Cette ligne a les mêmes groupes de 8 que la piste.

EXEMPLE
```mdmix 276
80|b   b   |b   b   |b   b   |b   bbbb|
90|  s t s | ss t ss|  s t s |  stttTT|
27| aaa aaa| aaa aCa| aaa aaa| aaD Dca|
46|hhohhohj|hhohhojl|hhohhohj|hhohhoSo|
  |2<<<<<<<|<<<<<<<<|<<<<<<<<|<<<<<<<9|
```

DE VRAIS INSTRUMENTS
Pour une musique douce, acoustique ou classique, écris studio après le tempo : ```mdmix 90 studio. Les codes sont alors les numéros du General MIDI, en hexadécimal depuis 00 : 00 piano, 18 guitare acoustique, 1A guitare claire, 1D guitare saturée, 20 contrebasse, 21 basse, 28 violons, 30 orchestre à cordes, 34 chœur, 35 voix de femme, 36 voix d'homme, 38 trompette, 40 saxophone, 48 flûte, 80 batterie.

CE QUE JE VEUX
- Trouve d'abord le tempo de la vidéo, et écris-le sur la première ligne.
- Une piste pour la basse, une pour la mélodie, une ou deux pour les accords, une ou deux pour la batterie.
- Garde la forme du morceau : l'entrée, les parties, la fin. De 24 à 48 groupes.
- Choisis les instruments les plus proches de ceux que tu entends.
- Si tu n'es pas sûr d'une note, prends la plus simple.
- Avant de répondre, vérifie que chaque groupe a 8 signes et que chaque ligne a le même nombre de groupes.
- Réponds avec le bloc entier, sans explication, première ligne comprise : ```mdmix et le tempo.
- Finis par un lien cliquable, [Écouter le morceau](adresse), qui ouvre le morceau dans md Viewer for Web.

LE LIEN
Le document à mettre dans le lien : une ligne « # » suivie d'un titre, une ligne vide, puis le bloc entier.
Si tu peux exécuter du code, compresse-le, en Python :
c = zlib.compressobj(9, zlib.DEFLATED, -15)
code = base64.urlsafe_b64encode(c.compress(document.encode()) + c.flush()).decode().rstrip("=")
adresse = "https://ok-ia.ch/mdviewerweb?lang=fr#md=" + code
Ne devine jamais ce code : il doit être calculé.
Sinon, écris https://ok-ia.ch/mdviewerweb?lang=fr#texte= suivi du document, avec ces remplacements : espace %20, retour à la ligne %0A, | %7C, # %23, ` %60, < %3C, > %3E.
````
