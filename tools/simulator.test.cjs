const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {compileFunction} = require("node:vm");
const {SimulatorCar, DrivePath} = compileFunction(
  ["drive-path", "simulator-car"].map(name =>
    readFileSync(join(__dirname, "../components", name + ".js"), "utf8")).join("\n") +
  "\nreturn {SimulatorCar, DrivePath};")();

// DrivingMode::Inspect injects W/S/D/A once for each pair of frames.
function driveCapture(f) {
  const start = f - (f%2);
  const gas = start>=82 && start<104 || start>=138 && start<160 ||
    start>=198 && start<217 || start>=234 && start<710;
  return {
    gas:Number(gas),
    brake:Number(start>=706 && start<798),
    turn:Number(start>=776 && start<804) - Number(start>=812 && start<828)
  };
}

test("browser delivers the UE DriveCapture channels at 60 Hz", () => {
  // DrivingHUD logs the second packet in each pair. Preserve its output
  // precision at pre-launch, upshift, acceleration, braking and downshift.
  const expected = [
    [241,-36.1,2.45,0,0,4187.868,1,1,.8,0,0,0,0,0,100,0,0,0,15,0],
    [481,2.73634,2.45,0,70.2149,6120.429,2,1,1,0,0,1,0,38.836,99.962,0,0,0,15,0],
    [601,48.86623,2.45,0,95.1109,7331.299,2,1,1,0,0,0,0,84.966,99.916,0,0,0,15,0],
    [721,106.68776,2.28203,-.023537,103.2157,5637.683,3,1,0,1,0,0,.12832,142.732,99.865,0,0,0,15,0],
    [781,129.74652,.94583,-.100208,63.0106,6564.196,1,1,.33,1,.3625,1,.19076,165.683,99.864,0,0,0,15,0]
  ];
  const digits = [0,5,5,6,4,3,0,0,5,5,5,5,5,3,3,0,0,0,0,0];
  const game = new SimulatorCar(DrivePath);
  const frames = Array.from({length:840}, (_,i) => game.step(driveCapture(i)));
  for (const row of expected) {
    assert.deepEqual(frames[row[0]].map((x,i) => +x.toFixed(digits[i]??0)),[...row,0,0]);
  }
  assert.ok(frames.slice(0,252).every(row => row[1]===DrivePath.grid && !row[4]));
  assert.ok(frames[252][4]>0);
  assert.ok(frames[827][10]<0);
});

test("manual shift, handbrake, radar and audio mask survive the live packet", () => {
  const game = new SimulatorCar(DrivePath);
  for (let f=0;f<350;f++) game.step({gas:.6});
  game.shiftKey=1;
  game.radar=true;
  game.layers=5;
  const row = game.step({gas:.6,turn:.5,hand:true});
  assert.deepEqual(row.slice(6,9),[2,0,.6]);
  assert.ok(row[10]>0 && row[10]<.5 && row[11]>0);
  assert.deepEqual(row.slice(15),[1,0,1,5,1,0,0]);
  game.reset();
  const start = game.step({});
  assert.deepEqual(start.slice(0,8),[0,DrivePath.grid,2.45,0,0,950,1,1]);
  assert.deepEqual(start.slice(15),[0,0,0,5,0,0,0]);
});

test("reverse wraps the previous straight, recovery marks this lap invalid", () => {
  const game = new SimulatorCar(DrivePath);
  for(let i=0;i<360;i++) game.step({reverse:true});
  const back = game.step({reverse:true});
  assert.ok(back[1]<DrivePath.grid && back[4]>0 && back[6]===0 && back[13]>0);
  for(let f=0;f<120;f++) game.step({brake:1});
  assert.equal(game.gear,1);
  assert.equal(game.speed,0);
  game.recover();
  assert.ok(!game.offset && !game.yaw && game.invalid);
  game.s=1239.95;
  game.speed=10;
  assert.equal(game.step({gas:1})[16],1);
  assert.equal(game.step({gas:1})[16],0);
});

test("driving through the first turn without steering hits the barrier", () => {
  const game = new SimulatorCar(DrivePath);
  for (let f=0;f<1150;f++) {
    const row=game.step({gas:1});
    assert.ok(row.every(Number.isFinite) && Math.abs(row[2])<=8.75);
  }
  assert.equal(game.invalid,true);
  assert.ok(game.s>150 && game.speed<15 && game.fuel<100);
});
