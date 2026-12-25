const speedometer = document.querySelector("hud-speedometer");
const indicator = document.querySelector("hud-gear");
const revBar = document.querySelector("hud-rev-bar");
const steering = document.querySelector("hud-steering");
const pedals = document.querySelector("hud-pedals");
const tires = document.querySelector("hud-tires");
const fuel = document.querySelector("hud-fuel");
const fuelWarning = document.querySelector("#fuel-warning");
const damageSetting = document.querySelector("#damage");
const heatSetting = document.querySelector("#heat");
const odometer = document.querySelector("hud-odometer");
const distance = document.querySelector("#distance");
const compounds = document.querySelectorAll('#vehicle-settings input[type="text"]');
const lights = document.querySelectorAll("hud-status-light, hud-side-signal");
const lamps = Object.fromEntries(Array.from(document.querySelectorAll("hud-status-light"),
  lamp => [lamp.getAttribute("kind"), lamp]));
const signals = document.querySelectorAll("hud-side-signal");
const lightSelect = document.querySelector("#light");
const lampState = document.querySelector("#abs-state");
const lightCaption = document.querySelector("#light-caption");
const sideState = document.querySelector("#side-state");
const trackMap = document.querySelector("hud-track-map");
const courseMap = document.querySelector("hud-course-map");
const mapSettings = document.querySelector("#map-settings");
const mapPages = document.querySelector("#map-pages");
const mapFooter = trackMap.querySelector("hud-map-footer");
const overviewSettings = document.querySelector("#overview-settings");
const windSettings = document.querySelector("#wind-settings");
const windAngle = document.querySelector("#wind-angle");
const windSpeed = document.querySelector("#wind-speed");
const windArrow = document.querySelector("hud-wind-arrow");
const windReading = document.querySelector("hud-wind-speed");
const racePosition = document.querySelector("hud-race-position");
const lapCounter = document.querySelector("hud-lap-counter");
const standings = document.querySelector("hud-standings");
const raceSettings = document.querySelector("#race-settings");
const lapSettings = document.querySelector("#lap-settings");
const currentLap = document.querySelector("#current-lap");
const totalLaps = document.querySelector("#total-laps");
const lapTimer = document.querySelector("hud-lap-timer");
const lapRecord = document.querySelector("hud-lap-record");
const recordTime = document.querySelector("#record-time");
const timerSettings = document.querySelector("#timer-settings");
const recordsSettings = document.querySelector("#records-settings");
const rivalTags = document.querySelector("#rival-tags");
const rivalSettings = document.querySelector("#rival-settings");
const rivalPicker = document.querySelector("#rival");
trackMap.route.setCourse(mapCourse);
courseMap.setCourse(mapCourse);
const stage = document.querySelector("#stage");
const instruments = document.querySelector("#instruments");
const samples = document.querySelector("#samples");
const speed = document.querySelector("#speed");
const unit = document.querySelector("#unit");
const gear = document.querySelector("#gear");
const suggested = document.querySelector("#suggested");
const mode = document.querySelector("#mode");
const frameSlider = document.querySelector("#frame");
const time = document.querySelector("#time");
const play = document.querySelector("#play");
const surface = document.querySelector("#surface");
const clipPicker = document.querySelector("#clip");
const clipFrame = document.querySelector("#clip-frame");
const startSignal = document.querySelector("#start-signal");
const startContext = startSignal.getContext("2d");
const panel = document.querySelector(".hud-panel");
const originalSamples = Array.from(samples.children);
const webDriving = document.documentElement.dataset.drive === "on";
const initialParams = new URLSearchParams(webDriving ? "clip=lap2&scene=track,bonnet&frame=0" : location.search);
let clip = null;
let fps = 60;
let lastFrame = Number(frameSlider.max);
let originalFrame = frameSlider.valueAsNumber;
let animationId = null;
const soundControls = document.querySelector("#audio-controls");
const volume = document.querySelector("#volume");
const mute = document.querySelector("#mute");
const soundLayers = {
  engine: document.querySelector("#engine-sound"),
  shifts: document.querySelector("#shift-sound"),
  tires: document.querySelector("#tire-sound"),
  hud: document.querySelector("#hud-sound")
};
const reference = document.querySelector("#reference");
const audioSource = document.querySelector("#audio-source");
const compare = document.querySelector("#compare");
const compareLaunch = document.querySelector("#compare-launch");
const lapComparison = document.querySelector("#lap-comparison");
const originalAudio = audioSource.querySelector('[data-value="recording"]');
const player = new HudSoundPlayer(() => {
  soundControls.hidden = true;
  document.querySelector("#audio-error").hidden = false;
});
const sources = {
  lap2: ["sEE1g3626BQ", 182],
  lap1: ["sEE1g3626BQ", 182],
  opening: ["sEE1g3626BQ", 182],
  launch: ["sEE1g3626BQ", 182],
  autumn: ["sEE1g3626BQ", 188.5], tsukuba: ["B_9yhtTD7cY", 77.8],
  laguna: ["BcEVGSQMg2Y",78.008], gardens: ["vMT2NKEnl8g",37.007],
  dial: ["mYU4vJFsyQM", 60], pad: ["50KXcj9N6XU", 39.201]
};
const pressed = button => button.getAttribute("aria-pressed") === "true";
const sceneOptions = document.querySelector("#scene");
const scenery = document.querySelector("#track");
const bodywork = document.querySelector("#bonnet");
const sceneButtons = [...sceneOptions.querySelectorAll("button")];
const bodyControls = document.querySelector("#body-controls");
const roadControls = document.querySelector("#road-controls");
const sceneLayers = {};
for (const button of document.querySelectorAll("[data-body], [data-road]")) {
  const name = button.dataset.body ?? button.dataset.road;
  sceneLayers[name] = pressed(button);
  button.addEventListener("click", () => {
    sceneLayers[name] = !sceneLayers[name];
    button.setAttribute("aria-pressed", String(sceneLayers[name]));
    updateScene();
  });
}
let driveFrames, shadeZones, drawTrack, drawBonnet;
const speedDial=document.querySelector("hud-speed-dial");
const tachometer=document.querySelector("hud-tachometer");
const pressureDial=document.querySelector("hud-boost");
const balancePage=document.querySelector("hud-brake-balance");
const sectorPage=document.querySelector("hud-session-best");
const rearView=document.querySelector("#rear-view");
const monzaBest=[["1","0:35.171","-0.355"],["–","–:––.–––"],["–","–:––.–––"],
  ["LAST","1:48.857"],["BEST","1:48.857"],["OPT.","–:––.–––"]];
let drawRear, driveRPM, livePose, currentRun, motorTrace, traceOwner;
function bumperActive() { return instruments.dataset.cluster==="bumper"; }

