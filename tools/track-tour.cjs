// Supply UE's optional track-only camera pass with the same 60 Hz observations
// and synthesised mix as the browser's first lap. Distances are metres.
const {readFileSync,writeFileSync,mkdirSync} = require("node:fs");
const {join} = require("node:path");
const {compileFunction} = require("node:vm");
const {drivingSound,reviewClips,wav} = require("./render-sound.cjs");
const path = compileFunction(readFileSync(join(__dirname,"../components/drive-path.js"),"utf8")+
  "\nreturn DrivePath;")();
const trace = drivingSound.trace(reviewClips.lap2);
const poses = path.timeline(trace.frames,3598,6590);
const samples = [];
for (let f=0;f<3600;f+=2) {
  const {s,offset,yaw,kmh} = poses[f];
  const {brake,load} = trace.frames[f];
  const state = [s,offset,yaw-path.heading(s),kmh/3.6,brake,load];
  if (!state.every(Number.isFinite) || Math.abs(offset)>8.75) throw Error("Bad sample at "+f);
  samples.push(state.join(","));
}
const saved = join(__dirname,"../Unreal/DrivingHUD/Saved");
mkdirSync(saved,{recursive:true});
writeFileSync(join(saved,"tour.csv"),samples.join("\n"));
const mix = drivingSound.render({...trace,frames:trace.frames.slice(0,3600)});
writeFileSync(join(saved,"tour.wav"),wav(mix));
