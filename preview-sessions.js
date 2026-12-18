// Local frame numbers and source links are in references/validation.json.
// The lap list changes before the timer holds the result. Never derive one
// colour from another, or infer a penalty from a positive split.
const centerViews = ["center", "speed", "gear", "revs", "steer", "pedals"];
const timingViews = ["timer", "records"];
const raceViews = [...timingViews, "standings", "laps"];
const row = (lap, ms, tone, pit = false) => ({lap, ms, tone, pit});
const tsukubaFirst = [row(1, 54010), row(2, 52194, "session")];
const tsukubaBest = [row(1, 54010), row(2, 52194), row(3, 51644, "session")];
const northernHistory = [
  row(19, 14740), row(20, 14462), row(21, 14739), row(22, 13434), row(23, 13576),
  row(24, 12853, "personal"), row(25, 18908), row(26, 34034, "pit"), row(27, 15376, "pit", true)
];

const autumnGrid = [
  raceDrivers.G, raceDrivers.F, raceDrivers.M, raceDrivers.O, {name: "ihaterichppl", country: "CH"},
  raceDrivers.D, raceDrivers.A, {name: "Ol1ie2k_04", country: "GB"}
];
const northernGrid = [
  ["SF23 Super Fo...", "US"], ["F3500-A", "GB"], ["F1500T-A", "IT"], ["SF19 Super Fo...", "FI"],
  ["SF23 Super Fo...", "JP"], ["SF23 Super Fo...", "US"], ["SF23 Super Fo...", "FR"], ["SF19 Super Fo...", "FR"]
].map(([name, country]) => ({name, country}));

