// Local frame numbers and source links are in references/validation.json.
// The lap list changes before the timer holds the result. Never derive one
// colour from another, or infer a penalty from a positive split.
const centerViews = ["center", "speed", "gear", "revs", "steer", "pedals", "lights"];
const bumperViews = [...centerViews.filter(v=>v!=="lights"), "mfd"];
const timingViews = ["timer", "records"];
const raceViews = [...timingViews, "standings", "laps"];
const row = (lap, ms, tone, pit = false) => ({lap, ms, tone, pit});
const tsukubaFirst = [row(1, 54010), row(2, 52194, "session")];
const tsukubaBest = [row(1, 54010), row(2, 52194), row(3, 51644, "session")];
const kartLaps = [
  row(1, 22234), row(2, 19377), row(3, 19436), row(4, 19328, "session"),
  row(5, 19917), row(6, 20475), row(7, 21026), row(8, 21094)
];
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

// These are the only ranks visible in the 20-car start. Missing positions
// must not be filled with drivers from an unrelated section of the race.
const startField = [
  {name: "SF19 Super Fo...", country: "FR"}, {name: "RA272 ’65", country: "DK"}, northernGrid[0],
  ...Array(12).fill(null),
  {name: "SF19 Super Fo...", country: "IT"}, {name: "F1500T-A", country: "FR"}, northernGrid[1],
  {name: "RA272 ’65", country: "JP"}, {name: "RA272 ’65", country: "IT"}
];
function exchange(field, rank) {
  const result = field.slice();
  [result[rank - 1], result[rank]] = [field[rank], field[rank - 1]];
  return result;
}
const start19 = exchange(startField, 18);
const start19Swap = exchange(start19, 2);
const finalGrid = [
  {name: "Shinji_Hachiroku", country: "NL"}, {name: "YoYopago_", country: "FR"},
  {name: "OWLs_Kyptso", country: "BE"}, autumnGrid[7], raceDrivers.D, raceDrivers.F,
  {name: "Colonel_Burger33", country: "GB"}, {name: "GroveStreetRacer", country: "GB"}
];
const leadingGrid = [
  northernGrid[1], northernGrid[0], northernGrid[7], northernGrid[3],
  {name: "F1500T-A", country: "JP"}, northernGrid[4], northernGrid[2], northernGrid[5]
];
const northernFastest = {frame: 0, driver: {name: "J. Tsunoda", country: "JP"}, ms: 11438};
const vehicleViews = ["left", "tires", "fuel", "lights"];

// First visible frame and exclusive end. There is a one-frame gap between
// cues. The 60 fps recording starts at 3:02.000 in the source.
const startCues = [[73, 132, "3"], [133, 192, "2"], [193, 251, "1"], [252, 311, "START"]];
const launchSpeeds = [0, 260, 266, 274, 280, 286, 292, 298, 304, 310, 315, 321,
  326, 331, 336, 342, 347, 352, 357, 362, 367, 372, 377, 382, 387];
// The 490–550 Hz partial rises and recedes on a roughly 16.4-frame cycle.
// Use its clearest peaks late in the countdown to fill the masked earlier
// cycles. This is an estimate of the audible band, not crankshaft telemetry.
const launchBursts = [-2, 14, 31, 47, 63, 80, 96, 112, 129, 145, 161, 178, 195, 211, 228, 244];
// Frame relative to peak, engine band in Hz, combustion strength.
const burstShape = [[-8, 345, .11], [-6, 339, .16], [-4, 336, .29], [-2, 340, .72],
  [0, 347, 1], [1, 353, .90], [2, 358, .65], [3, 360, .35], [5, 357, .12], [7, 348, .08], [8, 345, .11]];
// The final cut gives way to sustained acceleration rather than another pulse.
const launchPitch = [[252, 344], [260, 347], [270, 341], [280, 331],
  [290, 324], [300, 317], [310, 307], [320, 296], [330, 287], [340, 279],
  [350, 267], [360, 255], [370, 244], [378, 233], [389, 222]];
const launchRevs = [[0, 100], [273, 100], [274, 94], [276, 92], [278, 88], [280, 86],
  [281, 83], [282, 82], [283, 79], [284, 78], [286, 74], [287, 71], [288, 71], [289, 68],
  [291, 66], [292, 63], [293, 62], [314, 20], [315, 17], [321, 5], [322, 2], [323, 0]];
