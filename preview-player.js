// One clock for the HUD, the audio layers and an optional local comparison.
// Render short traces once so frame drops, scrubbing and pausing cannot
// queue extra shifts.
class HudSoundPlayer {
  // Offset inside the private study window, then integrated loudness in
  // LUFS (stereo recording / stereo render). Never fetch a remote copy.
  static recordings = {
    lap2: ["lap2", 0, -14.2, -12.6],
    lap1: ["lap1", 0, -14.1, -12.7],
    opening: ["autumn", 0, -13.7, -13.4],
    launch: ["autumn", 0, -13.7, -18.8],
    autumn: ["autumn", 6.5, -13.9, -12.8],
    tsukuba: ["pedals", .8, -11.8, -13.2],
    dial: ["monza", 1, -12.6, -11.4],
    laguna: ["laguna", 0, -13.7, -13.5],
    gardens: ["gardens", 0, -14.6, -14],
    pad: ["pad", .201, -20.9, -12.2]
  };

  constructor(unavailable) {
    this.unavailable = unavailable;
    this.mix = {volume: .60, engine: true, shifts: true, tires: true, hud: true};
    this.buffers = new Map();
    this.references = new Map();
    this.pending = new Map();
  }

  async loadReference(id) {
    if (!["127.0.0.1", "localhost", "[::1]"].includes(location.hostname)) return false;
    const [file] = HudSoundPlayer.recordings[id];
    if (this.references.has(id)) return true;
    const load = async () => {
      try {
        const reply = await fetch("./references/video/sound-study/" + file + ".wav", {mode: "same-origin"});
        if (!reply.ok) return false;
        const decoder = new OfflineAudioContext(2, 1, 24000);
        const buffer = await decoder.decodeAudioData(await reply.arrayBuffer());
        return buffer;
      } catch {
        // A public checkout has no local study recordings. The synth still works.
        return false;
      }
    };
    if (!this.pending.has(file)) this.pending.set(file, load());
    const buffer = await this.pending.get(file);
    if (buffer) this.references.set(id, buffer);
    return Boolean(buffer);
  }

  gainFor(name) {
    const recording = name === "recording";
    const active = recording ? this.mix.recording : !this.mix.recording && this.mix[name];
    if (!active) return 0;
    // The six-second grid excerpt is quieter than the full lap.
    const levels = HudSoundPlayer.recordings[this.mix.launchComparison ? "launch" : this.id];
    const lufs = this.mix.launchComparison && recording && this.id === "lap2" ? -13.8 : levels[recording ? 2 : 3];
    return this.mix.volume * 10 ** ((-16 - lufs) / 20);
  }

  setMix(mix) {
    this.mix = mix;
    if (!this.context) return;
    const now = this.context.currentTime;
    for (const [name, node] of Object.entries(this.gains)) {
      node.gain.setTargetAtTime(this.gainFor(name), now, .008);
    }
  }

  unlock() {
    if (this.disabled) return false;
    if (!this.context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      const ctx = new Audio({latencyHint: "interactive"});
      this.context = ctx;
      this.gains = Object.fromEntries(["engine", "shifts", "tires", "hud", "recording"].map(name => [name, ctx.createGain()]));
      for (const [name, node] of Object.entries(this.gains)) {
        node.gain.value = this.gainFor(name);
        node.connect(ctx.destination);
      }
    }
    if (this.context.state !== "running") this.context.resume().catch(() => this.fail());
    return true;
  }

  fail() {
    this.stop();
    this.disabled = true;
    this.unavailable();
  }

  warmLap(clip) {
    if (!clip?.fullLap || this.buffers.has(clip.fullLap) ||
        typeof Worker === "undefined" || location.protocol === "file:") return;
    if (this.warming === clip.fullLap && (this.lapWorker || this.preparedLap)) return;
    this.lapWorker?.terminate();
    this.warming = clip.fullLap;
    this.preparedLap = undefined;
    try {
      const worker = new Worker("./preview-render-worker.js?v=5");
      this.lapWorker = worker;
      worker.onmessage = ({data}) => {
        if (this.lapWorker !== worker) return;
        this.preparedLap = data;
        this.lapWorker = null;
      };
      worker.onerror = () => { if (this.lapWorker === worker) this.lapWorker = null; };
      worker.postMessage(drivingSound.trace(clip));
    } catch {
      // Worker creation can be blocked by the host. Render on demand instead.
      this.lapWorker?.terminate();
      this.lapWorker = null;
    }
  }