const reviewClips = {
  dial: {
    label: "몬자 · 원형 회전계 대조", views: ["revs"], fps: 60000 / 1001, count: 720,
    dial: measuredDial, start: 406,
    samples: [[302, "빨강"], [406, "색 전환"], [514, "분홍"], [546, "변속등"], [612, "변속 후"]]
  },
  tsukuba: {
    label: "쓰쿠바 · 페달 카메라", views: centerViews, fps: 30, count: 240, unit: "mph",
    inputs: measuredInputs.tsukuba, start: 60,
    samples: [[21, "4단 진입"], [47, "입력 겹침"], [53, "최대 제동"], [60, "가속 반응"], [225, "탈출"]]
  },
  pad: {
    label: "모션 패드 · 제동 안내", views: centerViews, fps: 30000 / 1001, count: 160, unit: "km/h",
    inputs: measuredInputs.pad, start: 79,
    samples: [[10, "직선"], [79, "제동 안내"], [85, "가속 해제"], [96, "권장 2단"], [152, "제동"]]
  },
  race: {
    label: "오텀 링 · 첫 랩 완료", views: raceViews, fps: 60, count: 300, start: 65,
    samples: [[29, "최속 랩"], [57, "통과 전"], [58, "2랩 진입"], [65, "기록 유지"], [239, "계측 재개"]],
    lap: 1, total: 6, crossing: 58, before: [], after: [row(1, 55770, "personal")],
    clock: 54816 + 2/3, hold: [59, 239, 55770], resume: 3030,
    blank: [[59,65], [88,95], [118,125], [148,155], [238,239]],
    dashes: [[0,11], [41,88], [118,148], [178,208], [238,268], [298,300]],
    race: {
      total: 12, position: 2, grid: [[0, autumnGrid], [101, [...autumnGrid.slice(0, 7), raceDrivers.L]]],
      leader: [[0,715], [58,557], [145,412], [232,354]],
      ahead: [[0,715], [59,557], [146,412], [233,354]],
      behind: [[0,null], [65,-112], [162,-277], [253,-345]],
      fastest: {frame: 29, driver: raceDrivers.G, ms: 55209}
    }
  },
  best: {
    label: "쓰쿠바 · 전체 베스트", views: timingViews, fps: 30, count: 180, start: 62,
    samples: [[57, "통과 전"], [58, "4랩 진입"], [59, "점멸"], [62, "기록 갱신"], [149, "계측 재개"]],
    lap: 3, crossing: 58, before: tsukubaFirst, after: tsukubaBest,
    clock: 49713, hold: [59, 149, 51644], resume: 3036, delta: -550, best: "session",
    blank: [[59,62], [73,77], [88,92], [103,107]],
    dashes: [[8,23], [38,53], [59,73], [88,103], [118,133], [148,163]]
  },
  slower: {
    label: "쓰쿠바 · 이전보다 느린 랩", views: timingViews, fps: 30, count: 180, start: 60,
    samples: [[55, "통과 전"], [56, "5랩 진입"], [57, "점멸"], [60, "+0.904초"], [147, "계측 재개"]],
    lap: 4, crossing: 56, before: tsukubaBest, after: [...tsukubaBest, row(4, 52548)],
    clock: 50686, hold: [57, 147, 52548], resume: 3038, delta: 904,
    blank: [[57,60], [71,75], [86,90], [101,105]],
    dashes: [[8,23], [38,53], [57,71], [86,101], [116,131], [146,161], [176,180]]
  },
  split: {
    label: "오텀 링 · 구간 베스트", views: timingViews, fps: 60, count: 120, start: 12,
    samples: [[0, "점멸"], [7, "구간 기록"], [9, "대시 숨김"], [39, "대시 표시"], [119, "유지"]],
    lap: 3, before: [row(1, 55770), row(2, 49863, "personal")],
    hold: [0, 120, 37355], best: "personal", delta: -815,
    blank: [[0,7], [30,37]], dashes: [[0,9], [39,69], [99,120]]
  },
  monza: {
    label: "몬자 · 빨간 기록과 유효 기록", views: timingViews, fps: 60, count: 180, start: 71,
    samples: [[0, "빨간 기록"], [61, "통과 전"], [62, "3랩 진입"], [63, "점멸"], [71, "유효 기록"]],
    lap: 2, crossing: 62, before: [row(1, 106834, "invalid")],
    after: [row(1, 106834, "invalid"), row(2, 107066, "session")],
    clock: 106050, hold: [63, 180, 107066],
    blank: [[63,69], [93,99], [123,130], [152,159]],
    dashes: [[0,14], [52,93], [123,152]]
  },
  pit: {
    label: "노던 아일 · 100랩 경기와 피트", views: raceViews, fps: 60000 / 1001, count: 300, start: 75,
    samples: [[0, "28랩"], [66, "통과 전"], [67, "29랩 진입"], [75, "+2.577초"], [249, "계측 재개"]],
    lap: 28, total: 100, crossing: 67, before: northernHistory, after: [...northernHistory, row(28, 15430)],
    clock: 14324, hold: [68, 249, 15430], resume: 3044, delta: 2577,
    blank: [[68,74], [97,104], [127,134], [157,164], [248,249]],
    dashes: [[0,11], [41,97], [127,157], [187,217], [247,277]],
    race: {
      total: 20, position: 2, grid: [[0, northernGrid]],
      leader: [[0,11743], [27,11691], [67,11565], [107,11436], [160,11495], [220,11564], [278,11586]],
      ahead: [[0,11743], [28,11691], [68,11565], [108,11436], [161,11495], [221,11564], [279,11586]],
      behind: [[0,8779], [6,8621], [47,8505], [89,8388], [121,8239], [156,7855], [192,7524], [232,7282], [273,7099]],
      fastest: {frame: 0, driver: {name: "J. Tsunoda", country: "JP"}, ms: 11438}
    }
  }
};

function heldReading(series, frame) {
  return series.findLast(([start]) => start <= frame)[1];
}

function reviewTiming(clip, frame) {
  const [start, end, result] = clip.hold;
  const holding = frame >= start && frame < end;
  const crossed = clip.crossing != null && frame >= clip.crossing;
  const contains = ([from, to]) => frame >= from && frame < to;
  // The recording can be 59.94 fps while the game clock still ticks at 60 Hz.
  const tick = clip.fps === 30 ? 1000 / 30 : 1000 / 60;
  const clock = holding ? result : frame < start ? clip.clock + tick * frame : clip.resume + tick * (frame - end);
  return {
    lap: clip.lap + Number(crossed),
    history: crossed ? clip.after : clip.before,
    milliseconds: Math.floor(clock + 1e-6),
    blank: clip.blank.some(contains), visible: clip.dashes.some(contains),
    delta: holding ? clip.delta : undefined, best: holding ? clip.best : undefined
  };
}

function reviewRace({race}, frame) {
  return {
    position: race.position, total: race.total, entries: heldReading(race.grid, frame),
    leader: heldReading(race.leader, frame), ahead: heldReading(race.ahead, frame),
    behind: heldReading(race.behind, frame), changeAge: -1,
    fastest: frame >= race.fastest.frame ? race.fastest : null
  };
}