const mfdNav=document.querySelector("#mfd-nav");
const mfdPages=["Track Map","Radar","Session Best","Brake Balance"];
// The start menu still shows a reference frame behind it. Keep the page
// indicator on the driving layout from the moment the menu opens.
let latestDrive=webDriving ? {page:0,bias:0} : null;
function updateRound(frame,liveRPM,live) {
  if (liveRPM!=null) driveRPM=liveRPM;
  if(live) latestDrive=live;
  const active=bumperActive() && latestDrive?.page!=null && instruments.dataset.view==="both";
  if(active){
    const {page,bias,timing}=latestDrive;
    if(instruments.dataset.mfd!==String(page)){
      instruments.dataset.mfd=String(page);
      mfdNav.hidden=false;
      mfdNav.setAttribute("page",String(page+1));
      mfdNav.querySelector(".map-title").textContent=mfdPages[page];
    }
    balancePage.update(page===3 ? bias : null);
    sectorPage.update(page===2 ? timing.sectors : null);
  } else if(bumperActive() || instruments.dataset.view==="mfd"){
    balancePage.update(clip?.balance);
    sectorPage.update(clip?.dial?monzaBest:null);
  }
  if (!bumperActive()) return;
  const reading=clip?.run ? currentRun : null;
  const limit=clip?.shift??8000;
  let rpm=liveRPM??reading?.rpm;
  if(rpm==null){
    if(traceOwner!==clip || !motorTrace) {
      traceOwner=clip;
      motorTrace=drivingSound.trace(clip);
    }
    const hz=motorTrace?.frames[frame]?.hz;
    rpm=revBar.level ? limit*(.85+.14*revBar.level/100) :
      hz ? limit*Math.min(.85,hz/motorTrace.profile.reference) : 0;
  }
  speedDial.update(speedometer.kmh,speedometer.unit);
  tachometer.update(rpm,limit);
  pressureDial.update(reading?.kpa);
}
function showRun(frame){
  const a=currentRun=bumperReading(clip,frame);
  speedometer.kmh=a.kmh;
  speed.value=speedometer.displaySpeed;
  indicator.gear=gear.value=String(a.gear);
  indicator.setRecommendation(Math.abs(a.advice)||null,a.advice<0);
  suggested.value=indicator.suggested??"";
  suggested.disabled=false;
  revBar.toggleAttribute("shift-off",a.off);
  const percent=value=>Math.round(value/84*100);
  const values={revs:a.revs,steer:a.steer,throttle:percent(a.gas),brake:percent(a.brake)};
  const tips={throttle:percent(a.cut),brake:percent(a.release)};
  for (const c of controls) {
    const key=c.input.id;
    if(key in values) setInput(c,values[key],tips[key]);
    if(key==="revs") c.output.value=`${a.rpm.toLocaleString("en-US")} rpm · ${a.revs}%`;
  }
  const d=heldReading(clip.odo,frame);
  if(odometer.value!==d) odometer.value=d;
  fuel.level=100;
  fuel.setWarning(false);
  setLights(a.release?"active":"ready","none");
}
function paintRear(state){
  if (!rearView.hidden) (drawRear??=createRearView(rearView))(state);
}
function setDriveCluster(layout) {
  const bumper=layout==="bumper", alternate=layout==="alternate";
  instruments.dataset.cluster=layout;
  if(!bumper){
    delete instruments.dataset.mfd;
    mfdNav.hidden=true;
  }
  selectButton(document.querySelector("#layout"),layout);
  steering.setAttribute("variant",alternate?"alternate":"original");
  pedals.setAttribute("layout",alternate?"horizontal":"vertical");
  const inCenter=instruments.dataset.view==="center";
  if(inCenter) document.querySelector(".fuel-stack").hidden=!bumper;
  document.querySelector(".drive-link").href="?drive=1"+(bumper?"#bumper":"");
  if(!window.nativeTrack) updateScene();
  if(bumper) updateRound(frameSlider.valueAsNumber,webDriving||window.nativeTrack?driveRPM:undefined);
  centerInstruments();
}

for (const button of sceneButtons) {
  const layers = initialParams.get("scene")?.split(",");
  button.setAttribute("aria-pressed", String(layers?.includes(button.dataset.scene) ?? false));
  button.addEventListener("click", () => {
    button.setAttribute("aria-pressed", String(!pressed(button)));
    updateScene();
    updateLocation();
  });
}

function updateScene() {
  sceneOptions.hidden = instruments.dataset.view !== "both" || !!(clip && !clip.cornerAt);
  scenery.hidden = sceneOptions.hidden || !pressed(sceneButtons[0]);
  bodywork.hidden = bumperActive() || sceneOptions.hidden || !pressed(sceneButtons[1]);
  sceneButtons[1].disabled=bumperActive();
  rearView.hidden=!bumperActive() || scenery.hidden;
  bodyControls.hidden = bodywork.hidden;
  roadControls.hidden = scenery.hidden;
  instruments.classList.toggle("inspect-body", !bodywork.hidden && !sceneLayers.hud);
  surface.hidden = !scenery.hidden;
  drawScene(autumnFrame(clip, frameSlider.valueAsNumber) + autumnLead);
}

function drawScene(frame) {
  if (scenery.hidden && bodywork.hidden) return;
  driveFrames ??= DrivePath.timeline(drivingSound.trace(reviewClips.lap2).frames, 3598, 6590);
  shadeZones ??= BodyLight.build(driveFrames);
  const pose=livePose??driveFrames[frame];
  if (!scenery.hidden) (drawTrack ??= createTrack(scenery, reviewClips.lap2.cues, shadeZones))(pose,sceneLayers);
  paintRear(pose);
  if (!bodywork.hidden) (drawBonnet ??= createBonnet(bodywork, shadeZones))(pose,sceneLayers);
}
let lastVolume = volume.valueAsNumber;
let sourceKey = null;
let recording = false;
let comparing = null;
let compareAnchor = 0;

function updateMix() {
  const amount = volume.valueAsNumber;
  if (amount) lastVolume = amount;
  volume.style.setProperty("--progress", amount + "%");
  volume.setAttribute("aria-valuetext", amount + "%");
  mute.setAttribute("aria-pressed", String(amount === 0));
  mute.title = amount ? "음소거" : "음소거 해제";
  const layers = Object.fromEntries(Object.entries(soundLayers).map(([id, button]) => [id, !button.hidden && pressed(button)]));
  player.setMix({volume: amount / 100, ...layers, recording, launchComparison: comparing === compareLaunch});
  compare.disabled = compareLaunch.disabled = !comparing && (!amount || !Object.values(layers).some(Boolean));
}

