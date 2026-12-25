const {mkdirSync,readFileSync,writeFileSync}=require("node:fs");
const {join}=require("node:path");
const root=join(__dirname,"..");
const {SimulatorCar,DrivePath}=Function(["drive-path","simulator-car"].map(name=>
  readFileSync(join(root,"components",name+".js"),"utf8")).join("\n")+"\nreturn {SimulatorCar,DrivePath}")();
function inputs(car){
  const v=car.speed,s=car.s;
  const heading=d=>DrivePath.heading(s+d);
  const safe=d=>Math.min(22,Math.sqrt(8/Math.max(.001,Math.abs(heading(d+5)-heading(d-5))/10)));
  const limit=Math.min(...[0,4,8,12,16,20,24,28,32,36].map(d=>Math.sqrt(safe(d)**2+11*d)));
  const target=limit*(s<1240?.86:s<1660?.97:s<2160?.81:.97);
  const gas=v<target-.05, brake=v>target+1.2;
  const ahead=Math.max(5,v*.48);
  const steer=(heading(ahead)-heading(0))/ahead-1.1*car.yaw/ahead-1.45*car.offset/(ahead*ahead);
  const wanted=Math.max(-1,Math.min(1,steer/Math.min(.23,12/(1+v*v))));
  const turn=Math.abs(wanted-car.turn*.63)<.055?0:Math.sign(wanted-car.turn*.63);
  return {gas:+gas,brake:+brake,turn};
}

// The same key pairs are sent to the UE input path. Only the final 26s
// are filmed, but every step from the grid contributes to the session.
const start=7040, end=start+1560;
const changes=new Map([[28,"J"],[48,"I"],[66,"I"],[84,"I"],[142,"K"],[154,"K"],[166,"K"],
  [178,"K"],[190,"K"],[202,"K"],[214,"K"],[254,"I"],[266,"I"],[278,"I"],[290,"I"],
  [324,"J"],[662,"J"],[774,"J"],[858,"L"],[928,"L"]]);
function run(){
  const car=new SimulatorCar(DrivePath), frames=[], pairs=[];
  while(car.frame<end){
    const action=changes.get(car.frame-start);
    if(action==="J" || action==="L") car.changePage(action==="J"?-1:1);
    if(action==="K" || action==="I") car.adjustBias(action==="K"?-1:1);
    const sample=inputs(car);
    if(car.frame>=7140 && car.frame<7166) { sample.gas=0; sample.brake=1; }
    const mask=sample.gas+2*sample.brake+4*(sample.turn<0)+8*(sample.turn>0);
    pairs.push(mask+(action?16*("JLIK".indexOf(action)+1):0));
    for(let j=0;j<2;j++) frames.push(car.step(sample));
  }
  return {pairs,frames};
}
module.exports={run,start,end};

if(require.main===module) {
  const assert=require("node:assert/strict");
  const {pairs,frames}=run();
  const logFile=process.argv[2];
  if(!logFile) {
    const saved=join(root,"Unreal/DrivingHUD/Saved");
    mkdirSync(saved,{recursive:true});
    writeFileSync(join(saved,"mfd-keys.txt"),pairs.join("\n")+"\n");
  } else {
    const log=readFileSync(logFile,"utf8");
    const packets=[...log.matchAll(/MfdPacket (\[.*\])/g)].map(m=>JSON.parse(m[1]));
    assert.equal(packets.length,end);
    const tolerance=[0,.00001,.00001,.000001,.0001,.001,0,0,.00001,.00001,.00001,.00001,
      .00001,.001,.001,0,0,0,0,0,0,0];
    const {drivingSound,reviewClips}=require("./render-sound.cjs");
    const path=DrivePath.timeline(drivingSound.trace(reviewClips.lap2).frames,3598,6590);
    const DriveSession=Function("class HTMLElement {}\nconst customElements={define(){}};\n"+
      ["lap-timing","drive-session"].map(k=>readFileSync(join(root,"components",k+".js"),"utf8")).join("\n")+
      "\nreturn DriveSession")();
    const session=new DriveSession([path[1651].s,path[2899].s,1240],reviewClips.lap2.cues.at(-1)[0]);
    for(let i=0;i<end;i++){
      const actual=packets[i],goal=frames[i];
      assert.equal(actual.length,goal.length);
      for(let j=0;j<goal.length;j++) {
        if(!(Math.abs(actual[j]-goal[j])<=tolerance[j]))
          throw Error("Frame "+i+" channel "+j+" UE "+actual[j]+" web "+goal[j]);
      }
      session.timeAt(i,+goal[1].toFixed(5),goal[16]);
    }
    assert.equal(session.lap,3);
    assert.ok(!frames.some(d=>d[16]));
    assert.ok(frames.some(d=>d[21] && d[12]));
    const result=log.match(/MfdResult (\[.*\])/);
    assert.ok(result);
    assert.deepEqual(JSON.parse(result[1]),JSON.parse(JSON.stringify(session.display)));
    console.log(end+" UE and web packets matched. "+result[1]);
  }
}
