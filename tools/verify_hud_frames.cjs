// Local-only cross-check. The videos are indexed in references/validation.json
// and intentionally absent from the public repository. No frame is uploaded.
const {execFileSync} = require("node:child_process");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const assert = require("node:assert/strict");
const vm = require("node:vm");

const root = join(__dirname, "..");
const sources = require("../references/validation.json").clips;
const context = vm.createContext({});
for (const file of ["preview-traces.js", "preview-map.js", "preview-race.js", "preview-inputs.js", "preview-dial.js", "preview-sessions.js"]) {
  vm.runInContext(readFileSync(join(root, file), "utf8"), context, {filename: file});
}
const {reviewClips, reviewRace, reviewTiming, vehicleSample, isFrameIn} =
  vm.runInContext("({reviewClips, reviewRace, reviewTiming, vehicleSample, isFrameIn})", context);

// Read only the rectangle in question, in source frame order. Colors and
// thresholds are specific to the captures, not modeled game thresholds.
function crop(key, x, y, width, height) {
  const src = key === "corner" ? {id: key, frameCount: 780} : sources.find(s => s.preview === key || s.id === key);
  const path = key === "corner" ? join(root, "references", require("../references/source.json").video) :
    join(root, "references", "video", "validation", src.id + ".mp4");
  const size = width * height * 3;
  const data = execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-threads", "4", "-i", path,
    "-an", "-vf", `crop=${width}:${height}:${x}:${y}`, "-fps_mode", "passthrough",
    "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1"], {maxBuffer: size * (src.frameCount + 1)});
  assert.equal(data.length, size * src.frameCount, src.id);
  return Array.from({length: src.frameCount}, (_, frame) => {
    return (left, top, w, h, channel = 0) => {
      let sum = 0;
      for (let row = top; row < top + h; row++) {
        let i = frame * size + 3 * (row * width + left) + channel;
        for (let col = 0; col < w; col++, i += 3) sum += data[i];
      }
      return sum / (w * h);
    };
  });
}

function red(mean, ...rect) {
  return mean(...rect, 0) - mean(...rect, 1);
}

const launch = crop("launch", 522, 338, 236, 44);
assert.deepEqual(Array.from(reviewClips.launch.cues, cue => cue[0]), sources.find(s => s.preview === "launch").cueFrames);
launch.forEach((mean, f) => {
  // The white car fills the opening shot. Count highlights on the glyph
  // and check the wide START separately, outside the countdown ring.
  let center = 0, wide = 0;
  for (let y = 0; y < 44; y++) {
    for (let x = 0; x < 236; x++) {
      if (mean(x, y, 1, 1, 1) <= 240) continue;
      wide++;
      if (x >= 92 && x < 144 && y >= 3 && y < 42) center++;
    }
  }
  const cue = reviewClips.launch.cues.find(([a, b]) => a <= f && f < b);
  assert.equal(center > 70, Boolean(cue), "countdown visibility F" + f);
  assert.equal(wide > 750, cue?.[2] === "START", "START visibility F" + f);
});
console.log("launch", launch.length, "frames verified for countdown visibility, gaps and START");

const {autumnFrame, mapCamera, sampleAtFrame, raceSample, timingSample, launchReading} =
  vm.runInContext("({autumnFrame, mapCamera, sampleAtFrame, raceSample, timingSample, launchReading})", context);
const roadFrame = f => autumnFrame(reviewClips.opening, f);

// The camera cuts from a white car to a dark grille, then to the circuit.
// Compare the horizontal edges of each nickname, not the changing backdrop.
function nameEdges(mean, center) {
  const edges = [];
  for (let y = center - 6; y < center + 6; y++) {
    for (let x = 1; x < 72; x++) edges.push(mean(x, y, 1, 1, 1) - mean(x - 1, y, 1, 1, 1));
  }
  return edges;
}
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const names = crop("launch", 60, 116, 72, 248);
for (const [index, center] of [12, 39, 66, 111, 156, 183, 209, 236].entries()) {
  const base = nameEdges(names[0], center);
  const driver = raceSample(roadFrame(0)).entries[index];
  names.forEach((mean, f) => {
    const edges = nameEdges(mean, center);
    const correlation = dot(base, edges) / Math.sqrt(dot(base, base) * dot(edges, edges));
    assert.ok(correlation > .8, "grid row " + (index + 1) + " changed at F" + f);
    assert.equal(raceSample(roadFrame(f)).entries[index], driver);
  });
}
// Switzerland's first-place flag has a stronger red-blue difference than
// the UK flag. The player's red gap plate moves from the fourth to third row.
const leader = crop("corner", 242, 182, 28, 18);
const plate = crop("corner", 282, 274, 60, 78);
leader.forEach((mean, f) => {
  const state = raceSample(f);
  const swiss = mean(0, 0, 28, 18, 0) - mean(0, 0, 28, 18, 2) > 95;
  assert.equal(state.entries[0].country, swiss ? "CH" : "GB", "leader at corner F" + f);
  const row = red(plate[f], 0, 0, 60, 28) > red(plate[f], 0, 50, 60, 28) ? 3 : 4;
  assert.equal(state.position, row, "player at corner F" + f);
});
console.log("opening grid, first-place flag and player rank verified across both clips");

const dashes = crop("launch", 1188, 232, 46, 12);
function contrast(mean) {
  const avg = mean(0, 0, 46, 12, 1);
  return Array.from({length: 46 * 12}, (_, i) => mean(i % 46, Math.floor(i / 46), 1, 1, 1) - avg);
}
const blank = contrast(dashes[15]);
const shape = contrast(dashes[0]).map((v, i) => v - blank[i]);
const launchAbs = crop("launch", 400, 648, 18, 18);
dashes.forEach((mean, f) => {
  const visible = dot(contrast(mean), shape) / dot(shape, shape) > .5;
  assert.equal(timingSample(roadFrame(f)).visible, visible, "opening dashes F" + f);
  assert.equal(launchReading(f).abs, red(launchAbs[f], 0, 0, 18, 18) > 30, "opening ABS F" + f);
});

