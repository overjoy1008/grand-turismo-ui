"""Optional cross-check against the original 1080p60 study recording.

Run with Python, numpy, opencv-python-headless and node from this checkout.
The video and the original audio remain local. No network access is needed.
"""
from pathlib import Path
import json
import subprocess

import cv2
import numpy as np


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "references/video/validation/autumn-first.mp4"
FIRST = 1170
END = 3624


def readings(clip="lap1", start=FIRST):
    code = """
    const {readFileSync} = require('node:fs');
    const files = ['traces', 'race', 'inputs', 'dial', 'sessions', 'lap-traces', 'lap2-traces', 'lap'];
    const js = files.map(f => readFileSync('preview-' + f + '.js', 'utf8')).join('\\n');
    const api = require('node:vm').compileFunction(js +
      '\\nreturn {firstLap, reviewClips, launchReading};')();
    const {firstLap, reviewClips, launchReading} = api;
    const rows = [];
    const clip = reviewClips[process.argv[1]];
    for (let i = Number(process.argv[2]); i < clip.count; i++) {
      if (clip === reviewClips.launch) {
        rows.push(launchReading(i));
        continue;
      }
      const race = firstLap.race(i);
      rows.push({...firstLap.read(i), ...firstLap.timing(i), position: race.position,
        total: race.total, names: race.entries.map(d => d.name)});
    }
    console.log(JSON.stringify(rows));
    """
    return json.loads(subprocess.check_output(["node", "-e", code, clip, str(start)], cwd=ROOT))


def check(label, actual, expected):
    fail = np.flatnonzero(np.asarray(actual) != np.asarray(expected))
    if len(fail):
        i = fail[0]
        raise AssertionError(f"{label} F{FIRST+i} source {actual[i]}, HUD {expected[i]} ({len(fail)} differences)")
    print(label, len(expected), "frames verified")


def edges(pixels, axis=2):
    diff = np.diff(pixels.astype(np.float32), axis=axis).reshape(len(pixels), -1)
    return diff / np.maximum(np.linalg.norm(diff, axis=1, keepdims=True), .01)


def classify(images, samples, first=0):
    # Compare edges in both directions to suppress moving scenery.
    images = np.asarray(images)
    x = np.concatenate([edges(images, 1), edges(images, 2)], axis=1)
    return (x[FIRST-first:] @ x[np.asarray(samples)-first].T).argmax(1)


