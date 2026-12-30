# md|mix, for AI assistants

This page is written for you, the assistant. It holds everything you need to write music in md|mix, a small language where a line is a track and a letter is a note. Answer in the user's language. The full format is in [SPEC.md](https://raw.githubusercontent.com/pat-the-geek/mdmix/main/SPEC.md).

<!-- rules -->
## The block

````markdown
```mdmix 126
20|aaaaaaaa|aaaaaaCc|
80|b-tsb-ts|b-tsbbts|
```
````

1. The block opens with ```` ```mdmix ```` followed by the tempo, from 30 to 300, and closes with ```` ``` ````.
2. One line = one track. The first 2 characters are the instrument, in hexadecimal, then `|`. After that, each character lasts an eighth note. The tempo counts quarter notes, so 8 characters are one bar of 4/4. To go fast, double the tempo: 276 sounds like 138, each character becomes a sixteenth note, and 8 characters are only half a bar. If the user asks for 16 bars at that speed, write 32.
3. One letter = one note. The letters climb the white keys from A2: `a` A2, `b` B2, `c` C3, `d` D3, `e` E3, `f` F3, `g` G3, `h` A3, `i` B3, `j` C4, `k` D4, `l` E4, `m` F4, `n` G4, `o` A4, `p` B4, `q` C5, `r` D5, `s` E5, `t` F5, `u` G5, `v` A5, `w` B5, `x` C6, `y` D6, `z` E6. Uppercase = one semitone higher: `C` is C sharp 3. There are no flats: B flat is `A`.
4. A space = a rest. A hyphen `-` = the previous note goes on.
5. `|` separates the bars and takes no time. End each line with one, so that no space is lost.
6. Write exactly 8 characters in each bar, spaces included, and the same number of bars in every track.
7. A track plays one note at a time. A chord = several tracks with the same instrument.
8. The piece loops: its end must lead back to its start.

## Volume

Under a track, a line that starts with two spaces instead of an instrument. A digit from 0 (silent) to 9 holds until the next one; 7 is normal. `<` rises and `>` falls from the last value to the next digit, which is the target, across the bars if needed: `2<<<<<<9` goes from 2 to 9. It has the same bars of 8 as its track. At each loop it starts again.

```text
46|hhohhohj|hhohhojl|
  |2<<<<<<<|<<<<<<<9|
```

## Instruments: the factory

Without any other word after the tempo, the sounds are industrial and computed. The first code of each family is the clean one; the 7 after it are dirtier and dirtier (`20` clean, `27` filthy).

`00` struck sheet metal · `08` pipes · `10` grinding organ · `18` distorted guitar · `20` machine bass · `28` cold strings · `30` robot voice · `38` siren, sliding to the note · `40` acid · `48` steam · `50` saw · `58` drone · `60` radio · `68` spring · `70` anvil · `78` static

## Instruments: `studio`

For soft, acoustic or classical music, write `studio` after the tempo: ```` ```mdmix 90 studio ````. The codes are then the General MIDI programs, in hexadecimal, counted from 00:

`00` piano · `04` electric piano · `08` glockenspiel · `0B` vibraphone · `0C` marimba · `10` organ · `13` church organ · `18` acoustic guitar · `1A` clean guitar · `1D` distorted guitar · `20` double bass · `21` bass · `26` synth bass · `28` violins · `2D` pizzicato · `2E` harp · `30` string orchestra · `34` choir · `35` female voice (sings "ah", no words, at ease from `j` to `z`) · `36` male voice ("ah" too, sounds an octave below what is written) · `38` trumpet · `39` trombone · `3D` brass · `40` saxophone · `48` flute · `50` lead synth · `58` pad · `68` zither · `6C` kalimba

## Drums

From `80` to `FF`, letters are hits, not notes. Uppercase hits harder.

- Only the first digit counts: `87` sounds like `80`. `A0` to `F0` are other rooms, from a deep hangar to a toy.
- `80`, the factory: `b` hammer, `t` press, `s` spark, `c` chain, `p` barrel, `d` anvil.
- `90`, a studio kit, and any drum code with `studio`: `b` kick, `t` snare, `s` hi-hat, `c` open hi-hat, `p` tom, `d` cymbal.
- A plain beat, 8 characters at a normal tempo: `b-tsb-ts`. At a doubled tempo it takes two bars: `b   t   |b   t   `, with the hi-hat on a track of its own.

## A complete example

Four bars of 8 at 276: fast, so these are two musical bars of sixteenth notes. The factory hammer keeps the beat, the bass fills the gaps, the acid line rises.

````markdown
```mdmix 276
80|b   b   |b   b   |b   b   |b   bbbb|
90|  s t s | ss t ss|  s t s |  stttTT|
27| aaa aaa| aaa aCa| aaa aaa| aaD Dca|
46|hhohhohj|hhohhojl|hhohhohj|hhohhoSo|
  |2<<<<<<<|<<<<<<<<|<<<<<<<<|<<<<<<<9|
```
````

## What makes a good piece

- 3 to 6 tracks: drums, bass, melody, one or two for chords. Codes `20` to `27` sound one octave lower than written: write the bass from `a` to `n`. The others sound as written.
- A shape: an entrance, a build-up, a break, a return. 16 to 32 bars of 8 characters, unless the user asks for a short loop.
- Silences: a track that goes quiet gives its strength to the next one.
- One key, and stay in it. If you are not sure of a note, take the simpler one.
- Original music, unless the user gives you a piece of their own.

## Before you answer

Count: 8 characters in every bar, the same number of bars on every line, volume lines included. This is the most common mistake. The player names the bar at fault, but plays it with a hole.
<!-- /rules -->

If you can run code, download [mdmix.py](https://raw.githubusercontent.com/pat-the-geek/mdmix/main/skills/mdmix/scripts/mdmix.py), which needs only Python 3: `python3 mdmix.py piece.md` checks the piece and prints the link below.

## The answer

Give the whole block, opening line included, then a link that plays it: `[Listen to the piece](address)`. The link carries a small Markdown document: a line with `#` and a title, an empty line, then the block. It opens in md Viewer for Web, and nothing after the `#` of the address is sent to the server.

- If you can run code, compress the document. Never guess this code: it must be computed.

```python
c = zlib.compressobj(9, zlib.DEFLATED, -15)
code = base64.urlsafe_b64encode(c.compress(document.encode()) + c.flush()).decode().rstrip("=")
address = "https://ok-ia.ch/mdviewerweb?lang=en#md=" + code
```

- Otherwise, write `https://ok-ia.ch/mdviewerweb?lang=en#texte=` followed by the document, with these replacements: space `%20`, new line `%0A`, `|` `%7C`, `#` `%23`, `` ` `` `%60`, `<` `%3C`, `>` `%3E`.

`lang` is the language of the page. Use the user's: `en`, `fr`, `de`, `es`, `it`, `ja`…