function setSource(useRecording) {
  recording = useRecording;
  selectButton(audioSource, recording ? "recording" : "synth");
  for (const button of Object.values(soundLayers)) button.disabled = recording;
  updateMix();
}

bindButtons("#audio-source", source => {
  const wasComparing = comparing;
  setSource(source === "recording");
  if (animationId === null) player.stop();
  else if (wasComparing || (recording && !player.hasReferenceVoice)) {
    startPlayback(frameSlider.valueAsNumber);
  }
});

const initialView = initialParams.get("view") ?? (reviewClips[initialParams.get("clip")]?.run ? "center" : "both");
// Unqualified frame links still refer to the original 13 s corner sample.
const initialClip = initialParams.get("clip") ?? (initialView === "both" && !initialParams.has("frame") &&
  (!initialParams.has("solo") || initialParams.get("solo") === "hud") ? "lap2" : "");
const wantsStart = initialView === "start" || reviewClips[initialClip]?.cues;
if (reviewClips[initialClip]?.run || initialView==="mfd") {
  stage.classList.remove("bonnet");
  surface.setAttribute("aria-pressed","false");
}
const solo = initialParams.get("solo") === "hud" && !wantsStart ? null : initialParams.get("solo");
for (const [id, button] of Object.entries(soundLayers)) {
  if (Object.hasOwn(soundLayers, solo)) button.setAttribute("aria-pressed", String(solo === id));
  button.addEventListener("click", () => {
    button.setAttribute("aria-pressed", String(!pressed(button)));
    updateMix();
    updateLocation();
  });
}
volume.addEventListener("input", updateMix);
mute.addEventListener("click", () => {
  volume.value = pressed(mute) ? lastVolume : 0;
  updateMix();
});
updateMix();

function updateComparison(frame) {
  const twoLaps = clip === reviewClips.lap2;
  lapComparison.hidden = !twoLaps;
  // Allow the gain ramps to settle before the cut. Both sources are
  // already running on the same clock. A/B playback ends at the edit.
  originalAudio.disabled = twoLaps && frame >= clip.recordedFrames - 4;
  if (!twoLaps) return;
  if (originalAudio.disabled && recording && !comparing) setSource(false);
  const split = firstLap.splits.findLast(item => frame >= item.start);
  let note = "2랩 구간 버튼을 누르면 영상의 표시값과 1랩 대비 누적 차이를 비교할 수 있어요.";
  if (split) {
    const label = split.best === "personal" ? "완주" : "구간 " + (firstLap.splits.indexOf(split) + 1);
    const gap = ms => (ms < 0 ? "−" : "+") + (Math.abs(ms) / 1000).toFixed(3);
    note = label + "  ·  " + lapTimeText(split.prior) + " → " + lapTimeText(split.milliseconds) +
      "  ·  1랩 대비 " + gap(split.milliseconds - split.prior) + "초";
    if (split.best === "session") note += "  ·  영상 표시 " + gap(split.delta) + "초";
    const previous = firstLap.splits[firstLap.splits.indexOf(split) - 1];
    if (previous) note += "  ·  해당 구간 " + gap(split.milliseconds - previous.milliseconds -
      (split.prior - previous.prior)) + "초";
  }
  if (frame >= clip.recordedFrames) {
    note = (frame >= 6591 ? note + "  ·  " : "") + "영상 편집 이후  ·  완주 기록 외 HUD와 소리는 추정";
  } else if (frame >= 5304 && frame < 5562) note = "원본 확대 구간  ·  가려진 HUD는 앞뒤 화면과 엔진음으로 추정";
  if (lapComparison.value !== note) lapComparison.value = note;
}

function updateSoundControls(frame) {
  if (webDriving) return;
  updateComparison(frame);
  const key = drivingSound.key(clip);
  soundControls.hidden = !key || player.disabled;
  if (sourceKey !== key) {
    if (!soundLayers.hud.hidden && !clip?.cues && pressed(soundLayers.hud) &&
        ![soundLayers.engine, soundLayers.shifts, soundLayers.tires].some(pressed)) {
      for (const button of Object.values(soundLayers)) button.setAttribute("aria-pressed", "true");
    }
    sourceKey = key;
    player.warmLap(clip);
    soundLayers.hud.hidden = !clip?.cues;
    compare.textContent = clip?.recordedFrames ? "편집 전까지 비교" : clip?.cornerAt ? "전체 비교" : clip?.cues ? "출발 비교" : "3초 비교";
    compare.title = clip?.recordedFrames ? "영상이 3랩으로 넘어가기 전까지 원본 녹음과 구현음을 순서대로 재생" :
      clip?.cues ? `${clip.count / clip.fps}초 전체를 원본 녹음과 구현음 순으로 재생` :
      "현재 위치 부근의 3초를 원본 녹음과 구현음 순서로 재생";
    setSource(false);
    audioSource.hidden = compare.hidden = compareLaunch.hidden = true;
    if (key) player.loadReference(key).then(available => {
      if (sourceKey !== key) return;
      audioSource.hidden = compare.hidden = !available;
      compareLaunch.hidden = !available || !clip?.cornerAt;
    });
  }
  if (soundControls.hidden) return;
  const [video, start] = sources[key];
  const url = "https://www.youtube.com/watch?v=" + video + "&t=" +
    Math.floor(start + Math.min(frame, clip?.recordedFrames ?? frame) / fps) + "s";
  if (reference.href !== url) reference.href = url;
}

let manualFrame = null;
function manualReading() {
  return manualFrame ?? drivingSound.trace(clip)?.frames[frameSlider.valueAsNumber];
}

function audition(before) {
  const id = drivingSound.key(clip);
  if (!id) return;
  if (recording) setSource(false);
  const state = {
    gear: gear.value === "R" ? -1 : Number(gear.value) || 0,
    speed: speedometer.kmh / (clip?.unit === "km/h" ? 1 : 1.609344),
    steer: steering.position, brake: document.querySelector("#brake").valueAsNumber,
    ribbon: revBar.level, throttle: document.querySelector("#throttle").valueAsNumber
  };
  const sample = drivingSound.audition(id, state, before);
  manualFrame = sample.frames.at(-1);
  if (player.mix.volume && Object.values(soundLayers).some(pressed)) player.start(clip, 0, sample);
}

const controls = Array.from(document.querySelectorAll(".inputs input"), input => ({
  input,
  output: input.parentElement.querySelector("output")
}));