// Align the two source resolutions. The red triangle's brightness centroid
// is offset from its nominal centre, so compare displacement, not its tip.
const overview = crop("launch", 1100, 148, 30, 18);
function redCenter(mean) {
  let mass = 0, moment = 0;
  for (let y = 0; y < 18; y++) {
    for (let x = 0; x < 30; x++) {
      const value = c => mean(x, y, 1, 1, c);
      const weight = Math.max(0, value(0) - Math.max(value(1), value(2)) - 40);
      mass += weight;
      moment += weight * x;
    }
  }
  return moment / mass;
}
const nearMap = crop("launch", 1198, 626, 26, 46);
function rearRoad(mean) {
  const profile = Array.from({length: 22}, (_, i) => mean(0, i + 14, 26, 1, 1));
  return profile.indexOf(Math.max(...profile)) + 14;
}
const gridFrame = 252;
const playerX = f => sampleAtFrame(mapCamera, roadFrame(f))[0];
for (const f of [252, 280, 300, 320, 340, 360, 380, 389]) {
  const movement = 1.5 * (redCenter(overview[gridFrame]) - redCenter(overview[f]));
  assert.ok(Math.abs(movement - (playerX(gridFrame) - playerX(f))) < 1.15, "overhead movement F" + f);
}
assert.ok(rearRoad(nearMap[389]) - rearRoad(nearMap[gridFrame]) >= 6);
console.log("opening dashes, ABS, overhead arrow and local rear straight verified");

for (const key of ["tsukuba", "pad", "fuel", "contact"]) {
  const clip = reviewClips[key];
  const abs = crop(key, 602, 972, 24, 24);
  const bank = clip.vehicle ? crop(key, 1244, 962, 84, 84) : null;
  abs.forEach((mean, f) => {
    const state = clip.vehicle ? vehicleSample(clip, f) : null;
    const expected = state?.abs ?? isFrameIn(clip.inputs.abs, f);
    assert.equal(red(mean, 0, 0, 24, 24) > 32, expected, `${key} ABS F${f}`);
    if (!bank) return;
    for (const [lamp, x, y] of [["slip", 12, 53], ["warning", 52, 53], ["steer-assist", 52, 13]]) {
      assert.equal(red(bank[f], x, y, 20, 20) > 45, state.assists[lamp] === "active", `${key} ${lamp} F${f}`);
    }
  });
  console.log(key, abs.length, "frames verified for", bank ? "ABS, TCS, ASM and countersteer" : "ABS");
}

for (const [key, y, h, rows, first] of [
  ["grid", 394, 116, [8, 48, 88], 18], ["final", 360, 82, [20, 60], 5]
]) {
  const frames = crop(key, 288, y, 32, h);
  frames.forEach((mean, f) => {
    const scores = rows.map(center => red(mean, 0, center - 6, 32, 12));
    const rank = first + scores.indexOf(Math.max(...scores));
    assert.equal(rank, reviewRace(reviewClips[key], f).position, `${key} rank F${f}`);
  });
  console.log(key, frames.length, "frames verified for player rank");
}

for (const [key, first, period] of [["fuel", 6, 15], ["fuelless", 28, 30]]) {
  const pump = crop(key, 472, 960, 108, 60).map(mean => mean(48, 42, 5, 6) - mean(40, 42, 5, 6));
  const troughs = [];
  for (let f = first; f < pump.length; f += period) {
    const window = pump.slice(f - 4, f + 5);
    const trough = f - 4 + window.indexOf(Math.max(...window));
    assert.ok(Math.abs(trough - f) <= 1 && pump[trough] > -12, `${key} pump F${f}`);
    troughs.push(trough);
  }
  console.log(key, "low fuel pulse minima", troughs.join(", "));
}

const tires = crop("contact", 336, 938, 120, 130);
const leftRear = tires.map(mean =>
  (red(mean, 5, 71, 22, 46) * 22 * 46 - red(mean, 8, 74, 16, 40) * 16 * 40) / (22 * 46 - 16 * 40));
const hottest = leftRear.indexOf(Math.max(...leftRear));
assert.ok(Math.abs(hottest - 56) <= 6 && leftRear[hottest] > 25 && leftRear[105] < 10);
assert.ok(vehicleSample(reviewClips.contact, hottest).heat["rear-left"] > .9);
assert.ok(red(tires[18], 36, 26, 46, 23) > red(tires[9], 36, 26, 46, 23) + 5);
console.log("contact left rear peak F" + hottest + ", front markers confirmed");

const timer = crop("kart", 540, 128, 252, 72);
timer.forEach((mean, f) => {
  const state = reviewTiming(reviewClips.kart, f);
  let bright = 0;
  for (let y = 39; y < 53; y++) {
    for (let x = 46; x < 154; x++) {
      if (mean(x, y, 1, 1, 1) > 178) bright++;
    }
  }
  assert.equal(bright < 60, state.blank, `clock F${f}`);
  // After F330 a red trackside sign passes behind the former overlay.
  if (f < 330) assert.equal(red(mean, 181, 37, 38, 18) > 40, state.delta != null, `delta F${f}`);
});
assert.ok(red(timer[213], 66, 14, 68, 19) > 60);
assert.ok(red(timer[325], 66, 14, 68, 19) < 30);
console.log("kart", timer.length, "frames verified for the clock, delta and final-lap notice");
