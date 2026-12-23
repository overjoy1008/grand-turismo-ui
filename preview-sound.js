// The HUD's rev ribbon shows only the top of the range. These are the
// prominent engine-related bands in the recordings, not shaft RPM or samples.
const drivingSound = (() => {
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const profiles = {
    laguna: {reference: 241, ratios: [0,2.6,1.94,1.46,1.20], response:.022, cut:.10, voice:"race",
      orders:[.14,.15,.42,.09,.29,.14], tire:{roll:.031,scrub:.036,pitch:1.05},
      tone:{bass:1,mid:2,presence:0,rolloff:.43,trim:.88}},
    gardens: {reference: 260, ratios: [0,3,2.32,1.65,1.36], response:.022, cut:.09, voice:"race",
      orders:[.25,.32,.23,.13,.20,.08], tire:{roll:.030,scrub:.038,pitch:.98},
      tone:{bass:2,mid:0,presence:1,rolloff:.45,trim:.92}},
    // Broad adjustments to the engine bands. Leave room for the other cars
    // and speech in the recordings, particularly at Autumn Ring.
    autumn: {reference: 333, ratios: [0, 7.60, 5.02, 3.45], response: .074, cut: .48, voice: "road",
      tire: {roll: .032, scrub: .055, pitch: 1},
      tone: {bass: 1.5, mid: 4.2, presence: 5, rolloff: .53, trim: .76}},
    tsukuba: {reference: 384, ratios: [0, 5.28, 3.93, 3.33, 2.83], response: .024, cut: .085, voice: "race",
      tire: {roll: .032, scrub: .025, pitch: .95},
      tone: {bass: 6, mid: 4, presence: 0, rolloff: .54, trim: .84}},
    pad: {reference: 298, ratios: [0, 0, 0, 0, 1.34], response: .045, cut: .10, voice: "road",
      tire: {roll: .051, scrub: .030, pitch: .93},
      tone: {bass: 2.5, mid: 0, presence: 0, rolloff: .27, trim: 1}},
    dial: {reference: 355, response: .038, cut: .20, voice: "race",
      tire: {roll: .026, scrub: 0, pitch: 1},
      tone: {bass: 10, mid: -3, presence: 0, rolloff: .26, trim: 1}}
  };
  // First frame of the *gear number*, not the end of the cyan flash.
  const monzaGears = [[0, 3], [39, 4], [264, 5], [608, 6]];
  const monzaPeaks = [[0, 349], [12, 352], [39, 361], [43, 308], [199, 351],
    [264, 365], [269, 309], [542, 352], [608, 359], [612, 303], [719, 311]];

  function key(clip) {
    if (!clip) return "autumn";
    if (clip.fullLap) return clip.fullLap;
    if (clip?.cornerAt) return "opening";
    if (clip.cues) return "launch";
    if (clip.run) return clip.run;
    if (clip.inputs) return clip === reviewClips.tsukuba ? "tsukuba" : "pad";
    return null; // Timing/standings-only clips have no powertrain trace.
  }

  function dialFrame(dial, frame) {
    const gear = heldReading(monzaGears, frame);
    const change = monzaGears.findLast(([f]) => f <= frame)[0];
    const age = (frame - change) * 1001 / 60000;
    const level = dial.level[frame];
    const shoulder = sampleAtFrame(monzaPeaks, frame)[0];
    // The high tone briefly persists after the gear number advances.
    let hz = dial.rpm[frame] != null ? .04736 * dial.rpm[frame] :
      level >= 100 ? shoulder : level > 0 ? 355 * (.85 + .14 * level / 100) : Math.min(307, shoulder);
    if (change && age < .16) hz = sampleAtFrame(monzaPeaks, change)[0];
    return {gear, hz, load: change && age < .18 ? .12 : 1};
  }

  // The recorded 2→3 shift runs past the visible ribbon. Track the falling
  // engine band until the new speed/gear ratio is stable in third.
  const thirdShift = [[3374, 329], [3383, 323], [3390, 318], [3400, 302],
    [3410, 266], [3416, 235], [3420, 220], [3450, 222]];

  // Broad corrections in dB to the estimated scrub, relative to the two
  // straights. The side signal in the recording also contains other cars,
  // so cap the correction and never use it to trigger a new sound.
  const scrubTrim = [
    [1170, 0], [1305, 0], [1335, 7], [1425, 6.5], [1485, 2.5], [1515, -4],
    [1545, -4], [1605, 4.5], [1665, -4], [1725, -3], [1785, 1], [1815, 4],
    [1845, -2], [1935, 6], [1965, 0], [2055, 7], [2115, 0], [2235, 0],
    [2295, 7], [2355, 1], [2385, -4], [2445, 4.5], [2475, 8], [2535, 8],
    [2625, 6], [2685, 3], [2745, -4], [2805, 0], [2865, 4.5], [2925, 2],
    [3015, 5], [3045, 0], [3105, -3], [3165, 1.5], [3255, 2], [3285, 6],
    [3315, -4], [3375, 6], [3405, 6], [3465, 0]
  ];

  function lapFrame(f, profile) {
    const {mph, gear, throttle, throttleRed, revs, steer, brake} = firstLap.read(f);
    let hz = revs ? profile.reference * (.85 + .14 * revs / 100) :
      Math.min(profile.reference * .85, mph * profile.ratios[gear]);
    let measuredPitch = f >= thirdShift[0][0] && f <= thirdShift.at(-1)[0];
    if (measuredPitch) hz = sampleAtFrame(thirdShift, f)[0];
    // The video cuts away before this shift. Reuse the shape of the
    // first upshift, ending at the current road speed in third gear.
    const age = f - 6507;
    if (age >= 0 && age <= 37) {
      const fall = (sampleAtFrame(thirdShift, 3383 + age)[0] - 220) / (323 - 220);
      hz += (profile.reference * .99 - hz) * fall;
      measuredPitch = true;
    }
    const scrubGain = 10 ** (sampleAtFrame(scrubTrim, f)[0] / 20);
    return {gear, hz, measuredPitch, scrubGain, load: (throttle - throttleRed) / 100, kmh: mph * 1.609344,
      brake: brake / 100, steer: steer / 100};
  }

  function trace(clip) {
    const id = key(clip);
    if (!id) return null;
    const profile = profiles[clip?.cues ? "autumn" : id];
    const fps = clip?.fps ?? 60;
    const frames = [];
    if (clip?.cues) {
      for (let f = 0; f < autumnLead; f++) {
        const {mph, hz, brake, steer, throttle, combustion} = launchReading(f);
        const input = {hz, gear: 1, load: throttle / 100, kmh: mph * 1.609344, brake: brake / 100, steer: steer / 100};
        if (f < 378) input.measuredPitch = true;
        if (combustion < 1) input.combustion = combustion;
        frames.push(input);
      }
      // Join the measurements before synthesis so phase, filters, tire
      // noise and the shift detector all run uninterrupted through F390.
      if (clip.cornerAt) frames.push(...trace(null).frames);
      if (clip.fullLap) {
        for (let f = firstLap.start; f < clip.count; f++) frames.push(lapFrame(f, profile));
      }
      return {frames, profile, fps, clip};
    }
    for (let f = 0; f < (clip?.count ?? 780); f++) {
      if (clip?.run) {
        const a = bumperReading(clip,f);
        // A downshift can raise revs with the brake held. Do not derive
        // pitch from the accelerator, or add a second synthetic blip.
        const motor = clip.dial ? dialFrame(clip.dial,f) :
          {gear:a.gear,hz:a.rpm/30,load:(a.gas-a.cut)/84,measuredPitch:true};
        frames.push({...motor,kmh:a.kmh,steer:a.steer/100,brake:a.brake/84});
        continue;
      }
      const data = clip?.inputs;
      const read = name => data ? heldReading(data[name], f) : traces[name][f];
      const gear = heldReading(data?.gear ?? gearChanges, f);
      const speed = heldReading(data?.speed ?? speedChanges, f);
      const load = clamp((read("throttle") - read("throttleRed")) / (data ? 84 : 100), 0, 1);
      const ribbon = read("revs");
      const threshold = profile.reference * .85;
      let hz = ribbon ? threshold + profile.reference * .14 * ribbon / 100 :
        Math.min(threshold, speed * profile.ratios[gear]);
      if (id === "autumn") {
        // Opening clutch slip, then two measured rev decays under a torque cut.
        if (f < 48) hz = sampleAtFrame([[0, 222], [19, 245], [33, 253], [47, 280]], f)[0];
        if (f >= 103 && f < 151) hz = sampleAtFrame([[103, 331], [116, 333], [128, 310],
          [140, 267], [150, 228]], f)[0];
        if (f >= 455 && f <= 468) hz = sampleAtFrame([[455, 211], [460, 205], [466, 231], [468, 280]], f)[0];
        if (f >= 478 && f < 514) hz = sampleAtFrame([[478, 294], [484, 300], [494, 284],
          [505, 264], [514, 244]], f)[0];
        // The ribbon is already full during the last rise in pitch.
        if (f >= 700 && f < 757) hz = sampleAtFrame([[700, 329], [715, 340], [726, 342], [737, 309],
          [749, 244], [756, 237]], f)[0];
      }
      const kmh = speed * (clip?.unit === "km/h" ? 1 : 1.609344);
      const steer = read("steer") / 100;
      const brake = clamp(read("brake") / (data ? 84 : 100), 0, 1);
      frames.push({hz, gear, load, kmh, steer, brake});
    }
    return {frames, fps, profile};
  }

  // A short audition for the existing editable controls. Zero ribbon is
  // ambiguous, so retain the speed/gear estimate up to the ribbon threshold.
  function audition(id, state, previous) {
    const profile = profiles[["launch", "opening", "lap1", "lap2"].includes(id) ? "autumn" : id];
    const ratio = profile.ratios?.[state.gear] ?? (12 / (1 + state.gear * .56));
    // The manual Monza sample keeps its measured pitch under the strip.
    const threshold = profile.reference * .85;
    const base = id === "dial" ? Math.min(previous?.hz ?? threshold, threshold) :
      state.gear <= 0 ? 55 : clamp(state.speed * ratio, 60, threshold);
    const hz = state.ribbon ? profile.reference * (.85 + .14 * state.ribbon / 100) : base;
    const kmh = state.speed * (["pad","laguna","gardens"].includes(id) ? 1 : 1.609344);
    const now = {gear: state.gear, hz, load: state.throttle / 100, kmh,
      steer: (state.steer ?? 0) / 100, brake: (state.brake ?? 0) / 100};
    const shifting = previous && now.gear !== previous.gear;
    const frames = Array.from({length: 72}, (_, i) => {
      if (!shifting) return now;
      if (i < 2) return previous;
      const down = now.gear > 0 && now.gear < previous.gear;
      const t = (i - 2) / 60;
      if (down && t < .16) return {...now, hz: Math.min(profile.reference, hz * 1.13), load: 1};
      if (!down && t < profile.cut) return {...now, hz: Math.min(previous.hz, hz * .92), load: .1};
      return now;
    });
    return {profile, frames, fps: 60};
  }
  function gridFilter(input, rate) {
    let low = 0;
    // Stationary launch has less engine energy under the cue than the
    // full-load driving excerpt. Keep this trim off the HUD channel.
    if (input.clip?.cues) {
      const end = input.clip.cornerAt == null ? Infinity : input.clip.cornerAt / input.fps;
      const start = input.clip.cues[3][0] / input.fps;
      // The grid recording has less upper exhaust buzz than the moving car.
      // Open the filter as the last pulse becomes a sustained note.
      // Blend the launch and driving levels over one second, without
      // crossfading two engines or attenuating the shared audio bus.
      return (sample, i) => {
        const p = clamp(i / rate - end + .5, 0, 1);
        const release = clamp((i / rate - start) / .75, 0, 1);
        const grid = 1 - release * release * (3 - 2 * release);
        low += .055 * (sample - low);
        const filtered = sample + grid * (low - sample);
        return filtered * (.68 + .32 * p * p * (3 - 2 * p)) * (1 - .16 * grid);
      };
    }
    return x => x;
  }

  function render(input) {
    const motor = Powertrain.render(input);
    const filter = gridFilter(input, motor.rate);
    for (let i = 0; i < motor.engine.length; i++) motor.engine[i] = filter(motor.engine[i], i);
    const sound = {...motor, tires: TireFriction.render(input, motor.rate)};
    if (input.clip?.cues) sound.hud = HudSound.render(input.clip, motor.rate, motor.engine.length);
    return sound;
  }

  // Carry every filter, oscillator, RNG and outstanding gear transient across
  // calls. The caller supplies one frame of look-ahead, as in the offline mix.
  function stream(clip, fps = 60, profile = profiles.autumn) {
    const {rate} = Powertrain;
    const filter = gridFilter({clip, fps}, rate);
    const tires = TireFriction.frameWriter(profile, fps, rate);
    const hud = clip?.cues && HudSound.render(clip, rate, Math.ceil((clip.cues.at(-1)[0] / clip.fps + 2) * rate));
    const pending = new Float32Array(rate);
    let write, previous, f = 0;
    return (a, b = a) => {
      write ??= Powertrain.frameWriter(profile, fps, a);
      const start = Math.round(f * rate / fps);
      const n = Math.round((f + 1) * rate / fps) - start;
      const engine = new Float32Array(n), left = new Float32Array(n), right = new Float32Array(n);
      write(a, b, previous?.gear ?? a.gear, f, engine, pending, start);
      tires(a, previous, f, left, right, start);
      for (let j = 0; j < n; j++) engine[j] = filter(engine[j], start + j);
      const shifts = pending.slice(0, n);
      pending.copyWithin(0, n);
      pending.fill(0, pending.length - n);
      f++;
      previous = a;
      return {engine, shifts, tires: [left, right], hud: hud?.map(c => c.subarray(start, start + n)), rate};
    };
  }
  return {key, trace, audition, render, stream, roadProfile: profiles.autumn};
})();