function setInput({input, output}, value, red = 0) {
  const name = input.id;
  if (name === "revs") {
    if (revBar.level !== value) revBar.level = value;
  } else if (name === "steer") {
    if (steering.position !== value) steering.position = value;
  } else if (name === "fuel") {
    if (fuel.level !== value) fuel.level = value;
  } else if (input.parentElement.dataset.part === "tires") {
    if (tires.getAttribute(name) !== String(value)) tires.setAttribute(name, value);
  } else {
    pedals.setInput(name, value, red);
  }

  if (input.valueAsNumber !== value) input.value = value;
  const direction = name === "steer" && value ? (value < 0 ? "좌 " : "우 ") : "";
  const label = direction + Math.abs(value) + "%";
  if (name === "brake" || name === "throttle") {
    const tip = Math.min(value, Math.max(0, red));
    const detail = tip ? `${label} 중 흰색 ${value - tip}%p, 빨간색 ${tip}%p` : label;
    if (output.title !== detail) {
      input.title = output.title = detail;
      input.setAttribute("aria-valuetext", detail);
      input.style.setProperty("--white", (value - tip) + "%");
    }
  }
  if (output.value === label) return;
  output.value = label;
  const progress = (value - Number(input.min)) / (Number(input.max) - Number(input.min));
  input.style.setProperty("--progress", progress * 100 + "%");
  if (name !== "brake" && name !== "throttle") input.setAttribute("aria-valuetext", output.value);
}

gear.add(new Option("R"));
gear.add(new Option("N"));
suggested.add(new Option("끔", ""));
for (let value = 1; value <= 9; value++) {
  gear.add(new Option(String(value)));
  suggested.add(new Option(String(value)));
}

function selectButton(group, value) {
  for (const button of group.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.value === value));
  }
}

function bindButtons(selector, onSelect) {
  const group = document.querySelector(selector);
  for (const button of group.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      selectButton(group, button.dataset.value);
      onSelect(button.dataset.value);
    });
  }
}

function selectedLamp() {
  return lamps[lightSelect.value === "all" ? "abs" : lightSelect.value];
}

function setSide(side, level = 1) {
  for (const signal of signals) {
    const active = side === "both" || signal.getAttribute("side") === side;
    signal.toggleAttribute("active", active);
    if (active && level > 1) {
      if (signal.getAttribute("level") !== String(level)) signal.setAttribute("level", level);
    } else signal.removeAttribute("level");
  }
  if (sideState.value !== side) sideState.value = side;
}

function setLights(abs, side, assists = {}, level = 1) {
  for (const [kind, lamp] of Object.entries(lamps)) {
    const state = kind === "abs" ? abs : assists[kind] ?? "off";
    if (lamp.getAttribute("state") !== state) lamp.setAttribute("state", state);
  }
  lampState.value = selectedLamp()?.getAttribute("state") ?? "off";
  setSide(side, level);
}

function refreshMap(frame) {
  if (trackMap.hidden && courseMap.hidden) return;
  const fullFrame = frame + autumnLead;
  const scene = clip?.fullLap && fullFrame >= firstLap.start ? lapScene(fullFrame) : null;
  const camera = scene?.camera ?? sampleAtFrame(mapCamera, frame);
  const rivals = scene?.rivals ?? sampleAtFrame(mapTraffic, frame);
  paintMap(camera, rivals, scene);
}

function paintMap(camera, rivals, scene) {
  if (!trackMap.hidden) trackMap.setScene(camera, rivals, scene?.radar, scene?.switching);
  if (!courseMap.hidden) {
    const [x, y, degrees] = camera;
    courseMap.setScene([x, y, degrees - 90], scene?.overhead ?? HudTrackRoute.toCourse(camera, rivals));
  }
}

function updateWind() {
  if (windAngle.value && windAngle.validity.valid) windArrow.setAttribute("direction", windAngle.value);
  if (windSpeed.value && windSpeed.validity.valid) windReading.setAttribute("value", windSpeed.value);
}

function resetWind() {
  if (windAngle.value === windAngle.defaultValue && windSpeed.value === windSpeed.defaultValue) return;
  windAngle.value = windAngle.defaultValue;
  windSpeed.value = windSpeed.defaultValue;
  updateWind();
}

function updateLaps() {
  if (!currentLap.value || !totalLaps.value) return;
  const total = Math.max(1, Math.min(Number(totalLaps.max), Math.round(totalLaps.valueAsNumber)));
  const lap = Math.max(1, Math.min(total, Math.round(currentLap.valueAsNumber)));
  totalLaps.value = total;
  currentLap.max = total;
  currentLap.value = lap;
  lapCounter.setAttribute("lap", lap);
  lapCounter.setAttribute("total", total);
  lapRecord.setAttribute("lap", lap);
  if (recordTime.value && recordTime.validity.valid) {
    lapRecord.setAttribute("milliseconds", Math.round(recordTime.valueAsNumber * 1000));
  } else {
    lapRecord.removeAttribute("milliseconds");
  }
}

function resetLaps() {
  const frame = frameSlider.valueAsNumber;
  const timing = clip?.fullLap && frame >= firstLap.start ? firstLap.timing(frame) :
    clip?.lap ? reviewTiming(clip, frame) : null;
  setLapSample(timing);
}

function setLapSample(timing) {
  const lap = timing?.lap ?? Number(currentLap.defaultValue);
  const total = clip?.total ?? Number(totalLaps.defaultValue);
  if (currentLap.valueAsNumber !== lap) currentLap.value = lap;
  if (totalLaps.valueAsNumber !== total) totalLaps.value = total;
  currentLap.max = total;
  if (recordTime.value) recordTime.value = "";
  lapRecord.removeAttribute("milliseconds");
  if (lapCounter.getAttribute("total") !== String(total)) lapCounter.setAttribute("total", total);
  if (lapCounter.getAttribute("lap") !== String(lap)) lapCounter.setAttribute("lap", lap);
  if (lapRecord.getAttribute("lap") !== String(lap)) lapRecord.setAttribute("lap", lap);
  lapRecord.setHistory(timing?.history);
}

function showRivals(frame, entries) {
  const visible = rivalSample(frame, entries);
  // Keep the DOM in depth order, even when a car changes rank.
  const order = visible.map(({driver, rank}) => driver + rank).join();
  if (rivalTags.dataset.order !== order) {
    const previous = rivalPicker.value;
    rivalTags.dataset.order = order;
    rivalPicker.replaceChildren();
    rivalPicker.add(new Option("영상 속 위치 · 전체 차량", "positions"));
    rivalPicker.disabled = !visible.length && previous !== "positions";
    if (!visible.length) rivalPicker.add(new Option("카메라 전환 중", ""));
    while (rivalTags.childElementCount > visible.length) rivalTags.lastElementChild.remove();
    visible.forEach(({entry, rank, driver}, i) => {
      if (!rivalTags.children[i]) rivalTags.append(document.createElement("hud-rival-tag"));
      const tag = rivalTags.children[i];
      tag.dataset.driver = driver;
      tag.setDriver(rank, entry, rivalNameWidths[driver]);
      rivalPicker.add(new Option(`${rank}위 · ${entry.name}`, driver));
    });
    if (previous === "positions") {
      rivalPicker.value = previous;
    } else if (visible.length) {
      const nearest = visible.reduce((a, b) => a.height * a.opacity > b.height * b.opacity ? a : b);
      rivalPicker.value = visible.some(car => car.driver === previous) ? previous : nearest.driver;
    } else rivalPicker.value = "";
    focusRival();
  }
  visible.forEach(({x, y, height, opacity}, i) => rivalTags.children[i].place(x, y, height, opacity));
}

