// Intervals when the front third of the hood is shaded. Each crossing is
// mapped to distance so the road, paint and rear view sample the same light.
const BodyLight = (() => {
  const spans = [
    [484,488], [778,785,1], [836,842,1], [862,865,1], [877,880,1],
    [1237,1461,2], [1666,1673,1], [1677,1689,1], [1724,1768,1],
    [1784,1790,1], [2109,2121], [2244,2254], [2339,2353,1],
    [2357,2366,1], [2376,2384,1], [3493,3496], [3597,3599],
    [3806,3813,1], [3860,3866,1], [3886,3889,1], [3899,3903,1],
    [4244,4449,2], [4643,4648,1], [4653,4666,1], [4699,4738,1],
    [5083,5099], [5249,5260],
    // Estimated from the other pass through the zoomed and edited sections.
    [5340,5354,1], [5358,5367,1], [5377,5385,1], [6489,6492], [6589,6591]
  ];
  const clamp = x => Math.min(1, Math.max(0,x));

  function build(frames) {
    return spans.map(([start,end,type=0]) => {
      const from = frames[start].s + 1.38, to = frames[end].s + 1.38;
      // Unlike the elevated bonnet, the pavement receives the gantry
      // shadow just beyond the double line, in the same place every lap.
      const crossing = Math.round(from/1240)*1240;
      const gantry = Math.abs(from-crossing)<1;
      return {from,to,type,roadFrom:gantry ? crossing+.82 : from,
        roadTo:gantry ? crossing+1.95 : to};
    });
  }

  function pose(state) {
    const {s, pitch, turn, bump} = state;
    // Rigid bonnet camera. Most of the suspension travel is in the road
    // projection. Leave only subpixel mount movement relative to the HUD.
    const running = clamp((s-DrivePath.grid)/20);
    const roll = Math.sin(turn) * running;
    return {
      x: -.42 * roll,
      y: Math.max(-.95,Math.min(.95,.17*bump + .034*pitch - .53*roll)),
      angle: .00078*roll + .00015*bump
    };
  }

  function at(state, zones) {
    const {s,yaw} = state;
    const nearby = zones.filter(z => z.from < s+2.6 && z.to > s-.5);
    const shade = nearby.find(z => z.type===2);
    const recovery = shade ? clamp((s-shade.from)/(shade.to-shade.from)) ** 2 : 0;
    return {
      nearby, recovery, s, deep: Boolean(shade),
      lateral: Math.cos(yaw+.1),
      sunlight: Math.cos(yaw+.92),
      glint: Math.sin(yaw+.92)
    };
  }
  return {at, build, pose};
})();
