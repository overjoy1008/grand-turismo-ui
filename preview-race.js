// The clip shows the top eight of twelve entries. Changes are indexed by
// the first visible video frame, including the swap just after the start.
const raceDrivers = {
  B: {name: "brentnall75", country: "GB"},
  M: {name: "MeX0235", country: "CH"},
  G: {name: "gurski91", country: "PL"},
  F: {name: "F4H_Super_GT", country: "GB"},
  O: {name: "GrollyOlly", country: "GB"},
  L: {name: "lukerandall61607", country: "GB"},
  A: {name: "AvengedgamerRob", country: "GB"},
  D: {name: "DarkAvengern3w", country: "GB"}
};

const raceOrder = [
  [0,   "MBGFOLDA"], [3,   "BMGFOLDA"], [104, "BMGFOLAD"],
  [206, "BGMFOLAD"], [234, "BGMFLOAD"], [263, "BGMFLAOD"],
  [299, "BGMFLADO"], [304, "BGFMLADO"], [338, "BGFMALDO"],
  [412, "BGFMADLO"], [498, "BGFMALDO"], [694, "BGFMLADO"],
  [701, "BGFMLAOD"]
].map(([frame, order]) => ({
  frame,
  entries: Array.from(order, id => raceDrivers[id]),
  position: order.indexOf("F") + 1
}));

// Each time column updates independently. Keep integer milliseconds and
// leave unknown readings empty, even when another column has a valid time.
const raceGaps = {
  leader: [[237, 951], [350, 746], [466, 873], [640, 468]],
  ahead: [[238, 285], [304, 338], [351, 339], [467, 434], [641, 407]],
  behind: [[359, -138], [486, -315], [659, -299]]
};

function raceSample(frame) {
  const order = raceOrder.findLast(change => change.frame <= frame);
  const at = series => series.findLast(([start]) => start <= frame)?.[1] ?? null;
  return {
    entries: order.entries,
    position: order.position,
    leader: at(raceGaps.leader),
    ahead: at(raceGaps.ahead),
    behind: at(raceGaps.behind),
    // The red plate catches up one frame after the first recorded gap.
    compact: frame < 238,
    changeAge: frame - 304
  };
}
