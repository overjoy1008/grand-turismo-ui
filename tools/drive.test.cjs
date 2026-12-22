const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {compileFunction} = require("node:vm");
const {drivingSound, reviewClips} = require("./render-sound.cjs");

const path = compileFunction(readFileSync(join(__dirname, "../components/drive-path.js"), "utf8") +
  "\nreturn DrivePath;")();
const frames = drivingSound.trace(reviewClips.lap2).frames;
const drive = path.timeline(frames, 3598, 6590);
const [light, mirrors] = compileFunction(
  ["body-light", "fender-mirrors"].map(name =>
    readFileSync(join(__dirname, "../components", name + ".js"), "utf8")).join("\n") +
  "\nreturn [BodyLight, FenderMirrors];", ["DrivePath"])(path);
const zones = light.build(drive);

test("stationary bonnet and restrained motion at both mirror mounts", () => {
  const poses = drive.map(light.pose);
  assert.ok(poses.slice(0,253).every(p => !p.x && !p.y && !p.angle));
  assert.ok(poses.some(p => Math.abs(p.y) > .35));
  for (const [i,p] of poses.entries()) {
    assert.ok(Math.abs(p.y) + 410*Math.abs(p.angle) < 1.05);
    assert.ok(Math.abs(p.x) < .5);
    if (i) assert.ok(Math.abs(drive[i].offset - drive[i-1].offset) < .15);
  }
});

test("shadow crosses the nose before reaching the rear view on both laps", () => {
  const shaded = f => mirrors.rows(drive[f],zones).filter(row => row.shade).length;
  assert.ok(zones.every((zone,i) => zone.to > zone.from && (!i || zones[i-1].to < zone.from)));
  for (const f of [484,1237,2109,4244,5083]) {
    assert.equal(light.at(drive[f],zones).nearby.length,1);
    assert.equal(shaded(f),0);
    assert.ok(shaded(f+7)>0);
  }
  assert.equal(shaded(1400),59);
  assert.equal(shaded(1530),0);
});

test("mirrors follow the travelled road through lap wrap and reverse seeks", () => {
  for (const f of [230,1850,3598,5090,6590,1000,3598]) {
    const rear = mirrors.rows(drive[f],zones);
    assert.equal(rear.length,59);
    assert.ok(rear.every((r,i) => r.d>=0 && r.d<1240 && Number.isFinite(r.center) &&
      (i===0 || rear[i-1].station>r.station)));
    assert.deepEqual(rear,mirrors.rows(drive[f],zones));
  }
  assert.ok(mirrors.rows(drive[3598],zones).at(-1).d>1200);
  assert.ok(drive[1850].offset < -4 && drive[1950].offset > 3);
});

test("stationary grid, both timing lines and full replay tail", () => {
  assert.equal(drive.length, 6771);
  assert.ok(drive.slice(0, 253).every(p => p.s === -32 && !p.bump && !p.pitch));
  for (const [frame, metres] of [[3598,1240],[6590,2480]]) {
    assert.equal(drive[frame].s, metres);
    assert.ok(drive[frame-1].s < metres && drive[frame+1].s > metres);
    assert.equal(path.sections(drive[frame])[0].d, 0);
  }
  assert.ok(drive.at(-1).s > 2480);
});

test("continuous road on both laps including sharp turns and seeks", () => {
  for (const p of drive) {
    assert.ok(Object.values(p).every(Number.isFinite));
    const last = drive[Math.max(0,p.frame-1)];
    assert.ok(p.s >= last.s && p.s-last.s < .7);
    assert.ok(Math.abs(p.yaw-last.yaw) < .06);
    const rows = path.sections(p);
    assert.ok(rows.length >= 5);
    for (const r of rows) {
      assert.ok(r.d >= 0 && r.d < 1240);
      assert.ok(Object.values(r).every(Number.isFinite));
    }
  }
  assert.ok(drive[905].turn > 0 && drive[1530].turn < 0);
  assert.ok(drive[3950].turn > 0 && drive[4490].turn < 0);
  const again = path.timeline(frames, 3598, 6590);
  for (const n of [6770, 905, 252, 6590, 3598]) {
    assert.deepEqual(path.sections(again[n]), path.sections(drive[n]));
  }
});
