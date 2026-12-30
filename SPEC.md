# The md|mix format

[Français](SPEC.fr.md) · [Back to the README](README.md)

This text describes what the player in this repository, [`mdmix.js`](mdmix.js), reads. A piece is plain text. It has no error that stops it: what cannot be read is reported, and the rest plays.

## The block

In Markdown, a piece is a fenced code block. Its opening line reads:

```text
```mdmix [tempo] [studio] [autoplay]
```

- The name is `mdmix`, `md|mix` or `md-mix`, in any case. The fence is three or more backticks or tildes.
- **tempo**: beats per minute, a whole number. 120 if missing; brought back between 30 and 300.
- **studio**: the codes play the [real instruments](#with-studio) instead of the [factory](#in-the-factory).
- **autoplay**: the first such piece starts when the document is read, or when its slide appears. A browser waits for a first gesture.

Empty lines are ignored. The piece plays in a loop.

## A track

```text
20|aaaaaaaa|aaaaaaCc|
```

- Two hexadecimal digits, `00` to `FF`: the instrument.
- An optional `|`, then the characters, one per **eighth note**.

| Character | Meaning |
|---|---|
| `a` to `z` | A note, or a hit on a percussion track |
| `A` to `Z` | The same note one semitone higher, or a harder hit |
| space | A rest |
| `-` | The previous note goes on. After a rest, it stays a rest |
| `\|` | A bar line. It takes no time |
| anything else | A rest |

An accented letter counts as its plain letter. An en dash counts as one `-` and an em dash as two, because some keyboards replace them while you type.

A track plays one note at a time. Several tracks may use the same instrument: that is how a chord is written.

## Pitch

The letters climb the white keys of a piano from A2 (110 Hz). A capital adds one semitone, so `E` sounds like `f`, and `B` like `c`.

| | A | B | C | D | E | F | G |
|---|---|---|---|---|---|---|---|
| from A2 | `a` | `b` | `c` | `d` | `e` | `f` | `g` |
| from A3 | `h` | `i` | `j` | `k` | `l` | `m` | `n` |
| from A4 (440 Hz) | `o` | `p` | `q` | `r` | `s` | `t` | `u` |
| from A5 | `v` | `w` | `x` | `y` | `z` | | |

Octave numbers change at C: `c` is C3, `j` is C4, middle C. Basses sound one octave lower than written.

## Bars

- A bar line puts all tracks back together. Bar *n* starts at the same moment in every track.
- A bar is as long as its longest version among the tracks. A shorter one is completed with silence **and reported**; an empty one is not a mistake.
- Nothing requires eight characters. Eight is one bar of 4/4, and the easiest to count.
- The `|` at the end of a line is optional.
- A track written as a single bar runs straight on from the start, whatever the bars of the others, and is never reported.
- A piece lasts at least eight characters. A track that ends earlier is silent until the loop.

## Volume

```text
40|hh hj h |hh hO h |mm mo m |
  |2<<<<<<<|<<<<<<<9|7       |
```

A line that starts with **two spaces**, or directly with `|`, and holds only digits, `<`, `>`, `|` and spaces sets the volume of the track just above. Placed before the first track, it sets the whole piece.

- A digit from `0` to `9` holds until the next one. `0` is silent, `7` is normal, and is where every track starts.
- `<` and `>` slide in a straight line from the last value to the next digit. The digit gives the target; the direction of the sign is for the reader.
- With no digit after it, `<` goes up to 9 and `>` down to 0, at the end of the run of signs.
- A space changes nothing.
- The volume of the piece multiplies the volume of the track, normal being 7; the result stops at 9.

The player turns a volume *v* into a gain of (*v* / 7)<sup>1.6</sup>.

## In the factory

Without `studio`, codes `00` to `7F` are sixteen families of eight. The last digit goes from the cleanest to the dirtiest: `20` is a clean machine bass, `27` a filthy one.

| Codes | Sound |
|---|---|
| `00`–`07` | Struck sheet metal |
| `08`–`0F` | Pipes |
| `10`–`17` | Grinding organ |
| `18`–`1F` | Distorted guitar |
| `20`–`27` | Machine bass |
| `28`–`2F` | Cold strings |
| `30`–`37` | Robot voice |
| `38`–`3F` | Siren |
| `40`–`47` | Acid |
| `48`–`4F` | Steam |
| `50`–`57` | Saw |
| `58`–`5F` | Drone |
| `60`–`67` | Radio |
| `68`–`6F` | Spring |
| `70`–`77` | Anvil |
| `78`–`7F` | Static |

From `80` to `FF`, letters are hits, and the first digit chooses the room: `8` the factory, `9` a studio kit, `A` a deeper, longer hangar, up to `F`, a toy.

| Letter | `80`, the factory | `90`, the studio kit |
|---|---|---|
| `b` | hammer | kick |
| `t` | press | snare |
| `s` | spark | hi-hat |
| `c` | chain | open hi-hat |
| `p` | barrel | tom |
| `d` | anvil | cymbal |
| any other | a metal plate, smaller and higher from `a` to `z` | the same plate |

A hit has its own length: `-` after it does not make it longer.

## With studio

The codes are the General MIDI programs, in hexadecimal **from 00**, each family reduced to a few instruments.

| Codes | Instrument |
|---|---|
| `00`–`03` | Piano |
| `04`–`07` | Electric piano |
| `08`–`0A` | Glockenspiel |
| `0B` | Vibraphone |
| `0C`–`0F` | Marimba |
| `10`–`12` | Organ |
| `13`–`17` | Church organ |
| `18`–`19` | Acoustic guitar |
| `1A`–`1C` | Clean guitar |
| `1D`–`1F` | Distorted guitar |
| `20` | Double bass |
| `21`–`25` | Bass |
| `26`–`27` | Synth bass |
| `28`–`2C` | Violins |
| `2D` | Pizzicato |
| `2E`–`2F` | Harp |
| `30`–`33` | String orchestra |
| `34`, `37` | Choir |
| `35` | Female voice, singing "ah" |
| `36` | Male voice, singing "ah", an octave below what is written |
| `38` | Trumpet |
| `39`–`3C` | Trombone |
| `3D`–`3F` | Brass |
| `40`–`47` | Saxophone |
| `48`–`4F` | Flute |
| `50`–`57` | Lead synth |
| `58`–`5F` | Pad |
| `60`–`67` | Bright pad |
| `68`–`6B` | Zither |
| `6C`–`7F` | Kalimba |

From `80` to `FF`, all codes play the studio kit, each first digit in its own room; the other letters are toms.

## Mistakes

A player should name two of them, and play the rest:

- a line that does not start with two hexadecimal digits: *Line 3: it must start with an instrument, from 00 to FF.* The line is ignored.
- a bar shorter than the same bar elsewhere: *Line 1, bar 2: 7 characters instead of 8, the rest is silent.*

Line 1 is the first line inside the block.

## Reading it from a program

```js
import MDMIX from './mdmix.js';
const piece = MDMIX.lire('20|aaaaaaaa|\n80|b-tsb-ts|', '126');

piece.tempo              // 126
piece.L                  // 8, the length in eighth notes
piece.barres             // [0, 8], where the bars start, and the end
piece.pistes[0].prog     // 32, the instrument (0x20)
piece.pistes[0].notes    // [{ c: 0, d: 1, s: 'a', h: 45 }, …] start, length, letter, MIDI number
piece.avis               // the mistakes; MDMIX.expliquer(mistake) says them in words
```

On a percussion track, `h` is the strength of the hit, not a pitch.
