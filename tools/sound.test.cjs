const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {compileFunction} = require("node:vm");
const {drivingSound, Powertrain, reviewClips, render, wav, StartSignal, launchReading} = require("./render-sound.cjs");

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
    assert.equal(data.hud, undefined);
    const {engine, shifts, tires, rate} = data;
    assert.equal(engine.length, Math.round(length * rate));
    assert.equal(shifts.length, engine.length);
    assert.ok(engine.some(v => Math.abs(v) > .1));
    for (const channel of tires) {
      assert.equal(channel.length, engine.length);
      assert.ok(channel.some(v => Math.abs(v) > .01));
      assert.ok(engine.every((v, i) => Math.abs(v + shifts[i] + channel[i]) < 1));
    }
    const bytes = wav(data);
    assert.equal(bytes.length, engine.length * 4 + 44);
    assert.equal(bytes.readUInt16LE(22), 2);
    assert.equal(bytes.readUInt32LE(28), rate * 4);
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

function rms(samples) {
  return Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
}

test("tire scrub swells after brake release, persists through countersteer, then recedes", () => {
  const {tires: [left, right], rate} = render("autumn");
  const side = left.map((v, i) => (v - right[i]) / 2);
  const level = (a, b) => rms(side.subarray(Math.round(a * rate), Math.round(b * rate)));
  const straight = level(2.7, 4.9);
  const braking = level(5.5, 6.3);
  const turning = level(7.25, 7.8);
  const driving = level(8.8, 9.65);
  const sliding = level(9.7, 10.25);
  assert.ok(straight > 0 && braking < 1.5 * straight);
  assert.ok(turning > braking && driving > turning && sliding > driving);
  assert.ok(level(10.05, 10.15) > 2 * straight);
  assert.ok(level(10.75, 11.35) < .5 * sliding);
});

test("audition respects speed and tire inputs without generating tire events from gear or RPM", () => {
  const audition = edits => drivingSound.render(drivingSound.audition("autumn",
    {speed: 38, throttle: 0, gear: 2, ribbon: 0, steer: 0, brake: 0, ...edits}));
  const straight = audition({});
  const stopped = audition({speed: 0, steer: 100, brake: 100, throttle: 100});
  assert.ok(stopped.tires.every(ch => ch.every(v => v === 0)));
  assert.deepEqual(audition({gear: 4, ribbon: 90}).tires, straight.tires);
  const braking = audition({brake: 100});
  const corner = audition({steer: 100, throttle: 65});
  assert.ok(rms(braking.tires[0]) > rms(straight.tires[0]));
  assert.ok(rms(corner.tires[0]) > 2 * rms(braking.tires[0]));
  assert.ok(corner.shifts.every(v => v === 0));
  const solo = wav(corner, "tires");
  for (let ch = 0; ch < 2; ch++) {
    assert.equal(solo.readInt16LE(44 + 4000 * 4 + 2 * ch), Math.round(32767 * corner.tires[ch][4000]));
  }
});

test("countdown gaps, timer and speed use the same 390 source frames", () => {
  const clip = reviewClips.launch;
  assert.equal(clip.count / clip.fps, 6.5);
  for (const [first, last, label] of [[73, 131, "3"], [133, 191, "2"], [193, 250, "1"], [252, 310, "START"]]) {
    assert.equal(StartSignal.state(clip, first - 1), null);
    assert.equal(StartSignal.state(clip, first).label, label);
    assert.equal(StartSignal.state(clip, last).label, label);
    assert.equal(StartSignal.state(clip, last + 1), null);
  }
  assert.deepEqual([251, 252, 259, 260, 389].map(frame => launchReading(frame).milliseconds),
    [0, 16, 133, 150, 2300]);
  assert.deepEqual([251, 259, 260, 389].map(frame => launchReading(frame).mph), [0, 0, 1, 24]);
});

