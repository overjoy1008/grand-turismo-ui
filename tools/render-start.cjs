// Reuse the interactive canvas and Web Audio renderer, without a recording.
// Offline export dependencies: FFmpeg and @napi-rs/canvas.
const {spawn, execFileSync} = require("node:child_process");
const {mkdtempSync, writeFileSync, unlinkSync, rmdirSync} = require("node:fs");
const {tmpdir} = require("node:os");
const {join} = require("node:path");
const {pipeline} = require("node:stream/promises");
const {once} = require("node:events");
const {createCanvas, GlobalFonts} = require("@napi-rs/canvas");
const {StartSignal, reviewClips, render, wav} = require("./render-sound.cjs");

const clip = reviewClips.launch;
const media = join(__dirname, "../docs/media");
const solo = join(media, "start-signal.mp4");
const mixed = join(media, "start-mix.mp4");
const encode = ["-af", "volume=-2dB", "-c:a", "aac", "-ar", "48000", "-b:a", "192k", "-movflags", "+faststart"];

function* frames() {
  if (!GlobalFonts.registerFromPath(join(__dirname, "../components/fonts/Michroma-Regular.ttf"), "Michroma")) {
    throw new Error("Missing Michroma font");
  }
  const layer = createCanvas(960, 960);
  const output = createCanvas(1280, 720);
  const ctx = output.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  for (let frame = 0; frame < clip.count; frame++) {
    StartSignal.draw(layer.getContext("2d"), clip, frame, true);
    for (const [x, color] of [[0, "#101113"], [640, "#d8d1ce"]]) {
      ctx.fillStyle = color;
      ctx.fillRect(x, 0, 640, 720);
      ctx.drawImage(layer, x, 40, 640, 640);
    }
    yield Buffer.from(output.data());
  }
}

async function exportStart() {
  const sound = render("launch");
  const tmp = mkdtempSync(join(tmpdir(), "hud-start-"));
  const track = join(tmp, "audio.wav");
  const flags = ["-v", "error", "-nostdin", "-y"];
  writeFileSync(track, wav(sound, "hud"));
  try {
    const encoder = spawn("ffmpeg", [...flags, "-f", "rawvideo", "-pix_fmt", "rgba", "-s", "1280x720",
      "-r", String(clip.fps), "-i", "pipe:0", "-i", track, "-c:v", "libx264", "-preset", "fast",
      "-crf", "17", "-pix_fmt", "yuv420p", ...encode, solo], {stdio: ["pipe", "ignore", "inherit"]});
    const [[code]] = await Promise.all([once(encoder, "close"), pipeline(frames(), encoder.stdin)]);
    if (code !== 0) throw new Error("FFmpeg failed to encode the countdown");
    writeFileSync(track, wav(sound));
    execFileSync("ffmpeg", [...flags, "-i", solo, "-i", track, "-map", "0:v:0", "-map", "1:a:0",
      "-c:v", "copy", ...encode, mixed]);
    execFileSync("ffmpeg", [...flags, "-i", solo, "-vf",
      "fps=15,scale=768:-2:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer",
      "-loop", "0", join(media, "start-signal.gif")]);
  } finally {
    unlinkSync(track);
    rmdirSync(tmp);
  }
}

exportStart().catch(error => { console.error(error); process.exitCode = 1; });
