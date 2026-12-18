const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const vm = require("node:vm");

const read = file => readFileSync(join(__dirname, "..", file), "utf8");
class Attributes extends Map {
  getAttribute(name) { return this.get(name) ?? null; }
  setAttribute(name, value) { this.set(name, String(value)); }
  toggleAttribute(name, enabled) { if (enabled) this.set(name, ""); else this.delete(name); }
}
const context = vm.createContext({HTMLElement: Attributes, customElements: {define() {}}});
for (const file of ["components/rev-bar.js", "components/pedals.js", "components/lap-timing.js",
                    "preview-traces.js", "preview-race.js", "preview-inputs.js", "preview-dial.js", "preview-sessions.js"]) {
  vm.runInContext(read(file), context, {filename: file});
}
const {HudRevBar, HudPedals, HudLapRecord, reviewClips: clips, reviewRace, reviewTiming, timingSample,
  heldReading, lapTimeText, absIntervals, inputTraces, sampleAtFrame} = vm.runInContext(
  "({HudRevBar, HudPedals, HudLapRecord, reviewClips, reviewRace, reviewTiming, timingSample, " +
  "heldReading, lapTimeText, absIntervals, inputTraces, sampleAtFrame})", context);

test("the rev strip has a car-specific range, a colour ramp and a separate flash phase", () => {
  const bar = new HudRevBar();
  for (const [rpm, level] of [[0, 0], [6375, 0], [6900, 50], [7425, 100], [7800, 100]]) {
    bar.setRPM(rpm, 7500);
    assert.equal(bar.level, level);
  }
  assert.equal(HudRevBar.colorBlend(50), 0);
  assert.equal(HudRevBar.colorBlend(75), 88);
  for (let i = 1; i <= 100; i++) assert.ok(HudRevBar.colorBlend(i) >= HudRevBar.colorBlend(i - 1));
  for (const t of [0, 49, 50, 99, 100, 150]) {
    bar.setRPM(7920, 8000, t);
    assert.equal(bar.level, 100);
    assert.equal(bar.has("shift-off"), t % 100 >= 50);
  }
  bar.setRPM(7900, 8000, 50);
  assert.ok(!bar.has("shift-off") && bar.level < 100);
  for (const [rpm, reference] of [[6500, 0], [7200, null], [NaN, 7500], [Infinity, 7500]]) {
    bar.setRPM(rpm, reference);
    assert.equal(bar.level, 0);
  }
});

test("pedal cut, release, missing signal and automatic blip", () => {
  const pedals = new HudPedals();
  const readPair = name => [Number(pedals.getAttribute(name)), Number(pedals.getAttribute(name + "-red"))];
  pedals.setLevels("throttle", 100, 33);
  pedals.setLevels("brake", 115, 83);
  assert.deepEqual(readPair("throttle"), [100, 67]);
  assert.deepEqual(readPair("brake"), [100, 17]);
  pedals.setLevels("throttle", 0, 32);
  pedals.setLevels("brake", 72, null);
  assert.deepEqual(readPair("throttle"), [32, 0]);
  assert.deepEqual(readPair("brake"), [72, 0]);
  pedals.setLevels("brake", -2, -10);
  assert.deepEqual(readPair("brake"), [0, 0]);
});

test("source index and replay ranges agree for every frame", () => {
  const sources = JSON.parse(read("references/validation.json")).clips;
  assert.equal(sources.filter(item => item.preview).length, Object.keys(clips).length);
  for (const [key, clip] of Object.entries(clips)) {
    const src = sources.find(item => item.preview === key);
    const [n, d] = src.fps.split("/").map(Number);
    assert.equal(clip.fps, n / d);
    assert.equal(clip.count, src.frameCount);
    for (const [f] of clip.samples) assert.ok(f >= 0 && f < clip.count);
    for (let f = 0; f < clip.count; f++) {
      if (clip.dial) {
        const {level, rpm, off} = clip.dial;
        assert.ok(level[f] >= 0 && level[f] <= 100);
        assert.ok(rpm[f] === null || Number.isInteger(rpm[f]));
        if (off.includes(f)) assert.equal(level[f], 100);
      } else if (clip.inputs) {
        const at = name => heldReading(clip.inputs[name], f);
        assert.ok(at("revs") >= 0 && at("revs") <= 100);
        if (clip.inputs.off.includes(f)) assert.equal(at("revs"), 100);
        for (const name of ["brake", "throttle"]) {
          const tip = at(name + "Red");
          assert.ok(0 <= tip && tip <= at(name) && at(name) <= 84, [key, name, f].join(" "));
        }
      } else {
        const result = reviewTiming(clip, f);
        assert.ok(Number.isInteger(result.milliseconds));
        assert.ok(result.history.every(row => row.lap < result.lap));
        const rows = HudLapRecord.visibleRows({lap: result.lap}, result.history);
        assert.equal(rows.length, Math.min(10, result.history.length + 1));
        if (clip.race) assert.ok(result.lap <= clip.total);
      }
    }
  }
});