test("only the four measured cues sound, with a delayed attack and longer START tail", () => {
  const data = render("launch");
  const {rate, engine, shifts, tires, hud} = data;
  assert.equal(engine.length, rate * 6.5);
  assert.ok(shifts.every(x => x === 0));
  assert.ok(hud[0].some((v, i) => v !== hud[1][i]));
  const bytes = wav(data, "hud");
  for (const [ch, samples] of hud.entries()) {
    assert.equal(samples.length, engine.length);
    assert.ok(tires[ch].subarray(0, rate * 4.2).every(x => x === 0));
    let end = 0;
    for (const [frame, , label] of reviewClips.launch.cues) {
      const high = label === "START";
      const at = seconds => Math.round(rate * (frame / 60 + seconds));
      assert.ok(samples.subarray(end, at(.085)).every(x => x === 0));
      assert.ok(samples.subarray(at(.09), at(.14)).some(x => Math.abs(x) > .001));
      assert.ok(samples.subarray(at(.22), at(.34)).some(x => Math.abs(x) > .045));
      assert.ok(samples.subarray(at(.68), at(.75)).some(x => Math.abs(x) > (high ? .035 : .002)));
      if (high) assert.ok(samples.subarray(at(1), at(1.1)).some(x => Math.abs(x) > .001));
      end = at(high ? 1.37 : .96);
    }
    assert.ok(samples.subarray(end).every(x => x === 0));
    assert.ok(samples.every((v, i) => Math.abs(v + engine[i] + tires[ch][i]) < 1));
    assert.ok(samples.every((v, i) => bytes.readInt16LE(44 + i * 4 + ch * 2) === Math.round(32767 * v)));
  }
  for (const key of ["best", "slower", "fuel", "contact", "grid"]) {
    assert.equal(drivingSound.trace(reviewClips[key]), null, key);
  }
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
      const channels = Array.from({length: n}, () => new Float32Array(length));
      return {duration: length / rate, getChannelData(i) {return channels[i];}};
    }
    createBufferSource() {
      return {connect: to => to, start: (...args) => starts.push(args), stop: at => stops.push(at)};
    }
    createGain() {return {connect: to => to, gain: param()};}
  }
  const Player = compileFunction(readFileSync(join(__dirname, "../preview-player.js"), "utf8") +
    "\nreturn HudSoundPlayer;", ["window", "drivingSound"])({AudioContext: Context}, drivingSound);
  return {starts, stops, player: new Player(() => assert.fail("audio failed"))};
}

test("launch keeps all four layers and the recording aligned through solo, mute and seek", () => {
  const {player, starts, stops} = audioHarness();
  const clip = reviewClips.launch;
  player.references.set("launch", {duration: 20});
  player.start(clip, 0);
  assert.equal(starts.length, 5);
  for (const args of starts) assert.deepEqual(args, [starts[0][0], 0, 6.5]);
  const mix = {volume: .6, engine: false, shifts: false, tires: false, hud: true};
  player.setMix(mix);
  const gain = name => player.gains[name].gain.value;
  assert.ok(gain("hud") > 0);
  for (const name of ["engine", "shifts", "tires", "recording"]) assert.equal(gain(name), 0);
  player.setMix({...mix, hud: false, engine: true});
  assert.ok(gain("engine") > 0);
  assert.equal(gain("hud"), 0);
  player.setMix({...mix, recording: true});
  assert.equal(gain("hud"), 0);
  assert.ok(gain("recording") > 0);
  player.setMix({...mix, volume: 0});
  assert.ok(Object.keys(player.gains).every(name => gain(name) === 0));
  player.start(clip, 252/60);
  assert.equal(stops.length, 5);
  assert.equal(starts.length, 10);
  for (const args of starts.slice(5)) assert.deepEqual(args, [starts[5][0], 4.2, 2.3]);
});

test("opening is synthesized in one pass, with no fade, restart or extra shift at 6.5 s", () => {
  const clip = reviewClips.opening;
  const {frames, fps} = drivingSound.trace(clip);
  assert.equal(frames.length, 1170);
  assert.deepEqual(frames[389], frames[390]);
  assert.deepEqual(frames.slice(390), drivingSound.trace(null).frames);
  assert.deepEqual(frames.flatMap((row, n) => n && row.gear !== frames[n - 1].gear ? [n] : []), [504, 845, 1113]);
  const audio = render("opening");
  const {engine, rate, tires, hud, shifts} = audio;
  const at = rate * clip.cornerAt / fps;
  const step = Math.round(rate / 100);
  assert.equal(engine.length, 19.5 * rate);
  for (const track of [engine, ...tires, ...hud, shifts]) assert.equal(track.length, engine.length);
  for (const track of [shifts, ...hud]) assert.ok(track.subarray(at - step, at + step).every(x => x === 0));
  for (const track of [engine, ...tires]) {
    const before = rms(track.subarray(at - 10 * step, at));
    const after = rms(track.subarray(at, at + 10 * step));
    assert.ok(before > .001 && after > .001);
    assert.ok(rms(track.subarray(at - step / 2, at + step / 2)) > .6 * Math.min(before, after));
  }
  for (const ch of [0, 1]) {
    assert.ok(hud[ch].subarray(at).every(x => x === 0));
    assert.ok(engine.every((v, i) => Math.abs(v + shifts[i] + tires[ch][i] + hud[ch][i]) < 1));
  }
});