  toBuffers(sound) {
    const buffers = {};
    for (const name of ["engine", "shifts", "tires", "hud"]) {
      if (!sound[name]) continue;
      const channels = Array.isArray(sound[name]) ? sound[name] : [sound[name]];
      const buffer = this.context.createBuffer(channels.length, channels[0].length, sound.rate);
      channels.forEach((data, i) => buffer.getChannelData(i).set(data));
      buffers[name] = buffer;
    }
    return buffers;
  }

  start(clip, offset, manual = null, duration = Infinity) {
    this.stop();
    const id = drivingSound.key(clip);
    if (!id) return null;
    try {
      this.id = id;
      if (!this.unlock()) return null;
      this.setMix(this.mix);
      if (!manual && !this.buffers.has(id)) {
        const prepared = clip?.fullLap && (!this.warming || this.warming === id) ? this.preparedLap : undefined;
        if (clip?.fullLap) {
          this.lapWorker?.terminate();
          this.lapWorker = null;
          this.preparedLap = undefined;
        }
        const sound = prepared ?? drivingSound.render(drivingSound.trace(clip));
        this.buffers.set(id, this.toBuffers(sound));
      }
      const layers = manual ? this.toBuffers(drivingSound.render(manual)) : {...this.buffers.get(id)};
      const ctx = this.context;
      const when = ctx.currentTime + .012;
      const span = Math.min(duration, layers.engine.duration - offset);
      const end = when + span;
      const voices = [];
      this.voices = voices;
      if (!manual && this.references.get(id)?.duration > offset) layers.recording = this.references.get(id);
      this.hasReferenceVoice = Boolean(layers.recording);
      for (const [name, buffer] of Object.entries(layers)) {
        const source = ctx.createBufferSource();
        const fade = ctx.createGain();
        source.buffer = buffer;
        const up = Math.min(.01, (end - when) * .25);
        fade.gain.setValueAtTime(0, when);
        fade.gain.linearRampToValueAtTime(1, when + up);
        fade.gain.setValueAtTime(1, Math.max(when + up, end - (manual ? .18 : .018)));
        fade.gain.linearRampToValueAtTime(0, end);
        source.connect(fade).connect(this.gains[name]);
        const voice = {source, fade, done: false};
        source.onended = () => {
          source.disconnect();
          fade.disconnect();
          voice.done = true;
          if (this.voices === voices && voices.every(v => v.done)) this.voices = null;
        };
        voices.push(voice);
        const lead = name === "recording" ? HudSoundPlayer.recordings[id][1] : 0;
        source.start(when, lead + offset, span);
      }
      // The first tap may need to unlock the device. Don't advance the HUD
      // until the sound starts, or leave it stuck if the device refuses.
      const initial = performance.now();
      const latency = Math.min(.15, (ctx.outputLatency || 0) + (ctx.baseLatency || 0));
      return () => {
        if (ctx.state !== "running" && !this.disabled && performance.now() - initial > 800) this.fail();
        return this.disabled ? (performance.now() - initial) / 1000 : Math.max(0, ctx.currentTime - when - latency);
      };
    } catch (error) {
      console.warn("Audio playback unavailable", error);
      this.fail();
      return null;
    }
  }

  stop() {
    if (!this.voices) return;
    const now = this.context.currentTime;
    for (const {source, fade, done} of this.voices) {
      if (done) continue;
      const value = fade.gain.value;
      fade.gain.cancelScheduledValues(now);
      fade.gain.setValueAtTime(value, now);
      fade.gain.linearRampToValueAtTime(0, now + .012);
      source.stop(now + .013);
    }
    this.voices = null;
  }
}
