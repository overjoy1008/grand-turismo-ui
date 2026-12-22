"""Compare recorded GT7 sound with the existing HUD traces, offline.

Python 3, NumPy, SciPy, FFmpeg and Node. Matplotlib is optional for charts.
Only short local blocks are decoded. No game samples are exported to docs.
"""
import argparse
from functools import lru_cache
from itertools import combinations
import json
from pathlib import Path
import re
import subprocess

import numpy as np
from scipy import ndimage, signal

ROOT = Path(__file__).resolve().parents[1]
VIDEO = ROOT / "references" / "video"
AUDIO = VIDEO / "sound-study"
RATE = 24_000
# YouTube ID, first second, exclusive end. Integer seconds simplify seeking.
AUTUMN = "sEE1g3626BQ"
TSUKUBA = "B_9yhtTD7cY"
KART = "dcfcAR_gOuA"
GRID = "wIEpEaMzMKY"
WINDOWS = {
    "autumn": (AUTUMN, 182, 202), "lap": (AUTUMN, 240, 244),
    "split": (AUTUMN, 289, 292), "pass": (AUTUMN, 821, 826),
    "pedals": (TSUKUBA, 77, 86), "best": (TSUKUBA, 169, 172),
    "slower": (TSUKUBA, 222, 225), "monza": ("mYU4vJFsyQM", 59, 73),
    "kart": (KART, 44, 50), "final": (KART, 234, 237),
    "grid": (GRID, 65, 73), "pit": (GRID, 518, 521),
    "fuel": ("RzjaJLdSHUM", 82, 90), "pad": ("50KXcj9N6XU", 39, 45),
    "fuel-onset": ("RzjaJLdSHUM", 12, 22), "sardegna": ("d4xk9Td9Jg0", 38, 46),
    "damage": (GRID, 439, 446), "redlap": ("ygZoqbzV3-s", 80, 86), "kartlap": (KART, 165, 174),
}
# Approximate time of the high start tone in each separate recording.
STARTS = [("autumn", 186.3), ("kart", 48.0), ("grid", 68.96)]


def decode(file, start, length):
    cmd = ["ffmpeg", "-v", "error", "-nostdin", "-ss", str(start), "-i", str(file),
           "-t", str(length), "-vn", "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"]
    data = np.frombuffer(subprocess.check_output(cmd), "<f4").reshape(-1, 2)
    if len(data) != round(length * RATE):
        raise ValueError(f"Unexpected decoded duration in {file.name}")
    return data


@lru_cache(maxsize=None)
def block(key):
    video, start, end = WINDOWS[key]
    local = AUDIO / (key + ".wav")
    if local.exists():
        return decode(local, 0, end - start)
    for extension in (".m4a", ".webm", ".mp4"):
        source = AUDIO / (video + extension)
        if source.exists():
            return decode(source, start, end - start)
    raise FileNotFoundError(f"Missing local audio for {key}: {local} or {video}.m4a")


def excerpt(key, start, end):
    first, last = WINDOWS[key][1:]
    if start < first or end > last:
        raise ValueError(f"Window outside {key}")
    return block(key)[round((start - first) * RATE):round((end - first) * RATE)]


def traces():
    # Read the measured data files without executing browser UI code.
    code = """
    const fs = require('node:fs'), vm = require('node:vm');
    const ctx = vm.createContext({});
    for (const file of ['preview-traces.js', 'preview-inputs.js', 'preview-dial.js'])
        vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
    process.stdout.write(vm.runInContext(
      'JSON.stringify([inputTraces, measuredInputs.tsukuba, measuredDial.rpm])', ctx));
    """
    return json.loads(subprocess.check_output(["node", "-e", code], cwd=ROOT))


def side(x):
    return (x[:, 0] - x[:, 1]) * 0.5


def db(x):
    return 20 * np.log10(np.maximum(np.abs(x), 1e-10))


def band(x, low, high):
    sos = signal.butter(5, (low, high), "bandpass", fs=RATE, output="sos")
    return signal.sosfiltfilt(sos, x)


def level(x):
    return db(np.sqrt(np.mean(x ** 2)))


def envelope(x, ms):
    size = round(RATE * ms / 1000)
    power = ndimage.uniform_filter1d(x.astype(float) ** 2, size)
    return db(np.sqrt(np.maximum(0, power)))


