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
