// Deterministic pressure pulses and mechanical transients. Both channels are
// generated from HUD data. No source audio, remote files or codecs are used.
const Powertrain = (() => {
  const rate = 32000;
  const tau = Math.PI * 2;
  const N = 8192;
  const sin = Float32Array.from({length: N}, (_, i) => Math.sin(i * tau / N));
  const wave = phase => sin[(phase * N) & (N - 1)];
  const saturate = x => x / (1 + Math.abs(x));
  const smooth = seconds => 1 - Math.exp(-1 / (rate * seconds));

  function noiseSource(seed) {
    return () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return seed / 2147483648;
    };
  }

  // Resonance stays fixed in Hz while the firing rate moves through it.
  function resonator(hz, q) {
    const w = tau * hz / rate;
    const alpha = Math.sin(w) / (2 * q);
    const b = alpha / (1 + alpha);
    const a1 = 2 * Math.cos(w) / (1 + alpha);
    const a2 = (1 - alpha) / (1 + alpha);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    return x => {
      const y = b * (x - x2) + a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      return y;
    };
  }

  // Gain in dB at the centre of each fixed resonance.
  function equalizer(hz, q, db) {
    if (!db) return x => x;
    const filter = resonator(hz, q);
    const gain = 10 ** (db / 20) - 1;
    return x => x + gain * filter(x);
  }

  // Unequal exhaust runners make each group of firing pulses slightly
  // different. The two tables let the intake open under load without a
  // discontinuity or a pitch change at the pedal's red (cut) portion.
  function pressure(open) {
    const table = new Float32Array(N);
    const balance = [1, .78, .93, .71, 1.05, .83];
    for (let i = 0; i < N; i++) {
      const p = 6 * i / N;
      const cycle = Math.floor(p);
      let sample = 0;
      for (let h = 1; h <= (open ? 22 : 10); h++) {
        const weight = h === 1 ? 1 : (open ? 1.28 : .65) / h ** (open ? 1.06 : 1.4);
        sample += weight * Math.sin(tau * p * h + .19 * h + .31 * Math.sin(h * 1.27));
      }
      table[i] = balance[cycle] * sample + .51 * Math.sin(Math.PI * p + .9) +
        .54 * Math.sin(3 * Math.PI * p + .4) + .29 * Math.sin(tau * p / 3 + .77) +
        .16 * Math.sin(tau * p / 6 - .32);
    }
    return table;
  }

  const opened = pressure(true);
  const closed = pressure(false);

  function createMotor(profile, initial) {
    const race = profile.voice === "race";
    const rand = noiseSource(0x5750342);
    const pipe = resonator(race ? 535 : 445, 2.5);
    const body = resonator(race ? 184 : 142, 2.1);
    const intake = resonator(race ? 1150 : 905, 1.7);
    const rasp = resonator(race ? 2620 : 1950, 1.3);
    const hiss = resonator(4200, 1.25);
    const rumble = resonator(78, 1.3);
    const {tone} = profile;
    const bass = equalizer(100, 2.1, tone.bass);
    const mid = equalizer(545, 1.5, tone.mid);
    const presence = equalizer(2550, .68, tone.presence);
    const follow = smooth(profile.response);
    const open = smooth(.017), shut = smooth(.011);
    const delay = new Float32Array(1024);
    let phase = 0, shaft = 0, rotor = 0, rough = 0, fluctuation = 0, pulse = 1;
    let cycle = 0;
    let hz = initial.hz, load = initial.load, damping = 0, muffled = 0;
    return (a, b, start, end, engine, origin = 0) => {
      const pitchStep = (b.hz - a.hz) / (end - start);
      // A measured pitch curve already includes the engine's response.
      // Interpolate between readings without filtering the shift a second time.
      const response = a.measuredPitch ? 1 : follow;
      const gasStep = (b.load - a.load) / (end - start);
      // A short reduction in firing energy can occur with the pedal down.
      // Keep the mechanical noise, rotating phase and exhaust decay alive.
      const firing = a.combustion ?? 1;
      const firingStep = ((b.combustion ?? 1) - firing) / (end - start);
      const mesh = 3.2 + .46 * Math.max(0, a.gear);
      for (let i = start; i < end; i++) {
        const gas = a.load + gasStep * (i - start);
        load += (gas - load) * (gas > load ? open : shut);
        hz += (a.hz + pitchStep * (i - start) - hz) * response;
        const air = rand();
        rough += .047 * (air - rough);
        fluctuation += .002 * (rand() - fluctuation);
        const pitch = hz * (1 + .012 * rough + .105 * fluctuation +
          .0028 * wave(rotor) + .0017 * wave(rotor * 1.61));
        const last = phase;
        phase += pitch / rate;
        if ((phase | 0) !== (last | 0)) pulse = .98 + rand() * (.12 + .08 * (1 - load));
        if (phase >= 6) phase -= 6;
        rotor += 13 / rate;
        shaft += pitch * mesh / rate;
        const index = (phase * (N / 6)) | 0;
        let charge = closed[index] + (opened[index] - closed[index]) * load;
        if (profile.orders) {
          // Phase is continuous across gear changes. The 1.5 order needs a
          // full two-revolution cycle, independent of the pressure wavetable.
          cycle = (cycle + pitch / (4*rate)) % 1;
          const [one,half,two,three,four,six] = profile.orders;
          const harmonics = one*wave(2*cycle)+half*wave(3*cycle)+two*wave(4*cycle)+
            three*wave(6*cycle)+four*wave(8*cycle)+six*wave(12*cycle);
          charge = .32*charge + (1.12 + .38*load)*harmonics;
        }
        const energy = firing + firingStep * (i - start);
        const exhaust = charge * pulse * energy + rough * .52 + air * (.03 + .035 * load);
        const resonance = body(exhaust) * .72 + pipe(exhaust) * .46;
        const induction = intake(exhaust + air * .64) * .58 + rasp(exhaust + air * .45) * .30;
        const drive = .46 + load * .54;
        const gasNoise = (.052 + load * .09) * hiss(air) + (.67 + .5 * (1 - energy)) * rumble(air);
        const gears = wave(shaft) * (race ? .078 : .031) * (.55 + load * .45);
        const direct = (exhaust * .57 + resonance + induction * (.42 + .68 * load)) * drive;
        const reflection = delay[(i - 117) & 1023] * .31 - delay[(i - 273) & 1023] * .17;
        damping += .48 * (direct + reflection - damping);
        delay[i & 1023] = damping;
        const mix = .58 * saturate((direct + .6 * reflection) * .94) + gears + gasNoise * .72;
        muffled += tone.rolloff * (presence(mid(bass(mix))) - muffled);
        engine[i - origin] = muffled * .87 * tone.trim;
      }
    };
  }

  // Release, dog engagement and take-up are independent of the tachometer
  // flash. The short high-frequency peak follows the number by 55–85 ms in
  // the three Tsukuba downshifts. Keep the road car's longer cut separate.
  function engagement(track, at, strength, down, seed, origin) {
    const random = noiseSource(seed);
    const bite = resonator(down ? 3160 : 2310, 2.25);
    const box = resonator(down ? 730 : 550, 3.25);
    const shell = resonator(182, 2.1);
    const offset = Math.round(at * rate) - origin;
    const length = Math.min(track.length - offset, Math.floor(.24 * rate));
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const attack = 1 - Math.exp(-t * 1700);
      const noise = random();
      const click = (bite(noise) * .72 + box(noise) * 1.1 + noise * .23) * Math.exp(-t * 113);
      const knock = shell(noise) * 1.85 + .36 * wave(t * (116 - 154 * t)) +
        .15 * wave(t * (211 - 380 * t));
      const thunk = knock * Math.exp(-t * 33);
      track[offset + i] += strength * attack * (click + thunk);
    }
  }

  function frameWriter(profile, fps, initial) {
    const motor = createMotor(profile, initial);
    return (a, b, old, f, engine, shifts, origin = 0) => {
      motor(a, b, Math.round(rate * f / fps), Math.round(rate * (f + 1) / fps), engine, origin);
      const {gear} = a;
      if (gear === old) return;
      const at = f / fps;
      const down = gear < old && gear > 0;
      const bite = down ? (gear === 3 ? .051 : gear === 2 ? .071 : .077) :
        profile.voice === "race" ? .05 : .084;
      engagement(shifts, at, .105, false, 7919 + f, origin);
      const strength = down ? (gear >= 3 ? .24 : gear === 2 ? .48 : .72) : .38;
      engagement(shifts, at + bite, strength, down, 6361 * f, origin);
      if (!down) engagement(shifts, at + profile.cut, .22, false, 8111 * f, origin);
    };
  }

  function render({frames, fps, profile}) {
    const length = Math.round(frames.length * rate / fps);
    const engine = new Float32Array(length), shifts = new Float32Array(length);
    const write = frameWriter(profile, fps, frames[0]);
    for (let f = 0; f < frames.length; f++) {
      write(frames[f], frames[f+1] ?? frames[f], (frames[f-1] ?? frames[f]).gear, f, engine, shifts);
    }
    return {engine, shifts, rate};
  }

  return {render, frameWriter, rate};
})();
