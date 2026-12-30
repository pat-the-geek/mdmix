# From a video to md|mix

Attach a video that contains music, and paste this. Replace “Astra” with the name of your assistant; it must be able to listen to a video. The result is an arrangement, not an exact copy. Use music that is yours, or free: a known piece still belongs to its authors, so keep it to yourself.

````text
Astra, generate a md|mix from this video. The video contains a piece of music.

md|mix is a language that writes music with letters. A machine will play it exactly as written: follow the rules to the letter.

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

REAL INSTRUMENTS
For soft, acoustic or classical music, write studio after the tempo: ```mdmix 90 studio. The codes are then the General MIDI numbers, in hexadecimal from 00: 00 piano, 18 acoustic guitar, 1A clean guitar, 1D distorted guitar, 20 double bass, 21 bass guitar, 28 violins, 30 string orchestra, 34 choir, 35 female voice, 36 male voice, 38 trumpet, 40 saxophone, 48 flute, 80 drums.

WHAT I WANT
- First find the tempo of the video, and write it on the first line.
- One track for the bass, one for the melody, one or two for the chords, one or two for the drums.
- Keep the shape of the piece: its intro, its parts, its ending. From 24 to 48 groups.
- Choose the instruments closest to the ones you hear.
- If you are not sure of a note, take the simplest one.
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
