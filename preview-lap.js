// The full run uses absolute 60 Hz frames from the beginning of the countdown.
// F1170 follows the final sample of the short opening. Keep the original
// sequence intact so its controls, timing links and sound remain reproducible.
const firstLap = (() => {
  const data = firstLapTrace;
  const start = data.speed[0][0];
  const inputs = Object.fromEntries(
    ["steer", "brake", "brakeRed", "throttle", "throttleRed", "revs"].map(name =>
      [name, expandTrace(data[name], name === "steer" ? 10 : 1)])
  );

  // Moving out of another driver's blind spot can remove the entire
  // warning at once. Positive numbers are on the right, negative on the left.
  const proximity = [
    [1170, 1], [1240, 2], [1276, 3], [1323, 2], [1354, 1], [1381, 0],
    [1415, 2], [1426, 3], [1464, 0], [1473, 2], [1502, 3], [1647, 2], [1696, 0],
    [1733, 2], [1879, 1], [1916, 2], [1963, 3], [2012, 2], [2091, 3], [2179, 2],
    [2259, 1], [2484, 2], [2507, 3], [2591, 0], [3469, -1], [3484, -2], [3611, 0]
  ];

  function read(frame) {
    const levels = {};
    for (const name in inputs) levels[name] = inputs[name][frame];
    for (const name of ["brake", "throttle"]) {
      levels[name + "Red"] = Math.min(levels[name], levels[name + "Red"]);
    }
    const side = heldReading(proximity, frame);
    return {
      ...levels, mph: heldReading(data.speed, frame), gear: heldReading(data.gear, frame),
      distance: heldReading(data.distance, frame), off: isFrameIn(data.shiftOff, frame),
      abs: isFrameIn(data.abs, frame), side: side > 0 ? "right" : side < 0 ? "left" : "none",
      strength: Math.abs(side)
    };
  }

  const drivers = {...raceDrivers, I: autumnGrid[4], K: autumnGrid[7], S: {name: "MajaFiesta", country: "SE"}};
  const entry = raceSample(start - autumnLead - 1);
  const field = [[start, entry]];
  let previous = entry;
  for (const [frame, order] of data.order) {
    const position = order.indexOf("F") + 1;
    const gain = position < previous.position ? frame : position === previous.position ? previous.gain : null;
    previous = {position, gain, entries: Array.from(order, id => drivers[id])};
    field.push([frame, previous]);
  }

  function race(frame) {
    const {position, entries, gain} = heldReading(field, frame);
    const gap = name => frame < data[name][0][0] ? entry[name] : heldReading(data[name], frame);
    const fastest = reviewClips.race.race.fastest;
    return {
      position, entries, total: 12, changeAge: gain == null ? -1 : frame - gain,
      leader: gap("leader"), ahead: gap("ahead"), behind: gap("behind"),
      fastest: frame >= 3540 + fastest.frame ? fastest : null
    };
  }

  function timing(frame) {
    // The last 1.4 seconds overlap the existing finish-line sample at 4:01.
    if (frame >= 3540) return reviewTiming(reviewClips.race, frame - 3540);
    const ticks = frame - startCues[3][0] + 1 + Number(isFrameIn(data.advance, frame));
    let milliseconds = Math.floor(ticks * 1000 / 60);
    if (frame >= 1645 && frame < 1825) milliseconds = 23203;
    if (frame >= 2893 && frame < 3074) milliseconds = 44021;
    return {lap: 1, milliseconds, blank: isFrameIn(data.blank, frame), visible: isFrameIn(data.dashes, frame)};
  }

  return {start, read, race, timing};
})();