// Lit height in the 84 px throttle slot. Ignore isolated one-pixel changes
// along the top edge when the background moves behind the white fill.
const launchThrottle = [[0, 77], [2, 76], [3, 75], [11, 76], [13, 77], [18, 78], [19, 79],
  [21, 80], [23, 81], [25, 82], [26, 83], [27, 84], [82, 83], [83, 82], [85, 81],
  [86, 80], [88, 79], [90, 78], [92, 77], [94, 78], [95, 79], [98, 80], [99, 81],
  [100, 83], [109, 84], [114, 83], [119, 84], [136, 83], [140, 84], [170, 83], [190, 84]];
const launchBrake = [[0, 12], [1, 11], [3, 9], [7, 7], [10, 5], [17, 4], [21, 2], [25, 0]];
const launchSteer = [[0, 3.5], [20, 4.3], [33, 3], [42, -.7], [58, .4], [68, 2.5], [94, -.5],
  [145, 0], [192, 1.2], [238, .5], [264, -2.4], [281, .4], [295, .5], [310, -3.1],
  [320, -.5], [334, .5], [350, -.5], [389, -.4]];
function launchMotor(frame, throttle) {
  const start = startCues[3][0];
  if (frame >= start) {
    return {hz: sampleAtFrame(launchPitch, frame)[0],
      combustion: sampleAtFrame([[start, .11], [255, .27], [260, 1]], frame)[0]};
  }
  const peak = launchBursts.findLast(f => f <= frame + 8);
  const [hz, combustion] = sampleAtFrame(burstShape, frame - peak);
  return {hz: hz - .32 * (100 - throttle), combustion};
}

function launchReading(frame) {
  const mph = launchSpeeds.findLastIndex(f => f <= frame);
  const throttle = Math.round(heldReading(launchThrottle, frame) * 100 / 84);
  // A saturated ribbon flashes independently of the audible engine cycles.
  const on = frame === 161 || (frame >= 162 && frame < 227 ? frame % 6 >= 3 : (frame + 4) % 6 < 3);
  return {mph, throttle, ...launchMotor(frame, throttle),
    revs: Math.round(sampleAtFrame(launchRevs, frame)[0]), off: frame < 274 && !on,
    brake: heldReading(launchBrake, frame), abs: frame === 0 || frame === 15 || frame === 19,
    steer: Math.round(sampleAtFrame(launchSteer, frame)[0] * 10) / 10,
    milliseconds: timingSample(frame - autumnLead).milliseconds};
}