function focusRival() {
  instruments.classList.toggle("rival-positions", rivalPicker.value === "positions");
  for (const tag of rivalTags.children) {
    tag.toggleAttribute("focused", tag.dataset.driver === rivalPicker.value);
  }
}

function showRace(frame) {
  const fullFrame = frame + autumnLead;
  const extended = clip?.fullLap && fullFrame >= firstLap.start;
  const state = extended ? firstLap.race(fullFrame) :
    clip?.race ? reviewRace(clip, frame) : clip?.summary ?? raceSample(frame);
  const timing = extended ? firstLap.timing(fullFrame) :
    clip?.lap ? reviewTiming(clip, frame) : timingSample(frame);
  paintRace(frame, state, timing);
}

function paintRace(frame, state, timing) {
  const total = String(state.total ?? 12);
  if (racePosition.getAttribute("total") !== total) racePosition.setAttribute("total", total);
  if (racePosition.getAttribute("position") !== String(state.position)) {
    racePosition.setAttribute("position", state.position);
  }
  racePosition.highlight(state.changeAge);
  if (state.entries) standings.setRace(state);
  if (!rivalTags.hidden) showRivals(frame, state.entries);
  setLapSample(timing);
  if (timing.milliseconds == null) return;
  for (const name of ["best", "delta"]) {
    if (timing[name] == null) lapTimer.removeAttribute(name);
    else if (lapTimer.getAttribute(name) !== String(timing[name])) lapTimer.setAttribute(name, timing[name]);
  }
  lapTimer.setAttribute("milliseconds", timing.milliseconds);
  lapTimer.toggleAttribute("final-notice", timing.notice > 0);
  if (timing.notice > 0) lapTimer.style.setProperty("--notice-strength", timing.notice);
  lapTimer.toggleAttribute("blink-off", Boolean(timing.blank));
  lapRecord.toggleAttribute("entering", Boolean(timing.entering));
  lapRecord.toggleAttribute("blink-off", !timing.visible);
}

function drawStart(frame) {
  const label = StartSignal.draw(startContext, clip, frame, instruments.dataset.view === "start");
  const gap = frame < clip.cues.at(-1)[1] ? "출발 대기" : "출발 완료";
  startSignal.setAttribute("aria-label", label ? "출발 신호 " + label : gap);
}

function showFrame(frame) {
  manualFrame = null;
  const view = instruments.dataset.view;
  const overlay = view === "both" && clip?.cues && frame < clip.cues.at(-1)[1];
  startSignal.hidden = view !== "start" && !overlay;
  if (!startSignal.hidden) drawStart(frame);
  if (clip?.cues) {
    if (view !== "start") showOriginal(autumnFrame(clip, frame));
  } else if (clip?.run) showRun(frame);
  else if (clip?.inputs) showMeasuredInputs(frame);
  else if (clip) {
    if (clip.vehicle) showVehicle(vehicleSample(clip, frame));
    if (clip.lap) showRace(frame);
  } else showOriginal(frame);
  updateRound(frame);
  frameSlider.value = frame;
  frameSlider.style.setProperty("--progress", (frame / lastFrame * 100) + "%");
  time.value = (frame / fps).toFixed(2).padStart(5, "0");
  clipFrame.value = `F${frame} · ${Number(fps.toFixed(2))} fps`;
  updateSoundControls(frame);
  selectButton(samples, String(frame));
}

function showMeasuredInputs(frame) {
  const trace = clip.inputs;
  const at = name => heldReading(trace[name], frame);
  const percent = name => Math.round(at(name) / 84 * 100);
  const warning = at("warning");
  panel.toggleAttribute("data-warning", warning > 0);
  panel.style.setProperty("--warning", warning + "%");
  revBar.toggleAttribute("shift-off", trace.off.includes(frame));
  for (const control of controls) {
    const name = control.input.id;
    if (name === "revs" || name === "steer") setInput(control, at(name));
    if (name === "brake" || name === "throttle") setInput(control, percent(name), percent(name + "Red"));
  }
  setLights(isFrameIn(trace.abs, frame) ? "active" : "ready", "none");
  showReadouts(at("speed") * (clip.unit === "mph" ? 1.609344 : 1), at("gear"), trace, frame);
}

function showReadouts(kmh, current, trace, frame) {
  if (speedometer.kmh !== kmh) speedometer.kmh = kmh;
  if (indicator.gear !== String(current)) indicator.gear = current;
  indicator.setRecommendation(heldReading(trace.suggested, frame) || null, isFrameIn(trace.blinkOff, frame));
  speed.value = speedometer.displaySpeed;
  gear.value = indicator.gear;
  suggested.value = indicator.suggested ?? "";
  suggested.disabled = false;
}

function showVehicle(state) {
  const reading = state.distance;
  if (odometer.value !== reading) odometer.value = reading;
  if (distance.valueAsNumber !== reading) distance.value = reading.toFixed(1);
  for (const input of compounds) {
    if (input.value !== state.compound) input.value = state.compound;
    if (tires.getAttribute(input.id) !== input.value) tires.setAttribute(input.id, input.value);
  }
  const wheels = Object.keys(HudTires.wheels);
  for (const wheel of wheels) tires.setHeat(wheel, state.heat[wheel] ?? 0);
  heatSetting.value = wheels.find(wheel => state.heat[wheel]) ?? "none";
  for (const control of controls) {
    const index = wheels.indexOf(control.input.id);
    if (index >= 0) setInput(control, state.tires[index]);
    if (control.input.id === "fuel") setInput(control, state.fuel);
  }
  fuel.setWarning(state.warning, state.phaseMs);
  fuelWarning.value = state.warning ? "low" : "normal";
  tires.setDamage(state.damage, state.strength);
  damageSetting.value = state.damage.length ? "front" : "none";
  setLights(state.abs ? "active" : "ready", "none", state.assists);
}

