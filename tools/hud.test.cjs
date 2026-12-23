const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const vm = require("node:vm");

const read = file => readFileSync(join(__dirname, "..", file), "utf8");
class Attributes extends Map {
  style = new Map();
  constructor() {
    super();
    this.style.setProperty = this.style.set.bind(this.style);
  }
  hasAttribute(name) { return this.has(name); }
  removeAttribute(name) { this.delete(name); }
  getAttribute(name) { return this.get(name) ?? null; }
  setAttribute(name, value) { this.set(name, String(value)); }
  toggleAttribute(name, enabled) { if (enabled) this.set(name, ""); else this.delete(name); }
}
const context = vm.createContext({HTMLElement: Attributes, customElements: {define() {}}});
for (const file of ["components/rev-bar.js", "components/pedals.js", "components/lap-timing.js",
                    "components/gear-indicator.js", "components/fuel.js", "components/standings.js", "components/race-summary.js",
                    "preview-traces.js", "preview-map.js", "components/track-map.js", "preview-race.js",
                    "components/round-instruments.js", "preview-inputs.js", "preview-dial.js", "preview-bumper.js", "preview-sessions.js",
                    "preview-lap-traces.js", "preview-lap2-traces.js", "preview-lap.js"]) {
  vm.runInContext(read(file), context, {filename: file});
}
const {HudRevBar, HudPedals, HudLapRecord, reviewClips: clips, reviewRace, reviewTiming, timingSample,
  heldReading, lapTimeText, absIntervals, inputTraces, sampleAtFrame} = vm.runInContext(
  "({HudRevBar, HudPedals, HudLapRecord, reviewClips, reviewRace, reviewTiming, timingSample, " +
  "heldReading, lapTimeText, absIntervals, inputTraces, sampleAtFrame})", context);
const {HudFuel, HudStandings, HudGearIndicator, HudLapCounter, vehicleSample, isFrameIn, autumnAdvice} = vm.runInContext(
  "({HudFuel, HudStandings, HudGearIndicator, HudLapCounter, vehicleSample, isFrameIn, autumnAdvice})", context);

const {bumperReading, RoundInstrument} = vm.runInContext("({bumperReading, RoundInstrument})", context);
test("round instruments share speed units and keep turning when the shift strip disappears", () => {
  for(const [name,bias,limit] of [["laguna",3,280],["gardens",0,280],["dial",undefined,200]]) {
    const clip=clips[name];
    assert.equal(clip.balance,bias);
    let flashes=0;
    for(let f=0; f<clip.count; f++){
      const a=bumperReading(clip,f);
      const face=RoundInstrument.speed(a.kmh,clip.unit);
      assert.equal(Math.round(face.value),a.speed);
      assert.equal(face.limit,limit);
      assert.equal(a.kpa==null,name==="gardens");
      assert.ok(a.cut<=a.gas && a.release<=a.brake);
      assert.ok(a.rpm>0 && a.rpm<=8000);
      if(a.off){
        flashes++;
        assert.equal(a.revs,100);
        assert.ok(RoundInstrument.sweep(a.rpm,8000)>210);
      }
    }
    assert.ok(flashes>0);
  }
  assert.equal(RoundInstrument.sweep(-100,8000),0);
  assert.equal(RoundInstrument.sweep(8900,8000),270);
  assert.equal(RoundInstrument.sweep(4000,8000),135);
  assert.equal(RoundInstrument.tach(5100,7210).hot,0);
  assert.equal(RoundInstrument.tach(6250,7770).hot,1);
  assert.equal(heldReading(clips.laguna.odo,209),2.9);
  assert.equal(heldReading(clips.laguna.odo,210),3);
  assert.equal(heldReading(clips.gardens.odo,576),1.5);
  assert.equal(heldReading(clips.gardens.odo,577),1.6);
  const coast=bumperReading(clips.laguna,366);
  assert.equal(coast.gear,3);
  assert.equal(coast.revs,0);
  assert.equal(coast.rpm,5340);
  assert.ok(bumperReading(clips.laguna,210).advice<0);
});

