// Two independent contact sounds with a little acoustic crossfeed. The HUD
// has no wheel telemetry, so these are estimates of scrub, not slip angles.
const TireFriction = (() => {
  const limit = x => Math.max(0, Math.min(1, x));
  const follow = (from, to, seconds, dt) => from + (to - from) * (1 - Math.exp(-dt / seconds));

  // Use a moving resonance excited by random surface impacts. Compensate
  // for bandwidth changes so opening up the sound doesn't raise its level.
  function resonance(rate) {
    let y1 = 0, y2 = 0, a = 0, b = 0, gain = 0;
    return {
      tune(hz, width) {
        const w = 2 * Math.PI * hz / rate;
        const r = Math.exp(-Math.PI * width / rate);
        a = 2 * r * Math.cos(w);
        b = r * r;
        gain = Math.sin(w) * Math.sqrt(6 * (1 - b));
      },
      sample(x) {
        const y = gain * x + a * y1 - b * y2;
        y2 = y1;
        y1 = y;
        return y;
      }
    };
  }

  function contact(rate, seed) {
    const noise = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 2147483648 - 1;
    };
    const road = resonance(rate), grit = resonance(rate);
    const low = resonance(rate), high = resonance(rate), rasp = resonance(rate);
    let drift = 0, flutter = 0, texture = 0;
    return {
      tune(speed, stress, slide, pitch) {
        drift = .97 * drift + .19 * noise();
        flutter = .82 * flutter + .35 * noise();
        texture = .93 * texture + .1 * noise();
        const bend = pitch * (1 + .065 * drift + .031 * flutter);
        road.tune(175 + 100 * speed, 255);
        grit.tune(1050 + 240 * speed, 1290);
        low.tune((728 + 57 * stress) * bend, 53 + 112 * slide);
        high.tune((948 + 168 * stress) * bend, 43 + 29 * (1 - stress) + 101 * slide);
        rasp.tune(1910 * bend, 880);
      },
      sample(rolling, scrub, slide) {
        const x = noise(), y = noise();
        const surface = .78 * road.sample(x) + .29 * grit.sample(y);
        const squeal = high.sample(x) + (.30 + .58 * slide) * low.sample(y);
        const grain = (.12 + .28 * slide) * rasp.sample(y);
        return rolling * surface + scrub * (squeal + grain) * (1 + texture);
      }
    };
  }

  function frameWriter(profile, fps, rate) {
    const l = contact(rate, 4903), r = contact(rate, 62117);
    const {roll, scrub, pitch} = profile.tire;
    let stress = 0, slide = 0, rolling = 0, scrubGain = 1;
    return (frame, previous, f, left, right, origin = 0) => {
      const {kmh, steer = 0, brake = 0, load} = frame;
      // The Monza dial gives no speed or steering. Keep only a quiet,
      // steady rolling sound there. A stationary car is silent.
      const speed = kmh == null ? 1 : limit(kmh / 95);
      const moving = kmh == null ? 1 : limit(kmh / 30);
      const turn = limit((Math.abs(steer) - .09) / .91 * (.64 + .59 * speed));
      const rateOfTurn = Math.abs(steer - (previous?.steer ?? steer)) * fps;
      const correction = limit((rateOfTurn - 2) / 6) * stress;
      // Don't turn a rev-matching blip under braking or a high-speed
      // straight into the low-speed, on-throttle slide at corner exit.
      const drive = limit(1 - 3 * brake) * limit((120 - (kmh ?? 120)) / 48);
      const power = drive * (limit((load - .27) / .33) * limit((turn - .62) / .38) +
        .24 * limit((load - .68) / .2) * limit(turn / .35));
      const slip = moving * limit(power + correction);
      const demand = moving * limit(turn * (.55 + .15 * brake) + .16 * brake ** 3 +
        .47 * power + .8 * correction);
      const end = Math.round((f + 1) * rate / fps);
      const start = Math.round(f * rate / fps);
      for (let i = start; i < end; ) {
        const stop = Math.min(end, i + 64);
        const dt = (stop - i) / rate;
        // Forces build under load, then decay through steering reversal.
        slide = follow(slide, slip, slip > slide ? .10 : .22, dt);
        stress = follow(stress, demand, demand > stress ? .052 : .12, dt);
        rolling = follow(rolling, roll * Math.sqrt(speed), .06, dt);
        l.tune(speed, stress, slide, pitch);
        r.tune(speed, stress, slide, pitch);
        // A brief rise as power breaks traction, before the sustained slide.
        const onset = limit((power - slide) * 5) * limit((power - .55) * 4);
        scrubGain = follow(scrubGain, frame.scrubGain ?? 1, .04, dt);
        const gain = scrub * scrubGain * stress * (1 + .26 * onset);
        for (; i < stop; i++) {
          const a = l.sample(rolling, gain, slide);
          const b = r.sample(rolling, gain, slide);
          left[i - origin] = a + .17 * b;
          right[i - origin] = b + .17 * a;
        }
      }
    };
  }

  function render({frames, fps, profile}, rate) {
    const length = Math.round(frames.length * rate / fps);
    const left = new Float32Array(length), right = new Float32Array(length);
    const write = frameWriter(profile, fps, rate);
    for (let f = 0; f < frames.length; f++) {
      write(frames[f], frames[f-1], f, left, right);
    }
    return [left, right];
  }

  return {render, frameWriter};
})();
