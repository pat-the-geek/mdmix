# Compose a piece

This is the request that gave [Cellar, 4 a.m.](../examples/cellar-4-am.md), tidied up: the rules, the style, the shape. The guitar was later moved onto the beat, by ear. Paste the request into the assistant of your choice. It will not give the same notes: every try is another piece. To change the mood, rewrite “The style” and “What I want”.

````text
Compose a piece in md|mix, a language that writes music with letters. A machine will play it exactly as written: follow the rules to the letter.

THE STYLE
Industrial techno, dirty and fast: a straight, heavy beat, a distorted bass that fills the gaps, chopped guitars, hits on sheet metal, sudden silences. Everything must be original: do not reuse any existing melody.

THE RULES
1. The block opens with ```mdmix followed by the tempo, and closes with ```. The tempo goes from 30 to 300.
2. One line = one track. The first 2 characters are the instrument, in hexadecimal. Then each character lasts an eighth note. To go fast, double the tempo: ```mdmix 276 sounds like 138, and each character becomes a sixteenth note.
3. One letter = one note. a = A2, then the white keys going up: b B2, c C3, d D3, e E3, f F3, g G3, h A3, i B3, j C4, k D4, l E4, m F4, n G4, o A4, p B4, q C5, r D5, s E5, t F5, u G5, v A5, w B5, x C6, y D6, z E6. Uppercase = one semitone higher (C = C sharp 3).
4. A space = a rest. A hyphen - = the previous note goes on.
5. The bar | separates the groups. It takes no time.
6. Each group has exactly 8 characters, spaces included, and all tracks have the same number of groups. Count them.
7. A chord = several tracks with the same instrument.
8. The piece loops: its end must lead back to its start.

THE INSTRUMENTS
The first code of each family. The 7 codes after it give the same sound, dirtier and dirtier (20 clean, 27 filthy).
00 struck sheet metal · 08 pipes · 10 grinding organ · 18 distorted guitar · 20 machine bass · 28 cold strings · 30 robot voice · 38 siren, sliding to the note · 40 acid · 48 steam · 50 saw · 58 drone · 60 radio · 68 spring · 70 anvil · 78 static

THE DRUMS
From 80 to FF, letters are hits. 80, the factory: b hammer, t press, s spark, c chain, p barrel, d anvil. 90, a studio kit: b kick, t snare, s hi-hat, c open hi-hat, p tom, d cymbal. Uppercase hits harder.

THE VOLUME
Under a track, a line that starts with two spaces in place of the instrument. A digit from 0 (silent) to 9 holds until the next one, 7 is normal. < rises and > falls to the next digit. This line has the same groups of 8 as the track.

EXAMPLE
```mdmix 276
80|b   b   |b   b   |b   b   |b   bbbb|
90|  s t s | ss t ss|  s t s |  stttTT|
27| aaa aaa| aaa aCa| aaa aaa| aaD Dca|
46|hhohhohj|hhohhojl|hhohhohj|hhohhoSo|
  |2<<<<<<<|<<<<<<<<|<<<<<<<<|<<<<<<<9|
```

WHAT I WANT
- Tempo 276, 32 groups, 6 tracks.
- A real shape: an entrance, a build-up, a break where the kick disappears, then the return, more violent than before.
- Silences: a track that goes quiet gives its strength to the next one.
- At least one rise in volume.
- Before answering, check that each group has 8 characters and that every line has the same number of groups.
- Answer with the whole block, with no explanation, first line included: ```mdmix and the tempo.
- End with a clickable link, [Listen to the piece](address), that opens the piece in md Viewer for Web.

THE LINK
The document to put in the link: a line with “#” followed by a title, an empty line, then the whole block.
If you can run code, compress it, in Python:
c = zlib.compressobj(9, zlib.DEFLATED, -15)
code = base64.urlsafe_b64encode(c.compress(document.encode()) + c.flush()).decode().rstrip("=")
address = "https://ok-ia.ch/mdviewerweb?lang=en#md=" + code
Never guess that code: it must be computed.
Otherwise, write https://ok-ia.ch/mdviewerweb?lang=en#texte= followed by the document, with these replacements: space %20, new line %0A, | %7C, # %23, ` %60, < %3C, > %3E.
````
