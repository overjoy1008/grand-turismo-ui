// Readouts sampled from the 60 fps clip in references/source.json.
// Each pair records the first frame that shows the new speed in mph.
const speedChanges = [
  [0, 24], [2, 25], [7, 26], [12, 27], [17, 28], [22, 29], [27, 30],
  [33, 31], [38, 32], [43, 33], [48, 34], [54, 35], [59, 36], [65, 37],
  [71, 38], [77, 39], [83, 40], [90, 41], [98, 42], [106, 43], [145, 44],
  [153, 45], [161, 46], [170, 47], [178, 48], [187, 49], [196, 50],
  [205, 51], [214, 52], [223, 53], [232, 54], [242, 55], [251, 56],
  [261, 57], [271, 58], [281, 59], [291, 60], [302, 61], [312, 62],
  [324, 63], [331, 62], [343, 61], [351, 60], [359, 59], [366, 58],
  [372, 57], [379, 56], [385, 55], [391, 54], [396, 53], [401, 52],
  [406, 51], [411, 50], [416, 49], [421, 48], [426, 47], [431, 46],
  [436, 45], [440, 44], [446, 43], [451, 42], [457, 41], [463, 40],
  [469, 39], [474, 38], [480, 37], [485, 36], [492, 35], [499, 34],
  [507, 33], [515, 32], [527, 31], [555, 32], [558, 33], [560, 34],
  [561, 35], [563, 36], [565, 37], [567, 36], [580, 35], [598, 34],
  [614, 33], [637, 34], [650, 35], [658, 36], [664, 37], [671, 38],
  [684, 40], [691, 41], [697, 42], [704, 43], [711, 44], [718, 45],
  [749, 46], [756, 47], [763, 48], [769, 49], [776, 50]
];
const gearChanges = [[0, 1], [114, 2], [455, 1], [723, 2]];
// The last odometer digit changes once, on zero-based frame 304.
const distanceChanges = [[0, 0.7], [304, 0.8]];
const suggestionIntervals = [
  [51, 311], [313, 320], [322, 329], [331, 338], [340, 347], [349, 356],
  [358, 365], [367, 374], [376, 383], [385, 392], [394, 401], [403, 410],
  [412, 419], [421, 427], [430, 436], [439, 445], [448, 454], [457, 463],
  [466, 472], [475, 481], [484, 490], [493, 499], [503, 507], [773, 780, 2]
];

const speedometer = document.querySelector("hud-speedometer");
const indicator = document.querySelector("hud-gear");
const revBar = document.querySelector("hud-rev-bar");
const steering = document.querySelector("hud-steering");
const pedals = document.querySelector("hud-pedals");
const tires = document.querySelector("hud-tires");
const fuel = document.querySelector("hud-fuel");
const odometer = document.querySelector("hud-odometer");
const distance = document.querySelector("#distance");
const compounds = document.querySelectorAll('#vehicle-settings input[type="text"]');
const lights = document.querySelectorAll("hud-status-light, hud-side-signal");
const absLamp = document.querySelector('hud-status-light[kind="abs"]');
const signals = document.querySelectorAll("hud-side-signal");
const lightSelect = document.querySelector("#light");
const absState = document.querySelector("#abs-state");
const sideState = document.querySelector("#side-state");
const trackMap = document.querySelector("hud-track-map");
const courseMap = document.querySelector("hud-course-map");
const mapSettings = document.querySelector("#map-settings");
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
const fps = 60;
const lastFrame = Number(frameSlider.max);
let animationId = null;

// Expand the short traces once so that scrubbing backwards and playing
// forwards both land on the same reading for every video frame.
function expandTrace(points, precision = 1) {
  const values = new Float64Array(lastFrame + 1);
  for (let i = 1; i < points.length; i++) {
    const [start, from] = points[i - 1];
    const [end, to] = points[i];
    for (let frame = start; frame <= end; frame++) {
      const value = from + (to - from) * (frame - start) / (end - start);
      values[frame] = Math.round(value * precision) / precision;
    }
  }
  return values;
}

