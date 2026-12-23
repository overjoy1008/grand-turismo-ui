// A local road model for the preview. Distances are metres from the timing
// line. These are fitted tangents, not the map's schematic x/y coordinates.
const DrivePath = (() => {
  const length = 1240;
  // Distance fitted to both timing stripes at F410..470. Keep the two
  // measured lap crossings fixed when rescaling the standing start.
  const grid = -36.1;
  const headings = [
    [0,0],[95,0],[121,3],[143,12],[158,30],[175,76],[190,121],[208,145],
    [244,158],[272,160],[305,151],[347,127],[370,96],[390,61],[423,31],
    [452,45],[495,78],[525,103],[561,141],[594,161],[650,160],[681,167],
    [724,196],[770,231],[811,270],[848,313],[878,300],[932,250],[970,232],
    [1000,240],[1040,265],[1100,316],[1148,351],[1180,360],[1240,360]
  ];
  function angle(s) {
    const lap = Math.floor(s / length);
    const d = s - lap * length;
    const i = headings.findIndex(([x]) => x > d);
    const [x, a] = headings[i - 1], [y, b] = headings[i];
    return (360 * lap + a + (b - a) * (d - x) / (y - x)) * Math.PI / 180;
  }
  const wrap = s => (s % length + length) % length;
  // Smooth the tangent before integrating so the view turns continuously.
  const table = Array.from({length}, (_, i) => {
    let sum = 0;
    for (let offset = -10; offset <= 10; offset++) sum += angle(i + offset);
    return sum / 21;
  });
  function heading(s) {
    const n = Math.floor(s);
    const at = i => table[wrap(i)] + Math.floor(i / length) * 2 * Math.PI;
    return at(n) + (s - n) * (at(n + 1) - at(n));
  }

  // Side-of-road cues from the bonnet view. Blend back into the inferred
  // line between sightings. The second lap takes a different line.
  const edges = [
    [165,0],[210,-3.7],[266,0],[340,-2.6],[400,0],
    [445,0],[494,-4.7],[537,3.6],[590,-5.25],[633,-4.8],
    [688,-2.7],[718,2.8],[780,0],
    [1390,0],[1450,-3.5],[1515,0],[1580,-2.4],[1660,0],
    [1740,-2.6],[1786,3.3],[1838,-5.1],[1899,-4.2],[1950,0]
  ];
  function line(s, base) {
    const i = edges.findIndex(([at]) => at > s);
    if (i<=0) return base;
    const [a, left] = edges[i-1], [b, right] = edges[i];
    const w = .5-.5*Math.cos(Math.PI*(s-a)/(b-a));
    return (left || base)*(1-w) + (right || base)*w;
  }

  function timeline(frames, firstFinish, secondFinish) {
    const distances = new Float64Array(frames.length);
    for (let i = 1; i < frames.length; i++) {
      distances[i] = distances[i-1] + (frames[i-1].kmh + frames[i].kmh) / 432;
    }
    return frames.map(({kmh, steer, brake, load}, frame) => {
      // Keep the same gantry at both measured crossings despite rounded mph.
      const s = frame <= firstFinish
        ? distances[frame] / distances[firstFinish] * (length - grid) + grid
        : length + (distances[frame] - distances[firstFinish]) * length /
          (distances[secondFinish] - distances[firstFinish]);
      const turn = heading(s + 12) - heading(s - 12);
      const motion = Math.min(1, kmh / 60);
      const base = 2.45 * Math.exp(-Math.max(0, s - grid) / 76) +
        2.4 * Math.sin(turn) - 1.5 * (heading(s + 48) - heading(s + 28));
      const offset = line(s,base);
      const slope = (line(s+6,base)-line(s-6,base))/12;
      const yaw = heading(s) + (.055 * steer + Math.atan(slope)) * motion;
      const bump = motion * (Math.sin(s * 2) + Math.sin(s * 3.4) * .4);
      return {s, yaw, frame, kmh, offset, turn, bump, pitch: motion * (brake * 12 - load * 4)};
    });
  }

  // Integrate in camera space. Only the visible arc is needed, so tiny
  // closure errors in the measured headings never accumulate between laps.
  function sections({s, yaw, offset, rear=false}) {
    const result = [];
    let x = -offset, z = 0, from = s;
    // The reflected view keeps lateral offsets and reverses longitudinal
    // distance. Carry signed stations across the finish in both directions.
    const direction=rear?-1:1;
    const first=(rear?Math.ceil(s/4):Math.floor(s/4))*4;
    for (let d=first; direction*(d-s)<(rear?164:260); d+=direction*4) {
      const a = heading((from + d) * .5) - yaw;
      x += Math.sin(a) * (d - from);
      z += direction * Math.cos(a) * (d - from);
      from = d;
      const h = heading(d) - yaw;
      if (Math.abs(h) > Math.PI * .53) break;
      result.push({x, z, sin: direction*Math.sin(h), cos: Math.cos(h), d: wrap(d), station:d});
    }
    return result;
  }
  const isPit = d => d >= 1152 || d < 104;
  return {timeline, sections, heading, isPit, grid};
})();
