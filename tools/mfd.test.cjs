const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {join}=require("node:path");
const {compileFunction}=require("node:vm");
const {drivingSound,reviewClips}=require("./render-sound.cjs");
const {run}=require("./mfd-drive.cjs");
const {DrivePath,SimulatorCar,DriveSession}=compileFunction(
  "class HTMLElement{};const customElements={define(){}};\n"+
  ["lap-timing","drive-session","drive-path","simulator-car"].map(k=>
    readFileSync(join(__dirname,"..","components",k+".js"),"utf8")).join("\n")+
  "\nreturn {DrivePath,SimulatorCar,DriveSession}")();

test("display wraps in both directions, editing is page-specific, restart clears bias",()=>{
  const car=new SimulatorCar(DrivePath);
  car.adjustBias(1);
  assert.equal(car.bias,0);
  car.changePage(-1);
  for(let i=0;i<8;i++) car.adjustBias(1);
  assert.deepEqual(car.step({}).slice(20),[3,5]);
  car.changePage(1);
  car.adjustBias(-1);
  assert.equal(car.bias,5);
  car.changePage(-1);
  for(let i=0;i<12;i++) car.adjustBias(-1);
  assert.deepEqual(car.step({}).slice(20),[3,-5]);
  car.recover();
  assert.equal(car.bias,-5);
  car.reset();
  assert.deepEqual(car.step({}).slice(20),[0,0]);
});

test("front/rear bias changes turning and axle ABS only while braking, even on a different page",()=>{
  function trial(bias,brake) {
    const car=new SimulatorCar(DrivePath);
    Object.assign(car,{frame:500,s:0,offset:0,speed:22,gear:2,auto:false,brake,bias,page:2});
    return car.step({brake,turn:1});
  }
  assert.deepEqual(trial(5,0).slice(0,21),trial(-5,0).slice(0,21));
  const [front,base,rear]=[-5,0,5].map(b=>trial(b,.8));
  assert.ok(front[3]<base[3] && base[3]<rear[3]);
  assert.equal(base[12],0);
  assert.ok(front[12]>0 && rear[12]>0 && rear[12]!==front[12]);
  assert.ok(front[4]>base[4] && rear[4]>base[4]);
});

test("Monza measurements yield newest-first independent sector gaps and a separate lap gap",()=>{
  const s=new DriveSession([100,200,300],0);
  let frame=0;
  for(const ms of [35526,72554,108857,35171,71065,107264]){
    frame=s.origin+ms*.06;
    s.cross(frame,ms);
  }
  assert.deepEqual(s.display.map(row=>row.slice(0,3)),[
    ["3","0:36.199","-0.104"],["2","0:35.894","-1.134"],["1","0:35.171","-0.355"],
    ["LAST","1:47.264","-1.593"],["BEST","1:47.264"],["OPT.","1:47.264"]
  ]);
});

test("standing start, signed distance, reversed crossings and a held split use one clock",()=>{
  const s=new DriveSession([100,200,300],60);
  assert.equal(s.timeAt(0,-36,false).milliseconds,0);
  assert.equal(s.timeAt(60,-36,false).milliseconds,0);
  s.timeAt(119,99,false);
  assert.equal(s.timeAt(120,101,false).milliseconds,992);
  s.timeAt(150,90,false);
  s.timeAt(180,107,false);
  assert.equal(s.crossings.length,1);
  assert.equal(s.timeAt(299,120,false).milliseconds,992);
  assert.equal(s.timeAt(300,121,false).milliseconds,4000);
  s.reset();
  assert.equal(s.lap,1);
  assert.deepEqual(s.display[0],["–","–:––.–––"]);
});

test("invalid lap does not commit fast sectors and a best survives the nine-row history window",()=>{
  const s=new DriveSession([100,200,300],0);
  s.timeAt(0,0,false);
  let f=0,d=0;
  function lap(durations,invalid=false){
    durations.forEach((length,i)=>s.timeAt(f+=length,d+=100,invalid && i===2));
  }
  lap([600,600,600]);
  lap([60,60,60],true);
  assert.equal(s.history[0].tone,"invalid");
  assert.equal(s.display[3][2],null);
  assert.equal(s.display[5][1],"0:30.000");
  for(let i=0;i<10;i++) lap([660,660,660]);
  lap([540,600,720]);
  assert.equal(s.history.length,9);
  assert.equal(s.display[4][1],"0:30.000");
  assert.equal(s.display[5][1],"0:29.000");
  assert.equal(s.display[3][2],"+1.000");
  assert.equal(s.display[1][2],"0.000");
  assert.equal(s.display[2][2],"-1.000");
});

test("two laps have a slower sector within a faster lap, while OPT combines laps",()=>{
  const path=DrivePath.timeline(drivingSound.trace(reviewClips.lap2).frames,3598,6590);
  const session=new DriveSession([path[1651].s,path[2899].s,1240],reviewClips.lap2.cues.at(-1)[0]);
  const {frames}=run();
  for(const a of frames){
    const t=session.timeAt(a[0],a[1],a[16]);
    if(a[0]===7504) {
      assert.equal(t.sectors[0][2],"+1.749");
      assert.equal(t.delta,-4518);
      assert.equal(t.sectors[1][2],"-6.267");
    }
  }
  assert.equal(session.lap,3);
  assert.equal(session.display[3][2],"-6.357");
  assert.equal(session.display[4][1],"1:04.864");
  assert.equal(session.display[5][1],"1:03.115");
});
