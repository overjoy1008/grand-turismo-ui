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
const [road, asphalt, rubber] = compileFunction(
  ["road-surface", "asphalt", "tire-marks"].map(name =>
    readFileSync(join(__dirname, "../components", name + ".js"), "utf8")).join("\n") +
  "\nreturn [RoadSurface, Asphalt, TireMarks];", ["DrivePath"])(path);

test("mirrored rear projection preserves lateral side and looks back across the finish line", () => {
  const road=path.sections({s:12, yaw:0, offset:1.2, rear:true});
  for(let i=0; i<10; i++){
    assert.equal(road[i].station,12-4*i);
    assert.ok(Math.abs(road[i].x+1.2)<.01);
    assert.ok(Math.abs(road[i].z-4*i)<.01);
  }
  assert.equal(road[4].d,1236);
});

test("start line follows the measured F410..470 projection, clear of the gantry shadow", () => {
  const reference = [665,668,672,676,682,687,694,703,712,724,738,755,777,806,846,895];
  reference.forEach((y,i) => {
    const state = drive[410+i*4];
    const center = asphalt.horizon(state)+asphalt.focal*asphalt.height/(.21-state.s);
    assert.ok(Math.abs(center-y)<6);
  });
  for (const crossing of [0,1240,2480]) {
    const zone = zones.find(z => Math.abs(z.from-crossing)<1);
    assert.ok(zone.roadFrom>crossing+.42 && zone.roadTo>zone.roadFrom);
  }
});

test("stationary grain locks to the same ground and spreads faster near the camera", () => {
  const pose = asphalt.camera(drive[230]);
  assert.deepEqual(pose,asphalt.camera(drive[252]));
  const scan = y => asphalt.scan(pose,y);
  assert.ok(Math.abs(scan(200).dx - 2*scan(400).dx)<1e-9);
  const a=asphalt.camera({...drive[450],s:0}), b=asphalt.camera({...drive[450],s:1240});
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-8);
});

test("the left curb repeats about every four frames on the F1850 straight", () => {
  let changes=0;
  for (let f=1824;f<1885;f++) {
    const d=drive[f].s;
    assert.ok(road.hasCurb(d,-1) && !road.hasCurb(d,1));
    changes+=Number(road.white(d)!==road.white(drive[f+1].s));
  }
  assert.ok(changes>=29 && changes<=32);
  assert.ok(road.hasCurb(drive[1940].s,1));
  assert.ok(!road.hasCurb(0,-1) && !road.hasCurb(0,1));
});

test("the rubber layer follows the circuit on both laps and after reverse seeks", () => {
  const sample=rubber.create();
  function row(f) {
    const out=new Float32Array(960);
    sample(out,path.sections(drive[f]),256,2);
    assert.ok(out.every(v=>v>=0 && v<=39));
    return out;
  }
  const first=row(1530);
  assert.ok(Math.max(...first)>Math.max(...row(230)));
  for (const f of [900,1850,2477,3598,4246,6590,6770]) row(f);
  assert.deepEqual(row(1530),first);
});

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
  assert.ok(drive.slice(0, 253).every(p => p.s === path.grid && !p.bump && !p.pitch));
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
