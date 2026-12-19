// Render the same preview mix without starting a browser or reading a recording.
const {readFileSync, writeFileSync} = require("node:fs");
const {join} = require("node:path");
const {compileFunction} = require("node:vm");

const scripts = ["preview-traces.js", "preview-inputs.js", "preview-dial.js", "preview-race.js",
  "preview-sessions.js", "preview-sound.js", "components/powertrain.js"];
const model = compileFunction(scripts.map(file => readFileSync(join(__dirname, "..", file), "utf8")).join("\n")
  + "\nreturn {drivingSound, Powertrain, reviewClips};")();

function render(key) {
  const clip = key === "autumn" ? null : model.reviewClips[key];
  if (clip === undefined || !model.drivingSound.key(clip)) throw new Error("No powertrain trace: " + key);
  return model.Powertrain.render(model.drivingSound.trace(clip));
}

function wav({rate, engine, shifts}) {
  const data = Buffer.alloc(44 + engine.length * 2);
  data.write("RIFF", 0);
  data.writeUInt32LE(data.length - 8, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(data.length - 44, 40);
  for (let i = 0; i < engine.length; i++) {
    const fade = Math.min(1, i / (.008 * rate), (engine.length - 1 - i) / (.018 * rate));
    const v = (engine[i] + shifts[i]) * fade;
    data.writeInt16LE(Math.round(32767 * Math.max(-1, Math.min(1, v))), 44 + i * 2);
  }
  return data;
}

module.exports = {...model, render, wav};
if (require.main === module) {
  const [, , key, path] = process.argv;
  const sound = render(key);
  if (path) writeFileSync(path, wav(sound));
  else process.stdout.write(wav(sound));
}