const reviewClips = {
  lap2: {
    label: "오텀 링 · 출발부터 2랩 완주", fps: 60, count: 6771, start: 0,
    views: ["both", "map", "overview", ...raceViews, ...centerViews, "left", "fuel", "tires"],
    cues: startCues, cornerAt: autumnLead, fullLap: "lap2", total: 6, recordedFrames: 6496,
    samples: [[73, "3·2·1"], [1170, "첫 코너"], [3605, "1랩 완료"], [3764, "2단"],
      [4405, "선두"], [4630, "2랩 구간 1"], [5895, "2랩 구간 2"], [6598, "2랩 완료"]],
    raceSamples: [[252, "START"], [1651, "1랩 구간 1"], [2899, "1랩 구간 2"], [3605, "1랩 완료"],
      [4405, "선두"], [4630, "2랩 구간 1"], [5244, "2위"], [5895, "2랩 구간 2"], [6598, "2랩 완료"]]
  },
  lap1: {
    label: "오텀 링 · 출발부터 1랩 완주", fps: 60, count: 3624, start: 0,
    views: ["both", "map", "overview", ...raceViews, ...centerViews, "left", "fuel", "tires"],
    cues: startCues, cornerAt: autumnLead, fullLap: "lap1", total: 6,
    samples: [[73, "3·2·1"], [252, "START"], [1170, "첫 코너 이후"], [1651, "구간 1"],
      [2477, "레이더"], [2899, "구간 2"], [3383, "3단"], [3605, "랩 기록"]],
    raceSamples: [[252, "START"], [694, "3위"], [1548, "4위"], [2011, "3위"],
      [2141, "2위"], [2481, "3위"], [3538, "2위"], [3598, "2랩 진입"]]
  },
  opening: {
    label: "오텀 링 · 출발부터 첫 코너까지", fps: 60, count: autumnLead + 780, start: 0,
    views: ["both", "map", "overview", ...raceViews, ...centerViews, "left", "fuel", "tires"],
    cues: startCues, cornerAt: autumnLead,
    samples: [[73, "3·2·1"], [252, "START"], [393, "선두 교체"], [504, "2단"], [694, "3위 진입"],
      [845, "1단"], [972, "코너 탈출"]],
    raceSamples: [[0, "출발 순서"], [252, "START"], [393, "선두 교체"], [627, "첫 격차"],
      [694, "3위 진입"], [749, "뒤차 격차"]]
  },
  launch: {
    label: "오텀 링 · 출발 신호", views: ["start"], fps: 60, count: autumnLead, start: startCues[0][0],
    cues: startCues, samples: startCues.map(([frame, , label]) => [frame, label])
  },
  laguna: {
    label: "라구나 세카 · 연속 감단", views: bumperViews,
    run: "laguna", unit: "km/h", balance: 3, shift: 7210, fps: 60000/1001, count: 600, start: 210,
    odo: [[0,2.8],[102,2.9],[210,3],[388,3.1],[580,3.2]],
    samples: [[70,"가속"],[151,"변속등"],[202,"4→3"],[257,"3→2"],[366,"저회전 증단"]]
  },
  gardens: {
    label: "드래곤 트레일 · 자연흡기", views: bumperViews,
    run: "gardens", unit: "km/h", balance: 0, shift: 7770, fps: 60000/1001, count: 600, start: 420,
    odo: [[0,1.2],[89,1.3],[203,1.4],[375,1.5],[577,1.6]],
    samples: [[90,"4단 가속"],[206,"4→3"],[320,"코너"],[420,"페달 겹침"],[574,"변속 차단"]]
  },
  dial: {
    label: "몬자 · 원형 회전계 대조", views: bumperViews, fps: 60000 / 1001, count: 720,
    unit: "mph", run: "dial", shift: 7500,
    odo: [[0,1429.5],[186,1429.6],[348,1429.7],[497,1429.8],[636,1429.9]],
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
    clock: 14324, hold: [68, 249, 15430], resume: 3044, delta: 2577, deltaEnd: 248,
    blank: [[68,74], [97,104], [127,134], [157,164], [248,249]],
    dashes: [[0,11], [41,97], [127,157], [187,217], [247,277]],
    race: {
      total: 20, position: 2, grid: [[0, northernGrid]],
      leader: [[0,11743], [27,11691], [67,11565], [107,11436], [160,11495], [220,11564], [278,11586]],
      ahead: [[0,11743], [28,11691], [68,11565], [108,11436], [161,11495], [221,11564], [279,11586]],
      behind: [[0,8779], [6,8621], [47,8505], [89,8388], [121,8239], [156,7855], [192,7524], [232,7282], [273,7099]],
      fastest: northernFastest
    }
  },
  kart: {
    label: "노던 아일 · 마지막 랩 진입", views: [...timingViews, "laps"], fps: 60000 / 1001, count: 360, start: 90,
    samples: [[30, "통과 전"], [31, "10랩 진입"], [90, "기록 유지"], [213, "계측 재개"], [335, "안내 종료"]],
    lap: 9, total: 10, crossing: 31, summary: {position: 1, total: 20, changeAge: -1},
    before: kartLaps, entering: [...kartLaps, row(9, null)], after: [...kartLaps, row(9, 20899)],
    clock: 20396 + 1/3, hold: [32, 213, 20899], resume: 3047 + 1/3, delta: 1571, deltaEnd: 212,
    blank: [[32, 38], [61, 68], [91, 98], [121, 128], [212, 213]],
    dashes: [[0, 6], [32, 61], [91, 121], [151, 181], [211, 241], [271, 301], [331, 360]],
    // The top-center notification outlasts the held lap result. The upper
    // left label stays in its final-lap state even after this fade completes.
    notice: [[0, 0], [34, 0], [38, .32], [44, .62], [51, .82], [63, 1],
      [296, 1], [305, .65], [309, .43], [317, .09], [322, 0]]
  },
  final: {
    label: "오텀 링 · 마지막 랩 추월과 재역전", views: raceViews, fps: 60, count: 180, start: 44,
    samples: [[26, "6위"], [33, "추월"], [44, "뒤차 집계"], [129, "0.007초 차"], [137, "재역전"]],
    lap: 5, total: 5, clock: 97008 + 2/3,
    before: [row(1, 130662), row(2, 120324), row(3, 119945, "personal"), row(4, 122777)],
    dashes: [[0, 30], [60, 90], [120, 150]],
    race: {
      total: 10, position: [[0, 6], [27, 5], [137, 6]],
      grid: [[0, finalGrid], [27, exchange(finalGrid, 5)], [137, finalGrid]],
      leader: [[0, 13702], [40, 13637], [127, 13616]],
      ahead: [[0, 119], [27, 3434], [41, 3445], [128, 3307], [137, null]],
      behind: [[0, -3979], [1, -4090], [27, null], [44, -36], [129, -7], [137, -3832]],
      fastest: {frame: 0, driver: finalGrid[0], ms: 117990}
    }
  },
  grid: {
    label: "노던 아일 · 20대 출발", views: ["standings", "laps"], fps: 60000 / 1001, count: 120, start: 31,
    samples: [[0, "18위"], [31, "19위"], [59, "상위권 교대"], [74, "추월 직전"], [75, "20위"]],
    lap: 1, total: 100,
    race: {
      total: 20, position: [[0, 18], [31, 19], [75, 20]], compact: true,
      grid: [[0, startField], [31, start19], [59, start19Swap], [75, exchange(start19Swap, 19)]]
    }
  },
  contact: {
    label: "노던 아일 · 선두 주행과 앞쪽 손상", views: [...vehicleViews, "standings", "laps"],
    fps: 60000 / 1001, count: 180, start: 18,
    samples: [[9, "접촉 직전"], [18, "손상 표시"], [30, "약해짐"], [56, "왼쪽 뒤 열"], [95, "85.0"]],
    raceSamples: [[0, "선두"], [15, "14.344초"], [60, "14.359초"], [103, "14.369초"], [158, "14.627초"]],
    lightSamples: [[0, "조향 보조"], [1, "ASM"], [9, "조향 보조"], [30, "ASM"], [110, "대기"]],
    lap: 25, total: 100,
    vehicle: {
      compound: "RM", tires: [89, 81, 92, 81], fuel: 70, distance: [[0, 84.9], [95, 85]],
      damage: ["front", "front-left", "front-right"],
      heat: {"rear-left": [[0, 0], [18, 0], [24, .21], [27, .57], [36, .65], [42, .93],
        [56, 1], [66, .91], [75, .73], [81, .51], [87, .24], [94, .09], [105, 0]]},
      assists: {
        slip: [],
        warning: [[1, 3], [24, 39], [62, 70], [73, 87], [105, 106], [144, 175]],
        "steer-assist": [[0, 1], [3, 28], [56, 69], [70, 71], [72, 75], [84, 86], [89, 100], [102, 108], [151, 154]]
      },
      // Red channel excess on the front arc and two pointers, relative to
      // the first peak. Keep an attenuated indication between pulses.
      strength: [[0, 0], [9, 0], [10, .31], [12, .43], [16, 1], [22, 1], [26, .35], [30, .12],
        [36, .12], [40, .44], [44, 1], [47, 1], [52, .78], [56, .25], [64, .47], [72, .67],
        [83, .58], [97, .47], [108, .56], [118, .44], [126, .21], [132, .56], [139, .74],
        [149, .35], [155, .25], [163, .74], [170, .72], [179, .35]]
    },
    race: {
      total: 20, position: 1, grid: [[0, leadingGrid]], fastest: northernFastest,
      behind: [[0, 14354], [15, 14344], [60, 14359], [103, 14369], [158, 14627]]
    }
  },
  fuel: {
    label: "사르데냐 · 연료 5% 경고", views: vehicleViews, fps: 30, count: 90, start: 12,
    samples: [[0, "잔량 5%"], [6, "경고 약해짐"], [12, "ABS 작동"], [21, "점멸"], [26, "ABS 해제"]],
    lightSamples: [[3, "동시 개입"], [4, "TCS 해제"], [9, "ABS"], [30, "TCS·ASM"], [71, "ASM"]],
    vehicle: {
      compound: "CM", tires: [100, 100, 100, 100], fuel: 5, distance: [[0, .5]],
      abs: [[9, 26]], trough: 6,
      assists: {
        slip: [[0, 4], [5, 11], [30, 71]], warning: [[0, 9], [26, 90]], "steer-assist": [[3, 8]]
      }
    }
  }
};