def main():
    expected = readings()
    launch = readings("launch", 0)
    # Follow the arc in the 1080p source, sampling below the steering dot.
    x = np.arange(98, 494)
    y = np.round(9 + (x-296)**2 / 2770).astype(int)
    assert len(expected) == END - FIRST
    cap = cv2.VideoCapture(str(SOURCE))
    if not cap.isOpened():
        raise FileNotFoundError(SOURCE)
    if (cap.get(3), cap.get(4), cap.get(5)) != (1920, 1080, 60):
        raise ValueError("Expected a 1920 x 1080, 60 fps recording beginning at 182 s")

    speed, gear, place, lap, abs_on, footer, clocks, ranks = [], [], [], [], [], [], [], []
    fractions = []
    for f in range(END):
        ok, frame = cap.read()
        if not ok:
            raise ValueError(f"Recording stopped at F{f}")
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        if f < len(launch):
            sample = launch[f]
            # Fit a single continuous bar from its bottom edge. Give a
            # partially covered row less weight than solid white fill.
            rows = frame[963:1047, 1201:1209, 1].mean(1)
            filled = np.cumsum(np.clip((rows[::-1]-223)/5, -1, 1)).argmax() + 1
            assert abs(filled - round(sample["throttle"] * .84)) <= 1, f"Throttle F{f}"
            strip = frame[930 + y[:, None] + np.arange(15, 22), 664 + x[:, None]].mean(1)
            blue, green, red = strip.T
            if f < 274:
                on = np.mean((green-red)[5:50]) > 49
                assert on == (not sample["off"]), f"Shift flash F{f}"
            else:
                lit = (red > 117) & ((red-green > 44) | (blue-green > 49))
                pct = (np.cumsum(lit*2-1).argmax()+1) / 3.96
                assert abs(pct - sample["revs"]) <= 1, f"RPM F{f}"
        speed.append(gray[982:1014, 867:945].copy())
        fractions.append(gray[248:276, 972:1052].copy())
        if f < FIRST:
            continue
        gear.append(gray[981:1029, 976:1036].copy())
        place.append(gray[57:99, 61:94].copy())
        lap.append(gray[78:112, 293:317].copy())
        lamp = frame[969:999, 600:629]
        abs_on.append(lamp[:, :, 2].mean() - lamp[:, :, 1].mean() > 30)
        footer.append(gray[1012:1037, 1709:1795].copy())
        clocks.append(gray[248:276, 867:1052].copy())
        ranks.append(gray[170:552, 90:220].copy())
    cap.release()
    print("Launch throttle and RPM", len(launch), "frames verified")

    speed = np.asarray(speed)
    tens = classify(speed[:, :, :38], [1490, 1570, 1170, 1250, 3570]) + 3
    ones = classify(speed[:, :, 41:], [419, 425, 430, 435, 440, 446, 451, 457, 463, 469])
    check("mph", tens*10+ones, [v["mph"] for v in expected])
    check("gear", classify(gear, [1190, 3590], FIRST)+2, [v["gear"] for v in expected])
    check("ABS", abs_on, [v["abs"] for v in expected])
    rank = classify(place, [2220, 1190, 1810], FIRST)+2
    check("position", rank, [v["position"] for v in expected])
    check("lap", classify(lap, [1250, 3611], FIRST)+1, [v["lap"] for v in expected])
    check("radar", classify(footer, [2300, 2800], FIRST), np.arange(FIRST, END) >= 2476)

    # Unlike sector times, the zero on the left never changes its glyph.
    zero = np.asarray(clocks, dtype=np.float32)[:, :, :26]
    weight = edges(zero)[1430-FIRST]
    strength = np.diff(zero, axis=2).reshape(len(zero), -1) @ weight
    check("timer blanking", strength < 400, [v["blank"] for v in expected])
    live = np.ones(END-FIRST, dtype=bool)
    digits = edges(np.asarray(clocks)[:, :, 38:])
    for lo, hi, ref, ms in [(1645, 1825, 1711, 23203), (2893, 3074, 2990, 44021), (3599, END, 3605, 55770)]:
        live[lo-FIRST:hi-FIRST] = False
        score = digits @ digits[ref-FIRST]
        for f in range(lo, hi):
            reading = expected[f-FIRST]
            assert reading["milliseconds"] == ms
            if not reading["blank"] and score[f-FIRST] < .89:
                raise AssertionError(f"Split glyphs differ at F{f}")

    # F431..490 contain one full second. The recording occasionally advances
    # by a tick and then repeats the same reading on the following frame.
    frac = edges(np.asarray(fractions))
    scores = frac[FIRST:] @ frac[431:491].T
    ticks = np.arange(FIRST, END) - 251
    f = np.arange(END-FIRST)
    early = scores[f, (ticks+1) % 60] > scores[f, ticks % 60]
    milliseconds = (ticks + early) * 1000 // 60
    for i in np.flatnonzero(live):
        if milliseconds[i] != expected[i]["milliseconds"]:
            raise AssertionError(f"Clock drift at F{FIRST+i}")
    print("clock and three holds verified")

    # Each inserted time gap moves the names below it down by 28 pixels.
    def name_crop(i, n):
        mid = 22 + 40*(n-1) + 28*int(rank[i] <= n) + 28*int(rank[i] < n)
        return ranks[i][mid-10:mid+11]

    templates = {}
    for f in (1190, 2640, 3600):
        for n, name in enumerate(expected[f-FIRST]["names"], 1):
            templates.setdefault(name, name_crop(f-FIRST, n))
    labels = np.asarray(list(templates))
    samples = edges(np.asarray(list(templates.values())))
    for n in range(1, 9):
        observed = edges(np.asarray([name_crop(i, n) for i in range(len(rank))]))
        check(f"rank {n}", labels[(observed @ samples.T).argmax(1)], [v["names"][n-1] for v in expected])


if __name__ == "__main__":
    main()
