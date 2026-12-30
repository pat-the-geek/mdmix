#!/usr/bin/env python3
"""Checks the md|mix pieces of a Markdown file, then prints a link that plays them. No library, no network.

    python3 mdmix.py piece.md [--lang fr]        exit code 1 if something is wrong

It names the same mistakes as mdmix.js, and two more that the player lets through in silence: a track, or a
volume line, whose number of bars is not the same as the others'."""
import argparse, base64, re, sys, unicodedata, zlib

BLOCK = re.compile(r"^ {0,3}(`{3,}|~{3,}) *md[|-]?mix\b([^\n]*)\n(.*?)^ {0,3}\1", re.I | re.M | re.S)
VOLUME = re.compile(r"(?: {2}|(?=\|))\|?[0-9<>| ]*")


def split(cells):
    bars = [""]
    for c in cells:
        c = unicodedata.normalize("NFD", c)[0]
        if c == "|":
            bars.append("")
        else:
            bars[-1] += {"—": "--", "–": "-"}.get(c, c)
    if len(bars) > 1 and not bars[-1].strip(" "):
        bars.pop()
    return bars


def check(text):
    """The tracks, the number of bars, the length in eighth notes, and the mistakes of one block."""
    tracks, volumes, wrong = [], [], []
    for n, line in enumerate(text.split("\n"), 1):
        if not line.strip():
            continue
        if VOLUME.fullmatch(line):
            volumes.append((n, split(re.sub(r"^(?: {2})?\|?", "", line))))
        elif not re.match(r"[0-9a-f]{2}", line, re.I):
            wrong.append(f"Line {n}: it must start with an instrument, from 00 to FF.")
        else:
            tracks.append((n, split(line[3:] if line[2:3] == "|" else line[2:])))
    if not tracks:
        wrong.append("No track in this block.")
    widths = {}
    for _, bars in tracks:
        if len(bars) > 1:
            for i, b in enumerate(bars):
                widths[i] = max(widths.get(i, 0), len(b))
    for n, bars in tracks:
        if len(bars) > 1:
            for i, b in enumerate(bars):
                if b and len(b) < widths[i]:
                    wrong.append(f"Line {n}, bar {i + 1}: {len(b)} characters instead of {widths[i]}, the rest is silent.")
    count = len(widths)
    for what, lines in (("", tracks), ("volume line, ", volumes)):
        for n, bars in lines:
            if len(bars) > 1 and len(bars) != count:
                wrong.append(f"Line {n}: {what}{len(bars)} bars, but the piece has {count}.")
    length = max([8, sum(widths.values())] + [len(bars[0]) for _, bars in tracks if len(bars) == 1])
    return len(tracks), count or 1, length, wrong


def main():
    p = argparse.ArgumentParser(description="Checks md|mix pieces and prints a link that plays them.")
    p.add_argument("file"), p.add_argument("--lang", default="en", help="language of the page: en, fr, de…")
    a = p.parse_args()
    with open(a.file, encoding="utf-8") as f:
        document = f.read()
    blocks, bad = BLOCK.findall(document), 0
    if not blocks:
        sys.exit("No md|mix block found.")
    for i, (_, info, text) in enumerate(blocks, 1):
        tracks, bars, length, wrong = check(text.removesuffix("\n"))
        number = re.search(r"[0-9]+", info)
        tempo = min(300, max(30, int(number[0]) or 120)) if number else 120
        print(f"Block {i}: {tracks} tracks, {bars} bars, tempo {tempo}{'' if number else ' (none written)'}, {round(length * 30 / tempo)} s, {len(wrong)} mistakes")
        for w in wrong:
            print("  " + w)
        bad += len(wrong)
    if bad:
        sys.exit("Correct the piece, then run this again to get its link.")
    c = zlib.compressobj(9, zlib.DEFLATED, -15)
    code = base64.urlsafe_b64encode(c.compress(document.encode()) + c.flush()).decode().rstrip("=")
    print(f"https://ok-ia.ch/mdviewerweb?lang={a.lang}#md={code}")


if __name__ == "__main__":
    main()