test("lap two separates recorded purple deltas from cumulative personal improvements", () => {
  const {timing, splits} = vm.runInContext("firstLap", context);
  const totals = [[4623, 4802, 17073, -5731, -6130], [5888, 6068, 38170, -4686, -5851],
    [6591, 6771, 49863, -5907, -5907]];
  for (const [start, end, ms, gap, personal] of totals) {
    assert.equal(timing(start - 1).delta, undefined);
    assert.equal(ms - splits.find(s => s.start === start).prior, personal);
    for (let f = start; f < end; f++) {
      const t = timing(f);
      assert.equal(t.milliseconds, ms);
      assert.equal(t.delta, gap);
      assert.equal(t.best, start === 6591 ? "personal" : "session");
    }
    assert.equal(timing(start).blank, true);
    assert.equal(timing(start + 7).blank, false);
    if (end < clips.lap2.count) assert.equal(timing(end).best, undefined);
  }
  for (const [f, ms] of [[3779, 3030], [4622, 17080], [4803, 20096], [5887, 38180],
                         [6068, 41196], [6495, 48296]]) assert.equal(timing(f).milliseconds, ms);
  assert.equal(timing(4802).blank, true);
  assert.equal(timing(6589).lap, 2);
  const finish = timing(6590);
  assert.equal(finish.lap, 3);
  assert.equal(finish.history[0].tone, "personal");
  assert.equal(finish.history[0].ms, 49863);
  assert.equal(finish.history[1].tone, undefined);
  assert.equal(finish.history[1].ms, 55770);
});

