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
  // All eight visible names hold their grid order until opening F393.
  [-autumnLead, "MBGFOLDA"], [3, "BMGFOLDA"], [104, "BMGFOLAD"],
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
    total: 12,
    leader: at(raceGaps.leader),
    ahead: at(raceGaps.ahead),
    behind: at(raceGaps.behind),
    // The red plate catches up one frame after the first recorded gap.
    compact: frame < 238,
    changeAge: frame - 304
  };
}

// The corner clip starts 139 ticks into lap one. At these points the displayed
// time is one 60 Hz tick ahead of the clip. End frames are exclusive.
const timerAdvance = [
  [445, 446], [448, 449], [451, 452], [454, 455], [457, 458], [460, 461],
  [463, 465], [466, 468], [469, 471], [472, 474], [475, 477], [478, 480],
  [481, 483], [484, 502], [504, 508], [509, 511], [512, 526], [528, 529],
  [530, 532], [533, 534], [536, 538], [539, 541], [542, 543], [548, 549],
  [551, 552], [554, 556], [558, 559], [561, 562], [563, 564], [567, 568]
];

// Only the dashes and punctuation blink. The index and strip stay visible.
const recordVisible = [
  ...[[0, 12], [42, 72], [102, 132], [163, 192], [223, 252], [282, 312], [342, 372]]
    .map(([start, end]) => [start - autumnLead, end - autumnLead]),
  [12, 42], [72, 101], [131, 161], [191, 221], [251, 281], [311, 341],
  [371, 401], [431, 461], [491, 521], [551, 582], [612, 642], [672, 702], [732, 762]
];

function timingSample(frame) {
  const contains = ([start, end]) => start <= frame && frame < end;
  const ticks = Math.max(0, frame + 139 + Number(timerAdvance.some(contains)));
  return {
    milliseconds: Math.floor(ticks * 1000 / 60),
    visible: recordVisible.some(contains)
  };
}