test("the full recording and four generated layers start once and seek through the join together", () => {
  const {player, starts, stops} = audioHarness();
  player.references.set("opening", {duration: 20});
  const elapsed = player.start(reviewClips.opening, 0);
  assert.equal(starts.length, 5);
  for (const args of starts) assert.deepEqual(args, [starts[0][0], 0, 19.5]);
  for (const frame of [389, 390, 391, 694, 1169]) {
    player.context.currentTime = starts[0][0] + (frame + .25) / 60;
    assert.equal(Math.floor(elapsed() * 60), frame);
  }
  assert.equal(stops.length, 0);
  player.start(reviewClips.opening, 6.5);
  assert.equal(stops.length, 5);
  assert.equal(starts.length, 10);
  for (const args of starts.slice(-5)) assert.deepEqual(args, [starts[5][0], 6.5, 13]);
});

test("A/B uses one clock and equal windows, switching in place, stopping all layers on seek", () => {
  const {player, starts, stops} = audioHarness();
  player.references.set("autumn", {duration: 20});
  const elapsed = player.start(null, .75, null, 3);
  assert.deepEqual(starts.map(([when, at, span]) => [at, span]), [[.75, 3], [.75, 3], [.75, 3], [7.25, 3]]);
  assert.ok(starts.every(([when]) => when === starts[0][0]));
  player.context.currentTime = starts[0][0] + 1;
  assert.ok(Math.abs(elapsed() - 1) < 1e-6);
  player.setMix({volume: .6, engine: true, shifts: true, tires: true, recording: true});
  assert.equal(player.gains.tires.gain.value, 0);
  assert.equal(player.gains.engine.gain.value, 0);
  assert.equal(player.gains.shifts.gain.value, 0);
  assert.ok(player.gains.recording.gain.value > 0);
  player.setMix({volume: .6, engine: true, shifts: false, tires: false, recording: false});
  assert.equal(player.gains.tires.gain.value, 0);
  assert.equal(player.gains.recording.gain.value, 0);
  assert.ok(player.gains.engine.gain.value > 0);
  assert.equal(player.gains.shifts.gain.value, 0);
  player.setMix({volume: .6, engine: false, shifts: false, tires: true, recording: false});
  assert.ok(player.gains.tires.gain.value > 0);
  for (const name of ["engine", "shifts", "recording"]) assert.equal(player.gains[name].gain.value, 0);
  assert.equal(starts.length, 4);
  player.start(null, 7.5);
  assert.equal(stops.length, 4);
  assert.equal(starts.at(-1)[1], 14);
  player.stop();
  player.stop();
  assert.equal(stops.length, 8);
});

test("local reference offsets keep the same three seconds at the end of each sample", () => {
  const {player, starts} = audioHarness();
  for (const [id, lead, seconds] of [["autumn", 6.5, 20], ["tsukuba", .8, 9], ["dial", 1, 14], ["pad", .201, 6]]) {
    const clip = reviewClips[id] ?? null;
    const trace = drivingSound.trace(clip);
    const start = (trace.frames.length - Math.ceil(3 * trace.fps)) / trace.fps;
    player.references.set(id, {duration: seconds});
    player.start(clip, start, null, 3);
    const [motor, shifts, tires, recording] = starts.slice(-4);
    assert.deepEqual(motor, shifts);
    assert.deepEqual(motor, tires);
    assert.deepEqual(recording, [motor[0], start + lead, 3]);
    assert.ok(recording[1] + recording[2] <= seconds);
    assert.equal(motor[2], 3);
  }
  assert.equal(player.start(reviewClips.kart, 0), null);
  assert.equal(player.voices, null);
});