test("the full second lap keeps a continuous map, sorted leaderboard and valid controls", () => {
  const {firstLap, lapScene} = vm.runInContext("({firstLap, lapScene})", context);
  let previous = lapScene(clips.lap1.count - 1).camera;
  for (let f = clips.lap1.count; f < clips.lap2.count; f++) {
    const {position, total, entries} = firstLap.race(f);
    assert.equal(total, f < 4986 ? 12 : 11);
    assert.equal(position, f >= 4405 && f < 5244 ? 1 : 2);
    assert.equal(entries[position - 1].name, "F4H_Super_GT");
    assert.equal(new Set(entries.map(d => d.name)).size, 8);
    const {camera, rivals, overhead, radar} = lapScene(f);
    assert.ok(radar && [...camera, ...rivals, ...overhead].every(Number.isFinite));
    assert.ok(Math.hypot(camera[0] - previous[0], camera[1] - previous[1]) < 1, "map F" + f);
    previous = camera;
    const v = firstLap.read(f);
    assert.ok(Math.abs(v.steer) <= 100 && v.brakeRed <= v.brake && v.throttleRed <= v.throttle);
    assert.ok(v.revs >= 0 && v.revs <= 100);
    assert.ok(Math.abs(v.mph - firstLap.read(f - 1).mph) <= 1);
  }
});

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
  const grid = sources.find(item => item.preview === "launch");
  const turn = JSON.parse(read("references/source.json"));
  assert.equal(grid.approxStartSeconds + grid.frameCount / 60, turn.original_excerpt_seconds_approx[0]);
  assert.equal(clips.opening.cornerAt, grid.frameCount);
  sources.push({preview: "opening", fps: grid.fps,
    frameCount: grid.frameCount + turn.frames_per_second * turn.duration_seconds});
  assert.equal(sources.filter(item => item.preview).length, Object.keys(clips).length);
  for (const [key, clip] of Object.entries(clips)) {
    const src = sources.find(item => item.preview === key);
    const [n, d] = src.fps.split("/").map(Number);
    assert.equal(clip.fps, n / d);
    assert.equal(clip.count, src.frameCount);
    for (const [f] of [...clip.samples, ...clip.lightSamples ?? [], ...clip.raceSamples ?? []]) {
      assert.ok(f >= 0 && f < clip.count);
    }
    for (let f = 0; f < clip.count; f++) {
      if (clip.vehicle) {
        const v = vehicleSample(clip, f);
        assert.ok(v.tires.length === 4 && v.tires.every(x => 0 <= x && x <= 100));
        assert.ok(0 <= v.fuel && v.fuel <= 100 && 0 <= v.strength && v.strength <= 1);
        assert.ok(Object.values(v.heat).every(x => 0 <= x && x <= 1));
      }
      if (clip.race) {
        const {entries, position, total} = reviewRace(clip, f);
        const rows = HudStandings.visibleRows(entries, position, total);
        assert.equal(rows.length, Math.min(total, 8));
        assert.ok(rows.some(row => row.rank === position));
      }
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
      } else if (clip.before) {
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

test("the first lap follows the speed, input and two map pages through the finish", () => {
  const {firstLap, lapScene, firstLapTrace, mapCamera, mapTraffic, HudTrackRoute} = vm.runInContext(
    "({firstLap, lapScene, firstLapTrace, mapCamera, mapTraffic, HudTrackRoute})", context);
  assert.equal(firstLap.start, clips.opening.count);
  assert.equal(clips.lap1.count, 3624);
  const initial = firstLap.read(1170);
  assert.deepEqual([initial.mph, initial.gear, initial.throttle, initial.brake], [50, 2, 100, 0]);
  assert.ok(Math.abs(initial.steer - inputTraces.steer.at(-1)[1]) < 1);
  let camera = sampleAtFrame(mapCamera, 779);
  assert.deepEqual(lapScene(1170).rivals, sampleAtFrame(mapTraffic, 779));
  for (let f = firstLap.start; f < clips.lap1.count; f++) {
    const scene = lapScene(f);
    const reading = firstLap.read(f);
    assert.equal(reading.gear, f < 3383 ? 2 : 3);
    assert.ok(reading.mph >= 30 && reading.mph <= 76);
    assert.ok(Math.abs(reading.steer) <= 100 && reading.revs >= 0 && reading.revs <= 100);
    if (reading.off) assert.equal(reading.revs, 100);
    for (const pedal of ["brake", "throttle"]) {
      const tip = reading[pedal + "Red"];
      assert.ok(tip >= 0 && tip <= reading[pedal] && reading[pedal] <= 100);
    }
    assert.equal(Boolean(scene.radar), f >= 2476);
    assert.equal(Boolean(scene.switching), f === 2476);
    assert.ok(scene.rivals.length % 3 === 0 && scene.rivals.every(Number.isFinite));
    assert.equal((scene.overhead ?? scene.rivals).length, 15);
    assert.ok(Math.hypot(scene.camera[0] - camera[0], scene.camera[1] - camera[1]) < .5, "F" + f);
    assert.ok(Math.abs(scene.camera[2] - camera[2]) < 2, "heading F" + f);
    camera = scene.camera;
  }
  assert.equal(firstLap.read(2483).strength, 1);
  assert.equal(firstLap.read(2484).strength, 2);
  assert.equal(firstLap.read(2507).strength, 3);
  assert.equal(firstLap.read(3500).side, "left");
  assert.equal(heldReading(firstLapTrace.suggested, 2510), 2);
  assert.equal(isFrameIn(firstLapTrace.blinkOff, 2510), true);
  assert.equal(firstLap.read(3623).distance, 1.5);
  // Changing the lower page must not remove the distant upper marker.
  const before = lapScene(2475);
  const pack = HudTrackRoute.toCourse(before.camera, before.rivals);
  const next = lapScene(2476).overhead;
  for (let i = 0; i < pack.length; i += 3) {
    const matches = next.some((x, j) => j % 3 === 0 && Math.hypot(x - pack[i], next[j+1] - pack[i+1]) < 1.5);
    assert.ok(matches, "missing marker at radar switch");
  }
});

test("lap splits, swaps, fastest lap and finish can be revisited in any order", () => {
  const {firstLap} = vm.runInContext("({firstLap})", context);
  const events = [];
  let previous = 3;
  for (let f = firstLap.start; f < clips.lap1.count; f++) {
    const race = firstLap.race(f);
    assert.equal(new Set(race.entries).size, 8);
    assert.equal(race.entries[race.position - 1].name, "F4H_Super_GT");
    if (race.position !== previous) events.push([f, race.position]);
    previous = race.position;
    assert.equal(Boolean(race.fastest), f >= 3569);
    const clock = firstLap.timing(f);
    assert.equal(clock.lap, f >= 3598 ? 2 : 1);
    if (f >= 3540) assert.deepEqual(clock, reviewTiming(clips.race, f - 3540));
  }
  assert.deepEqual(events, [[1548, 4], [2011, 3], [2141, 2], [2481, 3], [3538, 2]]);
  for (const [f, ms, blank] of [[3605, 55770, false], [1170, 15316, false], [3599, 55770, true],
    [1651, 23203, false], [1824, 23203, true], [1825, 26233, false], [2899, 44021, false],
    [3073, 44021, true], [3074, 47050, false], [1645, 23203, true]]) {
    const timer = firstLap.timing(f);
    assert.equal(timer.milliseconds, ms);
    assert.equal(timer.blank, blank);
  }
  assert.equal(firstLap.race(2481).ahead, null);
  assert.equal(firstLap.race(2482).ahead, 1);
  assert.equal(firstLap.race(3598).leader, 557);
  assert.equal(firstLap.race(3598).ahead, 715);
  assert.equal(firstLap.race(3599).ahead, 557);
  assert.equal(firstLap.race(3605).behind, -112);
});

test("both maps, grid and clock follow one continuous source timeline, including reverse seeks", () => {
  const {autumnFrame, raceSample, mapCamera, mapTraffic, HudTrackRoute} = vm.runInContext(
    "({autumnFrame, raceSample, mapCamera, mapTraffic, HudTrackRoute})", context);
  const f = frame => autumnFrame(clips.opening, frame);
  const camera = frame => sampleAtFrame(mapCamera, f(frame));
  const traffic = frame => sampleAtFrame(mapTraffic, f(frame));
  const race = frame => raceSample(f(frame));
  assert.equal(f(390), 0);
  assert.equal(f(1169), 779);
  assert.deepEqual(camera(0), camera(252));
  assert.deepEqual(traffic(0), traffic(252));
  assert.notDeepEqual(traffic(252), traffic(389));
  assert.equal(camera(390)[0], 131.6);
  for (let frame = 253; frame <= 391; frame++) {
    const step = camera(frame - 1)[0] - camera(frame)[0];
    assert.ok(step > 0 && step < .15);
    const cars = HudTrackRoute.toCourse(camera(frame), traffic(frame));
    assert.ok(cars.length === 15 && cars.every(Number.isFinite));
  }
  for (const [frame, rank, leader] of [[0, 4, "MeX0235"], [392, 4, "MeX0235"], [393, 4, "brentnall75"],
    [693, 4, "brentnall75"], [694, 3, "brentnall75"], [251, 4, "MeX0235"]]) {
    assert.equal(race(frame).position, rank);
    assert.equal(race(frame).entries[0].name, leader);
    assert.equal(race(frame).total, 12);
  }
  assert.equal(race(626).leader, null);
  assert.equal(race(627).leader, 951);
  assert.deepEqual([251, 252, 389, 390, 391, 1169].map(n => timingSample(f(n)).milliseconds),
    [0, 16, 2300, 2316, 2333, 15300]);
  assert.deepEqual([11, 12, 371, 372, 389, 390, 401, 402].map(n => timingSample(f(n)).visible),
    [true, false, true, false, false, false, false, true]);
});

test("the final notice outlives the result and fades independently of the lap label", () => {
  const at = f => reviewTiming(clips.kart, f);
  assert.equal(at(30).lap, 9);
  assert.equal(at(31).lap, 10);
  assert.ok(at(31).entering && !at(32).entering);
  assert.equal(at(31).history.at(-1).ms, null);
  assert.equal(at(32).history.at(-1).ms, 20899);
  assert.equal(at(32).delta, 1571);
  assert.ok(at(32).blank && !at(38).blank);
  assert.equal(at(90).notice, 1);
  assert.equal(at(211).delta, 1571);
  assert.equal(at(212).delta, undefined);
  assert.ok(at(212).blank);
  assert.equal(reviewTiming(clips.pit, 247).delta, 2577);
  assert.equal(reviewTiming(clips.pit, 248).delta, undefined);
  assert.equal(at(213).milliseconds, 3047);
  assert.equal(at(213).delta, undefined);
  assert.equal(at(213).notice, 1);
  assert.ok(at(309).notice < 1 && at(309).notice > 0);
  assert.equal(at(335).notice, 0);
  assert.equal(at(335).lap, 10);
  assert.equal(at(0).history.length, 8);
});

test("gear byte, dark flash phase, manual neutral and no advice are distinct", () => {
  const gear = new HudGearIndicator();
  gear.setGearByte(0x24, true);
  assert.deepEqual([gear.gear, gear.suggested, gear.has("blink-off")], ["4", 2, true]);
  gear.setGearByte(0xf0);
  assert.deepEqual([gear.gear, gear.suggested, gear.has("blink-off")], ["R", null, false]);
  gear.gear = "N";
  assert.equal(gear.gear, "N");
  assert.throws(() => gear.setGearByte(256), /gear byte/);
  const advice = (trace, frame) => [heldReading(trace.suggested, frame), isFrameIn(trace.blinkOff, frame)];
  assert.deepEqual(advice(autumnAdvice, 311), [1, true]);
  assert.deepEqual(advice(autumnAdvice, 313), [1, false]);
  assert.deepEqual(advice(autumnAdvice, 507), [0, false]);
  assert.deepEqual(advice(clips.pad.inputs, 81), [3, true]);
  assert.deepEqual(advice(clips.pad.inputs, 96), [2, false]);
});

test("fuel capacity, remaining arc and independent 500 ms warning pulse", () => {
  const fuel = new HudFuel();
  fuel.arc = new Attributes();
  assert.equal(fuel.setTank(2.5, 50, true, 250), true);
  assert.equal(fuel.level, 5);
  assert.equal(fuel.style.get("--pump-strength"), 0);
  fuel.render();
  assert.equal(fuel.arc.get("stroke-dasharray"), "5 100");
  assert.equal(fuel.has("warning"), true);
  assert.equal(fuel.setTank(0, 0), false);
  assert.equal(fuel.level, 5);
  fuel.setTank(0, 50);
  fuel.render();
  assert.ok(fuel.has("warning"));
  fuel.setTank(50, 50);
  fuel.render();
  assert.ok(!fuel.has("warning"));
  for (const frame of [6, 21, 36, 51, 66, 81]) {
    assert.equal(HudFuel.pulse(vehicleSample(clips.fuel, frame).phaseMs), 0);
    assert.equal(HudFuel.pulse(vehicleSample(clips.fuel, frame + 6).phaseMs), 1);
  }
});

test("wheel wear, temperature, damage and odometer use independent channels", () => {
  const sample = f => vehicleSample(clips.contact, f);
  assert.equal(sample(9).damage.length, 0);
  assert.equal(sample(10).damage.length, 3);
  assert.ok(sample(18).strength > sample(30).strength);
  assert.equal(sample(56).heat["rear-left"], 1);
  assert.equal(sample(112).heat["rear-left"], 0);
  assert.equal(sample(112).damage.length, 3);
  assert.deepEqual(Array.from(sample(112).tires), [89, 81, 92, 81]);
  assert.deepEqual([94, 95, 9].map(f => sample(f).distance), [84.9, 85, 84.9]);
});

test("driver aids can intervene together and return to standby separately", () => {
  const at = f => vehicleSample(clips.fuel, f);
  assert.ok(Object.values(at(3).assists).every(state => state === "active"));
  assert.equal(at(4).assists.slip, "ready");
  assert.equal(at(4).assists.warning, "active");
  assert.equal(at(8).abs, false);
  assert.equal(at(9).abs, true);
  assert.equal(at(26).abs, false);
  assert.equal(isFrameIn(clips.tsukuba.inputs.abs, 52), true);
  assert.equal(isFrameIn(clips.tsukuba.inputs.abs, 53), false);
  assert.equal(isFrameIn(clips.pad.inputs.abs, 155), true);
  assert.equal(isFrameIn(clips.pad.inputs.abs, 156), false);
});

test("the podium stays pinned while the surrounding five rows follow the player", () => {
  const grid = Array.from({length: 20}, (_, i) => ({name: String(i + 1)}));
  const ranks = (position, size = 20) => Array.from(HudStandings.visibleRows(grid, position, size), r => r.rank);
  assert.deepEqual(ranks(1, 2), [1, 2]);
  assert.deepEqual(ranks(6), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(ranks(7), [1, 2, 3, 5, 6, 7, 8, 9]);
  assert.deepEqual(ranks(10, 12), [1, 2, 3, 8, 9, 10, 11, 12]);
  assert.deepEqual(ranks(20), [1, 2, 3, 16, 17, 18, 19, 20]);
  const at = f => reviewRace(clips.grid, f);
  assert.deepEqual([30, 31, 74, 75, 0].map(f => at(f).position), [18, 19, 19, 20, 18]);
  assert.deepEqual([58, 59].map(f => at(f).entries[1].country), ["DK", "US"]);
  assert.equal(at(76).changeAge, -1);
  assert.equal(at(76).fastest, null);
});

test("final-lap badge and independent gaps survive a pass, repass and reverse seek", () => {
  const at = f => reviewRace(clips.final, f);
  const lap = new HudLapCounter();
  lap.caption = {}; lap.current = {}; lap.total = {};
  lap.setAttribute("total", 5);
  for (const number of [4, 5, 4]) {
    lap.setAttribute("lap", number);
    lap.render();
    assert.equal(lap.caption.textContent, number === 5 ? "FINAL LAP" : "LAP");
  }
  assert.equal(lapTimeText(reviewTiming(clips.final, 0).milliseconds), "1:37.008");
  assert.equal(at(26).position, 6);
  assert.equal(at(33).changeAge, 6);
  assert.equal(at(43).behind, null);
  assert.equal(at(44).behind, -36);
  assert.equal(at(129).behind, -7);
  assert.equal(at(137).ahead, null);
  assert.equal(at(137).changeAge, -1);
  assert.equal(at(137).position, 6);
  assert.equal(at(27).position, 5);
  assert.equal(at(27).leader, 13702);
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