// Each trace is indexed by the frame actually presented, including cuts
// and flashes. A missing ribbon is not an indication of a stalled engine.
function bumperReading(clip, frame) {
  const [speed,gear,rpm,band,steer,brake,release,gas,cut,advice,kpa] = bumperRuns[clip.run][frame];
  const off = clip.dial ? clip.dial.off.includes(frame) : band < 0;
  const revs = clip.dial ? clip.dial.level[frame] : off ? 100 : band;
  return {speed,kmh:speed*(clip.unit==="mph"?1.609344:1),gear,rpm:clip.dial?.rpm[frame]??rpm,
    revs,off,steer,brake,release,gas,cut,advice,kpa:clip.run==="gardens"?null:kpa};
}

function heldReading(series, frame) {
  return series.findLast(([start]) => start <= frame)[1];
}

function isFrameIn(intervals, frame) {
  return intervals?.some(([start, end]) => start <= frame && frame < end) ?? false;
}

function vehicleSample(clip, frame) {
  const v = clip.vehicle;
  const strength = v.strength ? sampleAtFrame(v.strength, frame)[0] : 0;
  const heat = Object.fromEntries(Object.entries(v.heat ?? {}).map(([wheel, curve]) => [wheel, sampleAtFrame(curve, frame)[0]]));
  const assists = Object.fromEntries(Object.entries(v.assists ?? {}).map(([lamp, active]) =>
    [lamp, isFrameIn(active, frame) ? "active" : "ready"]));
  return {
    heat, assists,
    compound: v.compound, tires: v.tires, fuel: v.fuel, distance: heldReading(v.distance, frame),
    abs: isFrameIn(v.abs, frame), damage: strength ? v.damage : [], strength,
    warning: v.trough != null, phaseMs: v.trough == null ? 0 : 250 + (frame - v.trough) * 1000 / clip.fps
  };
}