function showOriginal(roadFrame) {
  const fullFrame = roadFrame + autumnLead;
  drawScene(fullFrame);
  const launch = roadFrame < 0 ? launchReading(fullFrame) : null;
  const lap = clip?.fullLap && fullFrame >= firstLap.start ? firstLap.read(fullFrame) : null;
  const frame = Math.max(0, roadFrame);
  resetWind();
  showRace(roadFrame);
  refreshMap(roadFrame);
  const mph = lap?.mph ?? launch?.mph ?? heldReading(speedChanges, frame);
  const current = lap?.gear ?? heldReading(gearChanges, frame);
  const reading = lap?.distance ?? heldReading(distanceChanges, frame);
  const abs = lap?.abs ?? launch?.abs ?? isFrameIn(absIntervals, frame);
  const side = sideIntervals.find(([start, end]) => frame >= start && frame < end);
  setLights(abs ? "active" : "ready", lap?.side ?? side?.[2] ?? "none", {}, lap?.strength);
  showReadouts(mph * 1.609344, current, lap ? firstLap.data : autumnAdvice, lap ? fullFrame : frame);
  if (fuel.hasAttribute("low")) fuel.setWarning(false);
  if (tires.hasAttribute("damage")) tires.setDamage([]);
  if (heatSetting.value !== "none") {
    for (const wheel of Object.keys(HudTires.wheels)) tires.setHeat(wheel, 0);
    heatSetting.value = "none";
  }
  fuelWarning.value = "normal";
  damageSetting.value = "none";
  if (odometer.value !== reading) odometer.value = reading;
  if (distance.valueAsNumber !== reading) distance.value = reading.toFixed(1);
  for (const input of compounds) {
    if (input.value !== input.defaultValue) input.value = input.defaultValue;
    if (tires.getAttribute(input.id) !== input.value) tires.setAttribute(input.id, input.value);
  }
  revBar.toggleAttribute("shift-off", lap?.off ?? launch?.off ?? isFrameIn(shiftLightOff, frame));
  const inputs = launch ?? lap;
  const read = key => inputs ? inputs[key] : traces[key]?.[frame];
  for (const control of controls) {
    const name = control.input.id;
    // All four tire bars and the fuel arc stay full throughout this clip.
    setInput(control, read(name) ?? Number(control.input.defaultValue), read(name + "Red"));
  }
}

function pause() {
  player.stop();
  cancelAnimationFrame(animationId);
  animationId = null;
  if (comparing) {
    comparing.setAttribute("aria-pressed", "false");
    comparing = null;
    updateMix();
  }
  play.classList.remove("playing");
  play.title = "재생";
  play.setAttribute("aria-label", play.title);
}

function startPlayback(firstFrame, pass = null, button = compare) {
  pause();
  showFrame(firstFrame);
  if (pass) {
    comparing = button;
    comparing.setAttribute("aria-pressed", "true");
    setSource(pass === "recording");
  }
  const windowSeconds = button === compareLaunch ? autumnLead / fps : clip?.cues ? (clip.recordedFrames ?? clip.count) / fps : 3;
  const elapsedAudio = player.start(clip, firstFrame / fps, null, pass ? windowSeconds : Infinity);
  const startTime = performance.now();
  play.classList.add("playing");
  play.title = "일시 정지";
  play.setAttribute("aria-label", play.title);
  function step(now) {
    const elapsed = elapsedAudio ? elapsedAudio() : Math.max(0, now - startTime) / 1000;
    if (pass && elapsed >= windowSeconds) {
      if (pass === "recording") startPlayback(firstFrame, "synth", button);
      else seek(compareAnchor);
      return;
    }
    const nextFrame = firstFrame + Math.floor(elapsed * fps);
    if (nextFrame !== frameSlider.valueAsNumber) showFrame(Math.min(nextFrame, lastFrame));
    if (nextFrame > lastFrame) pause();
    else animationId = requestAnimationFrame(step);
  }
  animationId = requestAnimationFrame(step);
}

play.addEventListener("click", () => {
  if (animationId !== null) return pause();
  const frame = frameSlider.valueAsNumber;
  startPlayback(frame === lastFrame ? 0 : frame);
});
document.querySelector("#restart").addEventListener("click", () => startPlayback(0));
compareLaunch.addEventListener("click", () => {
  if (comparing) return pause();
  compareAnchor = frameSlider.valueAsNumber;
  startPlayback(0, "recording", compareLaunch);
});
compare.addEventListener("click", () => {
  if (comparing) return pause();
  // Include the lead-in to the selected event, even at the ends of a clip.
  compareAnchor = frameSlider.valueAsNumber;
  if (clip?.cues) return startPlayback(0, "recording");
  const start = Math.min(compareAnchor - Math.round(fps), lastFrame + 1 - Math.ceil(3 * fps));
  startPlayback(Math.max(0, start), "recording");
});
reference.addEventListener("click", pause);
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
window.addEventListener("pagehide", pause);

function seek(value) {
  pause();
  showFrame(Number(value));
}

frameSlider.addEventListener("input", () => seek(frameSlider.value));
samples.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button) seek(button.dataset.value);
});

function updateLocation() {
  if (location.protocol === "file:") return;
  const url = new URL(location.href);
  const layers = sceneButtons.filter(pressed).map(button => button.dataset.scene);
  if (layers.length) url.searchParams.set("scene", layers.join(","));
  else url.searchParams.delete("scene");
  const view = instruments.dataset.view;
  if ((url.searchParams.get("clip") ?? "") !== clipPicker.value) url.searchParams.delete("frame");
  const enabled = Object.keys(soundLayers).filter(id => !soundLayers[id].hidden && pressed(soundLayers[id]));
  if (enabled.length === 1) url.searchParams.set("solo", enabled[0]);
  else url.searchParams.delete("solo");
  if (view === "both") url.searchParams.delete("view");
  else url.searchParams.set("view", view);
  if (clip) url.searchParams.set("clip", clipPicker.value);
  else if (view === "both") url.searchParams.set("clip", "corner");
  else url.searchParams.delete("clip");
  history.replaceState(null, "", url);
}

function changeClip(next) {
  if (clip === next) {
    if (clip) updateSampleButtons();
    if (clip?.cues || clip?.run) showFrame(frameSlider.valueAsNumber);
    return;
  }
  pause();
  if (!clip) originalFrame = frameSlider.valueAsNumber;
  clip = next;
  fps = clip?.fps ?? 60;
  lastFrame = (clip?.count ?? 780) - 1;
  frameSlider.max = lastFrame;
  document.querySelector("#duration").textContent = ((lastFrame + 1) / fps).toFixed(2);
  instruments.toggleAttribute("data-comparison", !!clip && !clip.cornerAt);
  instruments.style.setProperty("--record-height", Math.min(10, (clip?.after ?? clip?.before ?? []).length + 1) * 34 + 36);
  panel.removeAttribute("data-warning");
  unit.value = clip?.unit ?? "mph";
  speedometer.unit = unit.value;
  speed.max = unit.value === "mph" ? "999" : "1608";
  indicator.mode = mode.value = "MT";
  currentLap.readOnly = totalLaps.readOnly = !!clip && !clip.cornerAt;
  totalLaps.parentElement.hidden = !!clip && !clip.total && !clip.cornerAt;
  updateSampleButtons();
  showFrame(clip?.start ?? originalFrame);
  centerInstruments();
}