def peak_hz(x, times, low, high, width=.115, n=8192):
    """Strongest spectral bin in a preselected band, without using the RPM label."""
    radius = round(RATE * width / 2)
    centers = np.rint(np.asarray(times) * RATE).astype(int)
    if centers.min() < radius or centers.max() + radius > len(x):
        raise ValueError("FFT window crosses a clip boundary")
    hz = np.fft.rfftfreq(n, 1 / RATE)
    keep = (hz >= low) & (hz < high)
    taper = np.hanning(2 * radius)
    result = []
    for chunk in np.array_split(centers, max(1, len(centers) // 64)):
        samples = x[chunk[:, None] + np.arange(-radius, radius)]
        spectrum = np.abs(np.fft.rfft(samples * taper, n=n, axis=1))
        result.extend(hz[keep][spectrum[:, keep].argmax(axis=1)])
    return np.asarray(result)


def shift_pitch(x, time):
    offsets = np.arange(-.2, .6, .005)
    hz = peak_hz(x, time + offsets, 283, 397)
    return (np.median(hz[(offsets >= -.12) & (offsets < -.01)]),
            np.median(hz[(offsets >= .25) & (offsets < .36)]))


def autumn_pitch(x):
    # The recording's side channel reduces commentary in the final two windows.
    mid, stereo = (x.mean(1), side(x)) if x.ndim == 2 else (x, x)
    for lo, hi, y in [(1.7, 1.99, mid), (2.62, 2.9, mid), (5.11, 5.4, mid),
                      (7.38, 7.62, mid), (7.95, 8.22, mid),
                      (11.78, 12.04, stereo), (12.54, 12.84, stereo)]:
        ridge = peak_hz(y, np.arange(lo, hi, .01), 190, 353, n=16384)
        yield lo, hi, np.median(ridge)


def high_band(x):
    blocks = band(x, 3200, 9000).reshape(-1, RATE // 200)
    levels = ndimage.uniform_filter1d(db(np.sqrt(np.mean(blocks ** 2, axis=1))), 3)
    return (np.arange(len(levels)) + .5) / 200, levels


def burst(t, levels, frame):
    delta = t - frame / 30
    active = (delta >= -.03) & (delta < .145)
    base = np.median(levels[(delta >= -.18) & (delta < -.03)])
    peak = np.flatnonzero(active)[levels[active].argmax()]
    return t[peak], levels[peak] - base


def render(key, layer="mix"):
    from io import BytesIO
    from scipy.io import wavfile

    data = subprocess.check_output(["node", "tools/render-sound.cjs", key, "-", layer], cwd=ROOT)
    rate, pcm = wavfile.read(BytesIO(data))
    return signal.resample_poly(pcm.astype(float) / 32768, RATE, rate, axis=0)


def launch_pitch(figures):
    """Measure a moving band in the mixed recording and rendered output."""
    code = """
    const {drivingSound, reviewClips, launchReading} = require('./tools/render-sound.cjs');
    const {frames} = drivingSound.trace(reviewClips.opening);
    console.log(JSON.stringify([frames.slice(0, 504).map(s => Math.round(s.kmh/1.609344)),
        frames.slice(0, 324).map((s, f) => {
            const {throttle, revs, off} = launchReading(f);
            return [throttle, off ? 0 : revs];
        })]));
    """
    mph, controls = json.loads(subprocess.check_output(["node", "-e", code], cwd=ROOT))
    original = block("autumn").mean(1)
    mix = render("opening").mean(1)

    def peak(x, f):
        mid = round(f * RATE / 60)
        audio = x[mid-2100:mid+2100]
        mag = np.abs(np.fft.rfft(audio * np.hanning(len(audio)), n=RATE))
        return 160 + np.argmax(mag[160:365])

    print("frame   mph   recording Hz   render Hz")
    for f in [260, 270, 280, 290, 300, 310, 320, 330, 340, 350, 460, 480, 500]:
        print(f"{f:5} {mph[f]:5} {peak(original, f):14} {peak(mix, f):11}")
    # Use short windows to resolve the individual pulses. Speech can swamp
    # this band, so compare only the sections with a clear repeating sweep.
    filt = signal.butter(4, [490, 550], fs=RATE, btype="band", output="sos")
    def envelope(samples):
        band = signal.sosfiltfilt(filt, samples[:6*RATE])
        levels = 10*np.log10(1e-12 + (band.reshape(-1, RATE//60)**2).mean(1))
        return ndimage.gaussian_filter1d(levels, 1)

    levels = np.array([envelope(s) for s in (original, mix)])
    print("peak frames / drop to next trough (dB), recording then render")
    for f in [112, 129, 145, 161, 211, 228, 244]:
        section = levels[:, f-2:f+3]
        trough = levels[:, f+3:f+11].min(1)
        print(f-2+section.argmax(1), np.round(section.max(1) - trough, 1))
    if figures:
        from plot_sound import launch_plot, grid_plot
        grid_plot(np.array(controls), levels)
        launch_plot(mph, original, mix)


def compare(figures=False):
    """Measure the actual mixed PCM from the browser's synth, before volume adjustment."""
    print("Source recording | HUD synthesis")
    source = excerpt("autumn", 188.5, 201.5)
    synth = render("autumn")
    original = autumn_pitch(source)
    model = autumn_pitch(synth.mean(1))
    for (lo, hi, a), (_, _, b) in zip(original, model):
        print(f"Autumn {lo}-{hi}s  {a:.1f} | {b:.1f} Hz  (delta {b-a:+.1f})")

    # Use the same stereo difference and identical time windows. This is a
    # cornering-related band of the entire recording, not an isolated stem.
    relative = []
    for name, stereo in [("recording", source), ("synthesis", synth)]:
        friction = band(side(stereo), 900, 1300)
        start, end = CORNER_WINDOWS[0]
        straight = level(friction[round(start * RATE):round(end * RATE)])
        for lo, hi in CORNER_WINDOWS:
            rms = level(friction[round(lo * RATE):round(hi * RATE)])
            print(f"Autumn {name} {lo}-{hi}s side 900-1300 Hz  {rms:.1f} dBFS  {rms-straight:+.1f} dB")
        env = envelope(friction, 180)
        relative.append(env - straight)
        active = np.flatnonzero(env > -40)
        if len(active):
            print(f"Autumn {name} above -40 dBFS  {active[0]/RATE:.3f} to {active[-1]/RATE:.3f}s  "
                  f"peak at {env.argmax()/RATE:.3f}s")

    if figures:
        from plot_sound import tire_comparison
        tire_comparison(traces()[0], relative)

    source, synth = block("monza").mean(1), render("dial").mean(1)
    for frame in [39, 264, 608]:
        t = frame * 1001 / 60000
        a, b = shift_pitch(source, 1 + t)
        c, d = shift_pitch(synth, t)
        print(f"Monza F{frame}  {a:.1f} -> {b:.1f} | {c:.1f} -> {d:.1f} Hz")

    recorded = high_band(excerpt("pedals", 77.8, 85.8).mean(1))
    rendered = high_band(render("tsukuba").mean(1))
    for frame in [59, 68, 85]:
        a, b = burst(*recorded, frame)
        c, d = burst(*rendered, frame)
        print(f"Tsukuba F{frame}  {(a-frame/30)*1000:.1f} ms {b:+.1f} dB | "
              f"{(c-frame/30)*1000:.1f} ms {d:+.1f} dB")


def engine(rpm):
    monza = block("monza").mean(axis=1)  # source begins at 59 s
    frames = np.arange(len(rpm))
    times = frames * 1001 / 60000 + 1
    dial = np.asarray(rpm, float)
    spans = [(80, 175), (360, 538)]
    for begin, end in spans:
        sl = slice(begin, end)
        f = peak_hz(monza, times[sl], 294, 385, .140, 16384)
        smooth = ndimage.median_filter(f, 9)
        print(f"Monza F{begin}-{end-1}  n={len(f)}  r(raw)={np.corrcoef(dial[sl], f)[0, 1]:.3f}"
              f"  r(median)={np.corrcoef(dial[sl], smooth)[0, 1]:.3f}")
        for y in (dial[sl], smooth):
            print(f"  first/last 10 medians {np.median(y[:10]):.1f} -> {np.median(y[-10:]):.1f}")
    # First frame showing each new gear, distinct from the end of cyan blinking.
    changes = [39, 264, 608]
    for frame in changes:
        pre, post = shift_pitch(monza, times[frame])
        print(f"Monza F{frame}  t={59 + times[frame]:.3f}  {pre:.1f} -> {post:.1f} Hz")
    return times + 59, monza, changes


CORNER_WINDOWS = [(2.7, 4.9), (5.5, 6.3), (7.25, 7.8), (8, 8.75),
                  (8.8, 9.65), (9.7, 10.25), (10.75, 11.35)]


def driving(clip, pedals):
    stereo = side(clip)
    for lo, hi, hz in autumn_pitch(clip):
        print(f"Autumn {lo}-{hi}  median peak {hz:.1f} Hz")
    friction = band(stereo, 900, 1300)
    for a, b in CORNER_WINDOWS:
        print(f"Autumn {a}-{b}  side 900-1300 Hz  {level(friction[round(a*RATE):round(b*RATE)]):.1f} dBFS")
    # The same band is also present in a solo, cockpit-view run. A large
    # steering indication is insufficient to identify tire slip by itself.
    cockpit = excerpt("pedals", 77.8, 85.8)
    control = band(side(cockpit), 900, 1300)
    for start, stop in [(27, 46), (102, 149), (156, 189)]:
        samples = control[start * RATE // 30:stop * RATE // 30]
        print(f"Tsukuba F{start}-{stop - 1}  side 900-1300 Hz  {level(samples):.1f} dBFS")
    # Short high-frequency events in the pedal-camera video. The video may
    # include hardware, so we do not label the bursts as pure gearbox audio.
    t, levels = high_band(cockpit.mean(1))
    for frame, gear in pedals["gear"][2:]:
        peak, rise = burst(t, levels, frame)
        print(f"Tsukuba ->{gear}  t={77.8 + frame/30:.3f}  burst {peak+77.8:.3f}  {rise:+.1f} dB")
    return envelope(friction, 100), t + 77.8, levels


def tone_curves(stereo):
    f, t, spec = signal.stft(side(stereo), RATE, nperseg=1080, noverlap=960, nfft=2048)
    def pair(lo, hi):
        return np.sqrt(np.sum(np.abs(spec[(f >= lo) & (f < hi)]) ** 2, axis=0))
    low = (pair(1390, 1450) + pair(1490, 1550)) / 2
    high = (pair(2790, 2860) + pair(3020, 3100)) / 2
    curves = [ndimage.uniform_filter1d(db(v), 5) for v in (low, high)]
    return t, curves


def tones(key, go):
    t, curves = tone_curves(block(key))
    t += WINDOWS[key][1]
    peaks = []
    for i in range(4):
        center = go - 3 + i
        value = curves[int(i == 3)]
        zone = (t >= center-.17) & (t < center+.82)
        top = value[(t >= center-.12) & (t < center+.5)].max()
        visible = t[zone & (value >= top-10)]
        peaks.append(t[zone][np.argmax(value[zone])])
        print(f"{key} {3-i}  strongest {peaks[-1]:.3f}s"
              f"  10 dB span {(visible[-1]-visible[0])*1000:.0f} ms")
    return t, curves, peaks


def consistency(extended=False):
    """Look for a common waveform, allowing timing jitter between recordings."""
    groups = {
        "countdown": [(name, go-i) for name, go in STARTS for i in [3, 2, 1]],
        "start": STARTS,
        "timing": [("lap", 241.97), ("best", 170.266), ("slower", 222.867),
                   ("final", 235.531), ("pit", 519.119), ("split", 290.333)],
        "position": [("autumn", 193.567), ("pass", 822.45), ("pass", 824.283),
                     ("grid", 71.02), ("grid", 71.75)],
        "ABS": [("autumn", 194.167), ("pedals", 79.367), ("pedals", 81.6), ("pad", 44.206)],
        "shift light": [("autumn", 190.25), ("autumn", 200.167), ("monza", 60.2),
                        ("monza", 63.32), ("monza", 69.04), ("pedals", 78)],
        "fuel": [("fuel", 82.467 + i*.5005) for i in range(8)],
    }
    if extended:
        groups["timing"].extend([("redlap", 81.5 + 62/60), ("kartlap", 166 + 386*1001/60000)])
        groups["best / split"] = [("best", 170.266), ("split", 290.333)]
        groups["ABS"].append(("sardegna", 41 + 9/30))
        groups["TCS"] = [("sardegna", 41 + f/30) for f in (5, 30)]
        # Use separated flashes rather than comparing overlapping audio.
        groups["ASM"] = [("sardegna", 41 + 26/30)] + [
            ("damage", 441.033 + f*1001/60000) for f in (1, 62, 144)]
        groups["fuel"].extend(("sardegna", 41.2 + i*.5) for i in range(6))
    for group, events in groups.items():
        signals = []
        for key, at in events:
            # Keep the fuel windows disjoint despite the short pulse period.
            before, after = {"fuel": (.18, .28), "TCS": (.28, .55)}.get(group, (.28, .58))
            x = excerpt(key, at - before, at + after)
            channels = [band(y, 1350, 6800) for y in (x.mean(axis=1), side(x))]
            signals.append([y / max(np.linalg.norm(y), 1e-12) for y in channels])
        scores = []
        margin = int(RATE * (.09 if group == "fuel" else .25))
        for a, b in combinations(signals, 2):
            mid = len(a[0]) - 1
            scores.append(max(np.abs(signal.correlate(u, v, method="fft")
                                     [mid-margin:mid+margin+1]).max() for u, v in zip(a, b)))
        print(f"{group}  {len(events)} events  median={np.median(scores):.3f}  max={max(scores):.3f}")


def integrated_loudness(stereo):
    cmd = ["ffmpeg", "-nostdin", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "pipe:0",
           "-af", "ebur128=peak=true", "-f", "null", "-"]
    out = subprocess.run(cmd, input=stereo.astype("<f4").tobytes(), stderr=subprocess.PIPE, check=True)
    summary = out.stderr.decode(errors="replace").split("Summary:")[-1]
    return float(re.search(r"I:\s+([-\d.]+) LUFS", summary)[1])


def cue_peaks(stereo, start, high):
    """Dominant frequencies in the two marker bands during the tone body."""
    samples = side(stereo)[round((start+.19)*RATE):round((start+(.75 if high else .51))*RATE)]
    spectrum = np.abs(np.fft.rfft(samples * np.hanning(len(samples)), n=RATE))
    bands = [(2790, 2860), (3020, 3100)] if high else [(1390, 1450), (1490, 1550)]
    return [lo + int(spectrum[lo:hi].argmax()) for lo, hi in bands]


def hud_comparison(figures):
    """Use one frame origin for the recording and the actual browser renderer."""
    source, synth = excerpt("autumn", 182, 188.5), render("launch")
    assert len(source) == len(synth)
    metadata = json.loads((ROOT / "references" / "validation.json").read_text(encoding="utf8"))
    launch = next(c for c in metadata["clips"] if c.get("preview") == "launch")
    display = launch["cueFrames"]
    runs = []
    for name, stereo in [("reference", source), ("synth", synth)]:
        print(f"{name} {integrated_loudness(stereo):.1f} LUFS")
        t, curves = tone_curves(stereo)
        runs.append((t, curves))
        for frame in display:
            high = frame == display[-1]
            dt, y = t - frame/60, curves[int(high)]
            window = (dt >= 0) & (dt < (1.42 if high else .9))
            top = np.flatnonzero(window)[y[window].argmax()]
            strong = dt[window & (y >= y[top]-10)]
            tail = [.80, .95, 1.10] if high else [.55, .65, .75]
            decay = np.interp(tail, dt, y) - y[top]
            print(f"{name} F{frame} {cue_peaks(stereo, frame/60, high)}Hz  peak {dt[top]*1000:.0f}ms {y[top]:.1f}dB"
                  f"  -10dB from {strong[0]*1000:.0f}ms for {np.ptp(strong)*1000:.0f}ms"
                  f"  decay dB {decay.round(1)}")
    if figures:
        from plot_sound import hud_comparison_plot
        hud_comparison_plot(runs, display)
    for key, at in [("fuel-onset", 17.1378), ("damage", 441.033 + 10*1001/60000)]:
        x = excerpt(key, at-.5, at+.5)
        for label, channel in [("mid", x.mean(axis=1)), ("side", side(x))]:
            mid = RATE // 2
            y = band(channel, 1350, 6800)
            print(f"{key} {at:.3f}s {label} 250ms before {level(y[mid//2:mid]):.1f}"
                  f" after {level(y[mid:mid+mid//2]):.1f} dBFS")
    consistency(extended=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--launch", action="store_true", help="Compare the engine band with speed in first gear")
    parser.add_argument("--compare", action="store_true", help="Compare the local recordings with synthesized audio")
    parser.add_argument("--hud", action="store_true", help="Compare start tones and check other HUD events")
    parser.add_argument("--figures", action="store_true", help="Regenerate the report figures")
    args = parser.parse_args()
    if args.launch:
        return launch_pitch(args.figures)
    if args.hud:
        return hud_comparison(args.figures)
    if args.compare:
        return compare(args.figures)
    inputs, pedals, rpm = traces()
    clip = decode(VIDEO / "gt7-1.73-autumn-ring-hud.mp4", 0, 13)
    matched = excerpt("autumn", 188.5, 201.5)
    similarity = np.corrcoef(clip.mean(1), matched.mean(1))[0, 1]
    print(f"Original vs 188.5-201.5 s  r={similarity:.5f}")
    if similarity < .98:
        raise ValueError("Check the source, language track and audio alignment")
    mot = engine(rpm)
    friction, times, levels = driving(clip, pedals)
    countdowns = [tones(*start) for start in STARTS]
    consistency()
    if args.figures:
        from plot_sound import figures
        figures(clip, inputs, pedals, mot, friction, times, levels, countdowns[0])


if __name__ == "__main__":
    main()
