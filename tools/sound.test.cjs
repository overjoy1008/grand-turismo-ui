const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {compileFunction} = require("node:vm");
const {drivingSound, Powertrain, reviewClips, render, wav} = require("./render-sound.cjs");

const reference = {
  autumn: [13, [114, 455, 723]],
  tsukuba: [8, [21, 59, 68, 85]],
  pad: [160 * 1001 / 30000, []],
  dial: [720 * 1001 / 60000, [39, 264, 608]]
};

for (const [key, [length, changes]] of Object.entries(reference)) {
  test(key + " follows the HUD sample clock and actual gear, including silent shifts track in fixed gear", () => {
    const trace = drivingSound.trace(reviewClips[key] ?? null);
    assert.deepEqual(trace.frames.flatMap(({gear}, i, all) => i && gear !== all[i-1].gear ? [i] : []), changes);
    assert.ok(trace.frames.every(f => f.hz > 0 && f.load >= 0 && f.load <= 1));
    const data = render(key);
    const {engine, shifts, rate} = data;
    assert.equal(engine.length, Math.round(length * rate));
    assert.equal(shifts.length, engine.length);
    assert.ok(engine.some(v => Math.abs(v) > .1));
    assert.ok(engine.every((v, i) => Math.abs(v + shifts[i]) < 1));
    assert.equal(wav(data).length, engine.length * 2 + 44);
    const events = changes.map(frame => Math.round(frame * rate / trace.fps));
    assert.ok(shifts.every((value, i) => value === 0 ||
      events.some(start => i >= start && i < start + rate * .75)));
    for (const start of events) {
      assert.ok(shifts.subarray(start, start + rate * .12).some(v => Math.abs(v) > .05));
    }
  });
}

test("a dark shift light and a zero ribbon still have engine sound", () => {
  const {frames} = drivingSound.trace(null);
  assert.ok(frames[108].hz > 320);
  assert.equal(frames[120].load, 0);
  assert.ok(frames[150].hz < 240 && frames[150].hz > 220);
  assert.ok(frames[222].hz > frames[150].hz);
  assert.ok(frames[470].load > frames[455].load && frames[470].hz > frames[455].hz);
  assert.equal(drivingSound.trace(reviewClips.kart), null);
});

test("manual preview distinguishes continuous RPM changes from gear events", () => {
  const state = {speed: 40, throttle: 100, gear: 2, ribbon: 0};
  const low = drivingSound.audition("autumn", state);
  const high = drivingSound.audition("autumn", {...state, ribbon: 100}, low.frames[0]);
  assert.ok(high.frames[0].hz > low.frames[0].hz);
  assert.ok(Powertrain.render(high).shifts.every(v => !v));
  const gear = drivingSound.audition("autumn", {...state, gear: 1}, low.frames[0]);
  assert.ok(Powertrain.render(gear).shifts.some(v => v !== 0));
});

function audioHarness() {
  const starts = [], stops = [];
  const param = () => ({
    value: 0,
    setTargetAtTime(v) {this.value = v;},
    setValueAtTime(v) {this.value = v;},
    cancelScheduledValues() {}, linearRampToValueAtTime() {}
  });
  class Context {
    currentTime = 3;
    state = "running";
    createBuffer(n, length, rate) {
      return {duration: length / rate, getChannelData() {return new Float32Array(length);}};
    }
    createBufferSource() {
      return {connect: to => to, start: (...args) => starts.push(args), stop: at => stops.push(at)};
    }
    createGain() {return {connect: to => to, gain: param()};}
  }
  const Player = compileFunction(readFileSync(join(__dirname, "../preview-player.js"), "utf8") +
    "\nreturn HudSoundPlayer;", ["window", "drivingSound", "Powertrain"])({AudioContext: Context}, drivingSound, Powertrain);
  return {starts, stops, player: new Player(() => assert.fail("audio failed"))};
}

test("A/B uses one clock and equal windows, switching in place, stopping all layers on seek", () => {
  const {player, starts, stops} = audioHarness();
  player.references.set("autumn", {duration: 20});
  const elapsed = player.start(null, .75, null, 3);
  assert.deepEqual(starts.map(([when, at, span]) => [at, span]), [[.75, 3], [.75, 3], [7.25, 3]]);
  assert.ok(starts.every(([when]) => when === starts[0][0]));
  player.context.currentTime = starts[0][0] + 1;
  assert.ok(Math.abs(elapsed() - 1) < 1e-6);
  player.setMix({volume: .6, engine: true, shifts: true, recording: true});
  assert.equal(player.gains.engine.gain.value, 0);
  assert.equal(player.gains.shifts.gain.value, 0);
  assert.ok(player.gains.recording.gain.value > 0);
  player.setMix({volume: .6, engine: true, shifts: false, recording: false});
  assert.equal(player.gains.recording.gain.value, 0);
  assert.ok(player.gains.engine.gain.value > 0);
  assert.equal(player.gains.shifts.gain.value, 0);
  assert.equal(starts.length, 3);
  player.start(null, 7.5);
  assert.equal(stops.length, 3);
  assert.equal(starts.at(-1)[1], 14);
  player.stop();
  player.stop();
  assert.equal(stops.length, 6);
});

test("local reference offsets keep the same three seconds at the end of each sample", () => {
  const {player, starts} = audioHarness();
  for (const [id, lead, seconds] of [["autumn", 6.5, 20], ["tsukuba", .8, 9], ["dial", 1, 14], ["pad", .201, 6]]) {
    const clip = reviewClips[id] ?? null;
    const trace = drivingSound.trace(clip);
    const start = (trace.frames.length - Math.ceil(3 * trace.fps)) / trace.fps;
    player.references.set(id, {duration: seconds});
    player.start(clip, start, null, 3);
    const [motor, shifts, recording] = starts.slice(-3);
    assert.deepEqual(motor, shifts);
    assert.deepEqual(recording, [motor[0], start + lead, 3]);
    assert.ok(recording[1] + recording[2] <= seconds);
    assert.equal(motor[2], 3);
  }
  assert.equal(player.start(reviewClips.kart, 0), null);
  assert.equal(player.voices, null);
});
