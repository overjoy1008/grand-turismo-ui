// Procedural race-start chimes. The partials and decay describe spectral
// bands observed in three mixed recordings, not sampled audio. All times
// below are relative to the first visible frame of each cue.
const HudSound = (() => {
  // Frequency, centre amplitude, stereo spread, detuning in Hz.
  const count = [[307, .042, .36, 2.3], [615, .031, .24, 3.2], [918, .024, .94, 5.5],
    [1404, .052, .84, 10.8], [1522, .036, .88, 9.6]];
  const start = [[614, .057, .33, 3.2], [1222, .009, .4, 6.2], [1833, .023, .59, 8.5],
    [2823, .0168, .85, -14.6], [3041, .034, .53, 20.8]];
  // An early, soft attack followed by a brighter body. The strong part of
  // START sustains for about twice as long. Decay continues past the ring.
  const low = [[0, 0], [.095, 0], [.135, .17], [.205, .19], [.238, 1.05], [.285, .77],
    [.36, .78], [.44, .46], [.505, .385], [.55, .16], [.65, .114], [.75, .068], [.96, 0]];
  const high = [[0, 0], [.09, 0], [.15, .19], [.18, .53], [.31, 1.025], [.44, .79],
    [.61, .82], [.69, .68], [.78, .342], [.95, .105], [1.15, .055], [1.37, 0]];

  function render(clip, rate, length) {
    const left = new Float32Array(length), right = new Float32Array(length);
    for (const [frame, , label] of clip.cues) {
      const go = label === "START";
      const notes = go ? start : count;
      const envelope = go ? high : low;
      const offset = Math.round(frame * rate / clip.fps);
      const size = Math.min(length - offset, Math.ceil(envelope.at(-1)[0] * rate));
      let section = 1;
      for (let i = 0; i < size; i++) {
        const t = i / rate;
        while (t > envelope[section][0]) section++;
        const [a, from] = envelope[section - 1], [b, to] = envelope[section];
        // The beating is clearest in the sustained part of each chime.
        const flutter = Math.sin(Math.PI * (go ? 9.5 : 11.4) * (t - (go ? .31 : .24)));
        const depth = Math.max(0, Math.min(1, (t - .18) * 17, ((go ? .78 : .53) - t) * 12));
        const gain = (from + (to - from) * (t - a) / (b - a)) * (1 - (go ? .37 : .68) * depth * flutter * flutter);
        if (!gain) continue;
        let mid = 0, side = 0;
        for (const [hz, level, spread, detune] of notes) {
          const phase = 2 * Math.PI * hz * t;
          const beat = 2 * Math.PI * detune * (t - (go ? .31 : .24));
          mid += level * (Math.sin(phase) + .24 * Math.sin(phase - beat));
          side += level * spread * (Math.sin(phase + beat) + .3 * Math.sin(phase - beat));
        }
        left[offset + i] += (mid + side) * gain;
        right[offset + i] += (mid - side) * gain;
      }
    }
    return [left, right];
  }
  return {render};
})();
