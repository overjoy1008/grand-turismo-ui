// The HUD's rev ribbon shows only the top of the range. These are the
// prominent engine-related bands in the recordings, not shaft RPM or samples.
const drivingSound = (() => {
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const profiles = {
    // Broad adjustments to the engine bands. Leave room for the other cars
    // and speech in the recordings, particularly at Autumn Ring.
    autumn: {reference: 333, ratios: [0, 7.60, 5.02], response: .074, cut: .48, voice: "road",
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
    if (clip?.cornerAt) return "opening";
    if (clip.cues) return "launch";
    if (clip.dial) return "dial";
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

  function trace(clip) {
    const id = key(clip);
    if (!id) return null;
    const profile = profiles[clip?.cues ? "autumn" : id];
    const fps = clip?.fps ?? 60;
    const frames = [];
    if (clip?.cues) {
      for (let f = 0; f < autumnLead; f++) {
        const {mph, hz, brake, steer} = launchReading(f);
        frames.push({hz, gear: 1, load: 1, kmh: mph * 1.609344, brake: brake / 100, steer: steer / 100});
      }
      // Join the measurements before synthesis so phase, filters, tire
      // noise and the shift detector all run uninterrupted through F390.
      if (clip.cornerAt) frames.push(...trace(null).frames);
      return {frames, profile, fps, clip};
    }
    for (let f = 0; f < (clip?.count ?? 780); f++) {
      if (clip?.dial) {
        frames.push(dialFrame(clip.dial, f));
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
    const profile = profiles[id === "launch" || id === "opening" ? "autumn" : id];
    const ratio = profile.ratios?.[state.gear] ?? (12 / (1 + state.gear * .56));
    // Monza's dial-only view has no speed input to use below the ribbon.
    const threshold = profile.reference * .85;
    const base = id === "dial" ? Math.min(previous?.hz ?? threshold, threshold) :
      state.gear <= 0 ? 55 : clamp(state.speed * ratio, 60, threshold);
    const hz = state.ribbon ? profile.reference * (.85 + .14 * state.ribbon / 100) : base;
    const kmh = id === "dial" ? undefined : state.speed * (id === "pad" ? 1 : 1.609344);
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
  function render(input) {
    const motor = Powertrain.render(input);
    // Stationary launch has less engine energy under the cue than the
    // full-load driving excerpt. Keep this trim off the HUD channel.
    if (input.clip?.cues) {
      const end = input.clip.cornerAt == null ? Infinity : input.clip.cornerAt / input.fps;
      // Blend the launch and driving levels over one second, without
      // crossfading two engines or attenuating the shared audio bus.
      for (let i = 0; i < motor.engine.length; i++) {
        const p = clamp(i / motor.rate - end + .5, 0, 1);
        motor.engine[i] *= .68 + .32 * p * p * (3 - 2 * p);
      }
    }
    const sound = {...motor, tires: TireFriction.render(input, motor.rate)};
    if (input.clip?.cues) sound.hud = HudSound.render(input.clip, motor.rate, motor.engine.length);
    return sound;
  }

  return {key, trace, audition, render};
})();