const traces = Object.fromEntries(
  Object.entries(inputTraces).map(([name, points]) => [name, expandTrace(points, name === "steer" ? 10 : 1)])
);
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
  if (output.value === label) return;
  output.value = label;
  const progress = (value - Number(input.min)) / (Number(input.max) - Number(input.min));
  input.style.setProperty("--progress", progress * 100 + "%");
  input.setAttribute("aria-valuetext", output.value);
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

function setLights(abs, side) {
  if (absLamp.getAttribute("state") !== abs) absLamp.setAttribute("state", abs);
  for (const signal of signals) {
    signal.toggleAttribute("active", signal.getAttribute("side") === side);
  }
  if (absState.value !== abs) absState.value = abs;
  if (sideState.value !== side) sideState.value = side;
}

function refreshMap(frame) {
  if (trackMap.hidden && courseMap.hidden) return;
  const camera = sampleAtFrame(mapCamera, frame);
  const rivals = sampleAtFrame(mapTraffic, frame);
  if (!trackMap.hidden) trackMap.setScene(camera, rivals);
  if (!courseMap.hidden) {
    const [x, y, degrees] = camera;
    courseMap.setScene([x, y, degrees - 90], HudTrackRoute.toCourse(camera, rivals));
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
  const total = Math.max(1, Math.min(99, Math.round(totalLaps.valueAsNumber)));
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
  if (currentLap.value === currentLap.defaultValue && totalLaps.value === totalLaps.defaultValue && !recordTime.value) return;
  currentLap.value = currentLap.defaultValue;
  totalLaps.value = totalLaps.defaultValue;
  recordTime.value = "";
  updateLaps();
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
  const state = raceSample(frame);
  if (racePosition.getAttribute("position") !== String(state.position)) {
    racePosition.setAttribute("position", state.position);
  }
  racePosition.highlight(state.changeAge);
  standings.setRace(state);
  if (!rivalTags.hidden) showRivals(frame, state.entries);
  const timing = timingSample(frame);
  lapTimer.setAttribute("milliseconds", timing.milliseconds);
  lapRecord.toggleAttribute("blink-off", !timing.visible);
}

function showFrame(frame) {
  resetWind();
  resetLaps();
  showRace(frame);
  refreshMap(frame);
  const mph = speedChanges.findLast(([start]) => start <= frame)[1];
  const current = gearChanges.findLast(([start]) => start <= frame)[1];
  const reading = distanceChanges.findLast(([start]) => start <= frame)[1];
  const suggestion = suggestionIntervals.find(([start, end]) => frame >= start && frame < end);
  const advised = suggestion ? suggestion[2] ?? 1 : null;
  const abs = absIntervals.some(([start, end]) => frame >= start && frame < end);
  const side = sideIntervals.find(([start, end]) => frame >= start && frame < end);
  setLights(abs ? "active" : "ready", side?.[2] ?? "none");
  if (speedometer.kmh !== mph * 1.609344) speedometer.kmh = mph * 1.609344;
  if (indicator.gear !== String(current)) indicator.gear = current;
  if (indicator.suggested !== advised) indicator.suggested = advised;
  if (odometer.value !== reading) odometer.value = reading;
  if (distance.valueAsNumber !== reading) distance.value = reading.toFixed(1);
  for (const input of compounds) {
    if (input.value !== input.defaultValue) input.value = input.defaultValue;
    if (tires.getAttribute(input.id) !== input.value) tires.setAttribute(input.id, input.value);
  }
  revBar.toggleAttribute("shift-off", shiftLightOff.some(([start, end]) => frame >= start && frame < end));
  for (const control of controls) {
    const name = control.input.id;
    // All four tire bars and the fuel arc stay full throughout this clip.
    const value = traces[name]?.[frame] ?? Number(control.input.defaultValue);
    setInput(control, value, traces[name + "Red"]?.[frame]);
  }
  speed.value = speedometer.displaySpeed;
  gear.value = indicator.gear;
  suggested.value = indicator.suggested ?? "";
  suggested.disabled = false;
  frameSlider.value = frame;
  frameSlider.style.setProperty("--progress", (frame / lastFrame * 100) + "%");
  time.value = (frame / fps).toFixed(2).padStart(5, "0");
  selectButton(samples, String(frame));
}

function pause() {
  cancelAnimationFrame(animationId);
  animationId = null;
  play.classList.remove("playing");
  play.title = "재생";
  play.setAttribute("aria-label", play.title);
}

play.addEventListener("click", () => {
  if (animationId !== null) {
    pause();
    return;
  }

  const frame = Number(frameSlider.value);
  const firstFrame = frame === lastFrame ? 0 : frame;
  const startTime = performance.now();
  play.classList.add("playing");
  play.title = "일시 정지";
  play.setAttribute("aria-label", play.title);
  function step(now) {
    const elapsed = Math.max(0, now - startTime);
    const nextFrame = firstFrame + Math.floor(elapsed * fps / 1000);
    showFrame(Math.min(nextFrame, lastFrame));
    if (nextFrame >= lastFrame) pause();
    else animationId = requestAnimationFrame(step);
  }
  animationId = requestAnimationFrame(step);
});

function seek(value) {
  pause();
  showFrame(Number(value));
}

frameSlider.addEventListener("input", () => seek(frameSlider.value));
bindButtons("#samples", seek);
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
  absState.parentElement.hidden = !["all", "abs"].includes(selected);
  sideState.parentElement.hidden = !["all", "left", "right"].includes(selected);
  centerInstruments();
}