test("upshift cut, overlapping pedals and braking warning are independent", () => {
  const at = (key, name, f) => heldReading(clips[key].inputs[name], f);
  assert.deepEqual([20, 21, 22, 23].map(f => at("tsukuba", "throttleRed", f)), [0, 56, 84, 0]);
  assert.deepEqual([20, 21].map(f => at("tsukuba", "gear", f)), [3, 4]);
  assert.equal(at("tsukuba", "brake", 47), 15);
  assert.equal(at("tsukuba", "throttle", 47), 71);
  assert.equal(at("tsukuba", "brakeRed", 60), 14);
  assert.equal(at("tsukuba", "throttle", 60), 27);
  assert.ok(at("pad", "warning", 79) > 0);
  assert.equal(at("pad", "brake", 79), 0);
  assert.equal(at("pad", "throttle", 79), 84);
  assert.ok(absIntervals.some(([a, b]) => a <= 340 && b > 340));
  assert.equal(sampleAtFrame(inputTraces.brakeRed, 340)[0], 0);
});

test("crossing updates lap history one frame before the timer, even when seeking back", () => {
  const at = f => reviewTiming(clips.slower, f);
  assert.equal(at(55).lap, 4);
  assert.equal(at(56).lap, 5);
  assert.equal(at(56).delta, undefined);
  assert.equal(at(57).blank, true);
  assert.equal(at(60).blank, false);
  assert.equal(at(60).visible, true);
  assert.equal(at(60).history.at(-1).tone, undefined);
  assert.equal(at(60).history.at(-2).tone, "session");
  assert.equal(at(146).delta, 904);
  assert.equal(lapTimeText(at(146).milliseconds), "0:52.548");
  assert.equal(at(147).milliseconds, 3038);
  assert.equal(at(147).delta, undefined);
  assert.equal(at(55).history.length, 3);
  assert.equal(reviewTiming(clips.best, 62).delta, -550);
  assert.equal(reviewTiming(clips.split, 7).best, "personal");
  assert.equal(timingSample(460).milliseconds, timingSample(461).milliseconds);
  assert.notEqual(timingSample(460).visible, timingSample(461).visible);
});

test("lap classification, pit marker, fastest lap row and gaps use separate events", () => {
  const [invalid, valid] = reviewTiming(clips.monza, 71).history;
  assert.ok(invalid.ms < valid.ms);
  assert.equal(invalid.tone, "invalid");
  assert.equal(valid.tone, "session");
  assert.equal(reviewTiming(clips.pit, 66).lap, 28);
  const {lap, history, delta} = reviewTiming(clips.pit, 75);
  assert.equal(lap, 29);
  const rows = HudLapRecord.visibleRows({lap}, history);
  assert.equal(rows.length, 10);
  assert.equal(rows.at(-1).lap, 20);
  assert.equal(history[0].lap, 19);
  assert.equal(history.filter(r => r.tone === "pit").length, 2);
  assert.deepEqual(Array.from(history.filter(r => r.pit), r => r.lap), [27]);
  assert.equal(delta, 2577);
  assert.equal(reviewRace(clips.pit, 67).leader, 11565);
  assert.equal(reviewRace(clips.pit, 67).ahead, 11691);
  assert.equal(reviewRace(clips.race, 29).fastest.ms, 55209);
  assert.equal(reviewRace(clips.race, 28).fastest, null);
});
