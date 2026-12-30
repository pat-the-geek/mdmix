# Composer un morceau

Voici la demande qui a donné [« Cave, 4 heures »](../examples/cellar-4-am.md), remise au propre : les règles, le style, la forme. La guitare a ensuite été ramenée sur le temps, à l’oreille. Collez cette demande dans l’assistant de votre choix. Il ne redonnera pas les mêmes notes : chaque essai est un autre morceau. Pour changer d’ambiance, réécrivez « Le style » et « Ce que je veux ».

````text
Compose un morceau en md|mix, un langage qui écrit la musique avec des lettres. Une machine le jouera tel quel : respecte les règles à la lettre.

LE STYLE
Techno industrielle, sale et rapide : battement droit et lourd, basse saturée qui remplit les trous, guitares hachées, coups de tôle, silences brusques. Tout doit être original : ne reprends aucune mélodie existante.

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

CE QUE JE VEUX
- Tempo 276, 32 groupes, 6 pistes.
- Une vraie forme : une entrée, une montée, une coupure où la grosse caisse disparaît, puis le retour, plus violent qu'avant.
- Des silences : une piste qui se tait donne sa force à la suivante.
- Au moins une montée de volume.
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