function showView(view) {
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
  overviewSettings.hidden = view !== "overview";
  windSettings.hidden = view !== "wind";
  raceSettings.hidden = view !== "standings";
  rivalSettings.hidden = view !== "rivals";
  rivalTags.hidden = view !== "rivals";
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
  for (const button of samples.querySelectorAll("button")) {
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
  refreshMap(frameSlider.valueAsNumber);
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

const syncMapLayers = () => refreshMap(frameSlider.valueAsNumber);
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
  for (const part of document.querySelectorAll(`[data-race-part="${button.dataset.section}"]`)) {
    part.classList.toggle("race-part-muted", !visible);
  }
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
for (const select of [absState, sideState]) {
  select.addEventListener("change", () => {
    editReadout();
    setLights(absState.value, sideState.value);
  });
}

bindButtons("#view", view => {
  showView(view);
  // Local file URLs may only change their fragment via replaceState.
  if (location.protocol === "file:") return;
  const url = new URL(location.href);
  if (view === "both") url.searchParams.delete("view");
  else url.searchParams.set("view", view);
  history.replaceState(null, "", url);
});

const initialView = new URLSearchParams(location.search).get("view");
if (Array.from(document.querySelectorAll("#view button")).some(button => button.dataset.value === initialView)) {
  selectButton(document.querySelector("#view"), initialView);
  showView(initialView);
}

function applyLayout() {
  // Keep bookmarks made before the switch was renamed.
  const alternate = location.hash === "#alternate" || location.hash === "#horizontal";
  const variant = alternate ? "alternate" : "original";
  selectButton(document.querySelector("#layout"), variant);
  steering.setAttribute("variant", variant);
  pedals.setAttribute("layout", alternate ? "horizontal" : "vertical");
  centerInstruments();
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

function editReadout() {
  pause();
  selectButton(samples, "");
}

for (const control of controls) {
  control.input.addEventListener("input", () => {
    editReadout();
    if (control.input.id === "revs") revBar.removeAttribute("shift-off");
    setInput(control, control.input.valueAsNumber);
  });
}

speed.addEventListener("input", () => {
  editReadout();
  if (speed.value === "") return;
  speedometer.displaySpeed = Math.max(0, Math.min(Number(speed.max), speed.valueAsNumber));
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
  editReadout();
  indicator.gear = gear.value;
  suggested.disabled = gear.value === "R" || gear.value === "N";
});
suggested.addEventListener("change", () => {
  editReadout();
  indicator.suggested = suggested.value || null;
});
mode.addEventListener("change", () => {
  indicator.mode = mode.value;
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

showFrame(Number(frameSlider.value));
