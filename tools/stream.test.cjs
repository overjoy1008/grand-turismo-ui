const test = require("node:test");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {drivingSound, reviewClips} = require("./render-sound.cjs");

test("live streams reproduce all original stereo and mono samples", () => {
  const trace = drivingSound.trace(reviewClips.opening);
  const output = drivingSound.render(trace);
  // Original Float32 output from a90937d before the streaming refactor.
  const reference = [
    "31072ae88046eac6027860a6ad1c4f6a73f8f0f47c476a1aa9ad37198bcb34c7",
    "e3b42e5b6b1e4505d84c82def8f509247fe4ed513a376fef926135d076c50671",
    "c3b5d0d4cf2f1b27bb5421bbed58c1b6b6676ee3eb306f614020ffbf0308abbe",
    "7adad5976a15dcb4236336070d9b8f87255d45560365529a5be0f93697c6c907",
    "2b691fbcb57cb244a848ce9dd0b407ad5b724c24de521f848af761aceb6c2e1a",
    "abeda2bea637b5395fba949a0a8f4265c75531aab73f6026a1c8931592b949e7"
  ];
  assert.deepEqual([output.engine,output.shifts,...output.tires,...output.hud].map(
    c=>createHash("sha256").update(c).digest("hex")),reference);
  const write = drivingSound.stream(trace.clip, trace.fps, trace.profile);
  let offset = 0;
  for (const [i, frame] of trace.frames.entries()) {
    const current = write(frame, trace.frames[i+1]);
    const count = current.engine.length;
    for (const layer of ["engine","shifts","tires","hud"]) {
      for (const [c, track] of [output[layer]].flat().entries()) {
        const part = [current[layer]].flat()[c];
        for (let j=0;j<count;j++) {
          if ((part[j] ?? 0) !== track[offset+j]) assert.fail(layer + " frame " + i + " sample " + j);
        }
      }
    }
    offset += count;
  }
  assert.equal(offset,output.engine.length);
  console.log("sample frames",offset);
});