function updateSampleButtons() {
  samples.toggleAttribute("data-opening", !!clip?.cornerAt);
  if (clip) {
    const view = instruments.dataset.view;
    const special = view === "lights" ? clip.lightSamples :
      ["standings", "laps"].includes(view) ? clip.raceSamples : null;
    samples.replaceChildren(...(special ?? clip.samples).map(([frame, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.value = frame;
      button.textContent = label + " ";
      button.appendChild(document.createElement("span")).textContent = (frame / fps).toFixed(2) + "초";
      return button;
    }));
  } else samples.replaceChildren(...originalSamples);
  selectButton(samples, frameSlider.value);
}

function updateClipPicker(view, key = clipPicker.value) {
  const choices = Object.entries(reviewClips).filter(([, item]) => item.views.includes(view));
  document.querySelector("#clip-settings").hidden = !choices.length;
  clipPicker.replaceChildren();
  if (view === "start") key = "launch";
  else if (view==="mfd") {
    if(!reviewClips[key]?.run) key="laguna";
  }
  else {
    if (key === "launch") key = "lap2";
    clipPicker.add(new Option("오텀 링 · 첫 코너", ""));
  }
  for (const [id, item] of choices) clipPicker.add(new Option(item.label, id));
  const selected = choices.find(([id]) => id === key);
  clipPicker.value = selected?.[0] ?? "";
  changeClip(selected?.[1] ?? null);
}

clipPicker.addEventListener("change", () => {
  changeClip(reviewClips[clipPicker.value] ?? null);
  if (clip?.run) {history.replaceState(null,"","#bumper"); applyLayout();}
  updateScene();
  updateLocation();
});

function centerInstruments() {
  // Reserve the same center line even when a vertical scrollbar is visible.
  stage.scrollLeft = Math.max(0, (stage.scrollWidth - stage.offsetWidth) / 2);
  if (instruments.dataset.view === "both") stage.scrollTop = stage.scrollHeight;
  if (instruments.dataset.view === "center") stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
}

new ResizeObserver(centerInstruments).observe(stage);

function filterLights() {
  const selected = instruments.dataset.view === "lights" ? lightSelect.value : "all";
  for (const light of lights) {
    const name = light.getAttribute("kind") || light.getAttribute("side");
    light.hidden = selected !== "all" && name !== selected;
  }
  const lamp = selectedLamp();
  lampState.parentElement.hidden = !lamp || selected === "headlamp" || selected === "brake";
  lampState.value = lamp?.getAttribute("state") ?? "off";
  lightCaption.textContent = selected === "all" ? "ABS" : "표시 상태";
  sideState.parentElement.hidden = !["all", "left", "right"].includes(selected);
  centerInstruments();
}

function showView(view, clipKey) {
  instruments.dataset.view = view;
  const groups = {
    left: ["tires", "fuel", "left"],
    center: ["panel", "steer", "revs", "speed", "gear", "pedals", "center"]
  };
  const parts = groups[view] || [view];
  for (const part of document.querySelectorAll("[data-part]")) {
    part.hidden = view !== "both" && !part.dataset.part.split(" ").some(name => parts.includes(name));
  }
  document.querySelector("#vehicle-settings").hidden = !parts.includes("tires") && !parts.includes("fuel");
  document.querySelector("#light-settings").hidden = view !== "lights";
  mapSettings.hidden = view !== "map";
  mapPages.parentElement.hidden = mapSettings.hidden;
  if (mapSettings.hidden) mapFooter.setAttribute("pages", "5");
  else mapFooter.setAttribute("pages", mapPages.value);
  overviewSettings.hidden = view !== "overview";
  windSettings.hidden = view !== "wind";
  raceSettings.hidden = view !== "standings";
  rivalSettings.hidden = view !== "rivals";
  rivalTags.hidden = view !== "rivals";
  if(view==="center" && bumperActive()) document.querySelector(".fuel-stack").hidden=false;
  updateClipPicker(view, clipKey);
  updateScene();
  if (!rivalTags.hidden) {
    const frame = frameSlider.valueAsNumber;
    showRivals(frame, raceSample(frame).entries);
  }
  timerSettings.hidden = view !== "timer";
  recordsSettings.hidden = view !== "records";
  lapSettings.hidden = view !== "laps" && view !== "records";
  recordTime.parentElement.hidden = view !== "records";
  const raceView = view === "standings" || view === "laps";
  const timingView = view === "timer" || view === "records";
  for (const button of originalSamples) {
    button.hidden = button.hasAttribute("data-race-sample") !== raceView ||
      button.hasAttribute("data-timing-sample") !== timingView ||
      button.hasAttribute("data-rival-sample") !== (view === "rivals");
  }
  if (view === "wind") {
    for (const layer of [windArrow, windReading]) {
      layer.hidden = false;
      overviewSettings.querySelector(`[data-layer="${layer.dataset.layer}"]`).setAttribute("aria-pressed", "true");
    }
  }
  refreshMap(autumnFrame(clip, frameSlider.valueAsNumber));
  filterLights();
}

function bindLayers(settings, root, onChange) {
  const buttons = settings.querySelectorAll("[data-layer]");
  for (const button of buttons) {
    const layer = root.querySelector(`[data-layer="${button.dataset.layer}"]`);
    button.addEventListener("click", () => {
      const hidden = layer.toggleAttribute("hidden");
      button.setAttribute("aria-pressed", String(!hidden));
      onChange?.();
    });
  }
  settings.querySelector("button:not([data-layer])").addEventListener("click", () => {
    for (const layer of root.querySelectorAll("[data-layer]")) layer.removeAttribute("hidden");
    for (const button of buttons) button.setAttribute("aria-pressed", "true");
    onChange?.();
  });
}

const syncMapLayers = () => refreshMap(autumnFrame(clip, frameSlider.valueAsNumber));
mapPages.addEventListener("change", () => mapFooter.setAttribute("pages", mapPages.value));
bindLayers(mapSettings, trackMap, syncMapLayers);
bindLayers(overviewSettings, document.querySelector(".course-group"), syncMapLayers);
bindLayers(timerSettings, lapTimer);
bindLayers(recordsSettings, lapRecord);

rivalPicker.addEventListener("change", () => {
  focusRival();
  centerInstruments();
});
const tagButtons = rivalSettings.querySelectorAll("[data-tag]");
function setTagLayer(button, visible) {
  button.setAttribute("aria-pressed", String(visible));
  rivalTags.classList.toggle("hide-" + button.dataset.tag, !visible);
}
for (const button of tagButtons) {
  button.addEventListener("click", () => setTagLayer(button, button.getAttribute("aria-pressed") !== "true"));
}
document.querySelector("#reset-rivals").addEventListener("click", () => {
  for (const button of tagButtons) setTagLayer(button, true);
});

function setRacePart(button, visible) {
  button.setAttribute("aria-pressed", String(visible));
  instruments.classList.toggle("hide-" + button.dataset.section, !visible);
}

const raceButtons = raceSettings.querySelectorAll("[data-section]");
for (const button of raceButtons) {
  button.addEventListener("click", () => setRacePart(button, button.getAttribute("aria-pressed") !== "true"));
}
document.querySelector("#reset-race").addEventListener("click", () => {
  for (const button of raceButtons) setRacePart(button, true);
});
lapSettings.addEventListener("input", () => {
  editReadout();
  updateLaps();
});
lapSettings.addEventListener("change", () => {
  if (!currentLap.value || !totalLaps.value) resetLaps();
});
document.querySelector("#reset-laps").addEventListener("click", resetLaps);

windSettings.addEventListener("input", () => {
  editReadout();
  updateWind();
});
document.querySelector("#reset-wind").addEventListener("click", resetWind);

lightSelect.addEventListener("change", filterLights);
lampState.addEventListener("change", () => {
  editReadout();
  selectedLamp()?.setAttribute("state", lampState.value);
});
sideState.addEventListener("change", () => {
  editReadout();
  setSide(sideState.value);
});

bindButtons("#view", view => {
  showView(view,clip?.run?clipPicker.value:undefined);
  updateLocation();
});

if (Array.from(document.querySelectorAll("#view button")).some(button => button.dataset.value === initialView)) {
  selectButton(document.querySelector("#view"), initialView);
  showView(initialView, initialClip);
}

function applyLayout() {
  // Keep bookmarks made before the switch was renamed.
  const alternate = !webDriving && (location.hash === "#alternate" || location.hash === "#horizontal");
  const circular=location.hash==="#bumper" || (!location.hash && clip?.run);
  setDriveCluster(alternate?"alternate":circular?"bumper":"original");
}

bindButtons("#layout", layout => {
  history.replaceState(null, "", "#" + layout);
  applyLayout();
});
window.addEventListener("hashchange", applyLayout);
applyLayout();

bindButtons("#zoom", zoom => {
  if (zoom === "fit") instruments.style.removeProperty("--hud-scale");
  else instruments.style.setProperty("--hud-scale", zoom + "px");
  centerInstruments();
});

surface.addEventListener("click", () => {
  surface.setAttribute("aria-pressed", String(stage.classList.toggle("bonnet")));
});

// Keep both instrument types in sync while editing a paused reading.
function refreshDials(event){
  if(!bumperActive()) return;
  if(event.target.id==="revs"){
    const reference=clip?.shift??8000;
    const rpm=revBar.level?reference*(.85+.14*revBar.level/100):0;
    if(currentRun) currentRun={...currentRun,rpm};
    updateRound(frameSlider.valueAsNumber,rpm);
  } else updateRound(frameSlider.valueAsNumber);
}
for (const type of ["input","change"]) document.querySelector(".controls").addEventListener(type,event=>{
  if(["speed","unit","revs"].includes(event.target.id)) refreshDials(event);
});
function editReadout() {
  pause();
  selectButton(samples, "");
}

for (const control of controls) {
  control.input.addEventListener("input", () => {
    const listen = ["revs", "throttle"].includes(control.input.id) ||
      (pressed(soundLayers.tires) && ["steer", "brake"].includes(control.input.id));
    const before = listen ? manualReading() : null;
    editReadout();
    if (control.input.id === "revs") revBar.removeAttribute("shift-off");
    setInput(control, control.input.valueAsNumber);
    if (listen) audition(before);
    if (control.input.id === "fuel") fuel.setWarning(fuelWarning.value === "low");
  });
}

speed.addEventListener("input", () => {
  const listen = pressed(soundLayers.tires);
  const before = listen ? manualReading() : null;
  editReadout();
  if (speed.value === "") return;
  speedometer.displaySpeed = Math.max(0, Math.min(Number(speed.max), speed.valueAsNumber));
  if (listen) audition(before);
});
speed.addEventListener("change", () => {
  speed.value = speedometer.displaySpeed;
});
unit.addEventListener("change", () => {
  speedometer.unit = unit.value;
  speed.max = unit.value === "mph" ? "999" : "1608";
  speed.value = speedometer.displaySpeed;
});
gear.addEventListener("change", () => {
  const before = manualReading();
  editReadout();
  indicator.removeAttribute("blink-off");
  indicator.gear = gear.value;
  suggested.disabled = gear.value === "R" || gear.value === "N";
  audition(before);
});
suggested.addEventListener("change", () => {
  editReadout();
  indicator.setRecommendation(Number(suggested.value) || null);
});
mode.addEventListener("change", () => {
  indicator.mode = mode.value;
});

fuelWarning.addEventListener("change", () => {
  editReadout();
  fuel.setWarning(fuelWarning.value === "low");
});
damageSetting.addEventListener("change", () => {
  editReadout();
  const part = damageSetting.value;
  tires.setDamage(part === "front" ? reviewClips.contact.vehicle.damage : part === "none" ? [] : [part]);
});
heatSetting.addEventListener("change", () => {
  editReadout();
  for (const wheel of Object.keys(HudTires.wheels)) {
    tires.setHeat(wheel, heatSetting.value === "all" || heatSetting.value === wheel ? 1 : 0);
  }
});
for (const input of compounds) {
  input.addEventListener("input", () => {
    editReadout();
    tires.setAttribute(input.id, input.value);
  });
  input.addEventListener("change", () => {
    input.value = input.value.trim().toUpperCase() || input.defaultValue;
    tires.setAttribute(input.id, input.value);
  });
}
distance.addEventListener("input", () => {
  editReadout();
  if (distance.value !== "") odometer.value = distance.valueAsNumber;
});
distance.addEventListener("change", () => {
  distance.value = odometer.value.toFixed(1);
});

const initialFrame = Number(initialParams.get("frame"));
if (initialParams.has("frame") && Number.isInteger(initialFrame) && initialFrame >= 0 && initialFrame <= lastFrame) {
  showFrame(initialFrame);
} else if (!clip) showFrame(frameSlider.valueAsNumber);

document.fonts.load("70px Michroma").then(() => {
  if (clip?.cues && !startSignal.hidden) drawStart(frameSlider.valueAsNumber);
});