function reviewTiming(clip, frame) {
  if (!clip.before) return {lap: clip.lap};
  const [start, end, result] = clip.hold ?? [Infinity, Infinity];
  const holding = frame >= start && frame < end;
  const crossed = clip.crossing != null && frame >= clip.crossing;
  const entering = Boolean(clip.entering && frame === clip.crossing);
  // The recording can be 59.94 fps while the game clock still ticks at 60 Hz.
  const tick = clip.fps === 30 ? 1000 / 30 : 1000 / 60;
  const clock = holding ? result : frame < start ? clip.clock + tick * frame : clip.resume + tick * (frame - end);
  return {
    lap: clip.lap + Number(crossed),
    entering, history: entering ? clip.entering : crossed ? clip.after : clip.before,
    notice: clip.notice ? sampleAtFrame(clip.notice, frame)[0] : 0,
    milliseconds: Math.floor(clock + 1e-6),
    blank: isFrameIn(clip.blank, frame), visible: isFrameIn(clip.dashes, frame),
    delta: holding && frame < (clip.deltaEnd ?? end) ? clip.delta : undefined,
    best: holding ? clip.best : undefined
  };
}

function reviewRace({race}, frame) {
  const at = name => race[name] ? heldReading(race[name], frame) : null;
  const positions = Array.isArray(race.position) ? race.position : null;
  const index = positions?.findLastIndex(([start]) => start <= frame);
  const position = positions ? positions[index][1] : race.position;
  const gain = index > 0 && position < positions[index - 1][1];
  return {
    position, total: race.total, entries: at("grid"), compact: race.compact,
    leader: at("leader"), ahead: at("ahead"), behind: at("behind"),
    changeAge: gain ? frame - positions[index][0] : -1,
    fastest: race.fastest && frame >= race.fastest.frame ? race.fastest : null
  };
}
