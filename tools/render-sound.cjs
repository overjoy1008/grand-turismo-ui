// Render the same preview mix without starting a browser or reading a recording.
const {readFileSync, writeFileSync} = require("node:fs");
const {join} = require("node:path");
const {compileFunction} = require("node:vm");

const scripts = ["preview-traces.js", "preview-inputs.js", "preview-dial.js", "preview-bumper.js", "preview-race.js",
  "preview-sessions.js", "preview-lap-traces.js", "preview-lap2-traces.js", "preview-lap.js", "preview-sound.js",
  "components/powertrain.js", "components/tire-friction.js",
  "components/start-signal.js", "components/hud-sound.js"];
const model = compileFunction(scripts.map(file => readFileSync(join(__dirname, "..", file), "utf8")).join("\n")
  + "\nreturn {drivingSound, Powertrain, reviewClips, StartSignal, launchReading};")();

function render(key) {
  const clip = key === "autumn" ? null : model.reviewClips[key];
  if (clip === undefined || !model.drivingSound.key(clip)) throw new Error("No powertrain trace: " + key);
  return model.drivingSound.render(model.drivingSound.trace(clip));
}

function wav({rate, engine, shifts, tires, hud}, layer = "mix") {
  if (!["mix", "engine", "shifts", "tires", "hud"].includes(layer)) throw new Error("Unknown audio layer: " + layer);
  const data = Buffer.alloc(44 + engine.length * 4);
  data.write("RIFF", 0);
  data.writeUInt32LE(data.length - 8, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(2, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * 4, 28);
  data.writeUInt16LE(4, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(data.length - 44, 40);
  for (let i = 0; i < engine.length; i++) {
    const fade = Math.min(1, i / (.008 * rate), (engine.length - 1 - i) / (.018 * rate));
    const motor = (layer === "mix" || layer === "engine" ? engine[i] : 0) +
      (layer === "mix" || layer === "shifts" ? shifts[i] : 0);
    for (let ch = 0; ch < 2; ch++) {
      const noise = layer === "mix" || layer === "tires" ? tires[ch][i] : 0;
      const cue = hud && (layer === "mix" || layer === "hud") ? hud[ch][i] : 0;
      const v = (motor + noise + cue) * fade;
      data.writeInt16LE(Math.round(32767 * Math.max(-1, Math.min(1, v))), 44 + i * 4 + ch * 2);
    }
  }
  return data;
}

module.exports = {...model, render, wav};
if (require.main === module) {
  const [, , key, path, layer] = process.argv;
  const sound = render(key);
  if (path && path !== "-") writeFileSync(path, wav(sound, layer));
  else process.stdout.write(wav(sound, layer));
}
