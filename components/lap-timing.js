function lapTimeParts(value) {
  const ms = Number.isFinite(Number(value)) ? Math.max(0, Math.trunc(Number(value))) : 0;
  return {
    minutes: String(Math.floor(ms / 60000)),
    seconds: String(Math.floor(ms / 1000) % 60).padStart(2, "0"),
    fraction: String(ms % 1000).padStart(3, "0")
  };
}

function lapTimeText(ms) {
  const {minutes, seconds, fraction} = lapTimeParts(ms);
  return `${minutes}:${seconds}.${fraction}`;
}

class HudLapTimer extends HTMLElement {
  static observedAttributes = ["milliseconds", "delta", "best", "final-notice"];

  connectedCallback() {
    if (!this.minutes) {
      this.setAttribute("role", "timer");
      this.innerHTML = `
        <svg viewBox="0 0 226 38" aria-hidden="true">
          <rect data-layer="plate" x=".5" y=".5" width="225" height="37" rx="4" fill="black" fill-opacity=".26"/>
          <g class="timer-digits">
            <g data-layer="clock">
              <text x="33.5" y="27.4"></text>
              <path d="M51.5 17.4h2.4v3.3h-2.4z M51.5 24.2h2.4v3.3h-2.4z"/>
              <text x="72 99.25" y="27.4"></text>
            </g>
            <g data-layer="fraction">
              <path d="M117.2 24.2h2.4v3.3h-2.4z"/>
              <text x="137.75 165 192.25" y="27.4"></text>
            </g>
          </g>
        </svg>
        <span class="timer-final" aria-hidden="true">FINAL LAP</span>
        <span class="timer-best" hidden>BEST</span>
        <span class="timer-delta" hidden></span>`;
      [this.minutes, this.seconds, this.fraction] = this.querySelectorAll("text");
      this.badge = this.querySelector(".timer-best");
      this.delta = this.querySelector(".timer-delta");
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.minutes) this.render();
  }

  render() {
    const { minutes, seconds, fraction } = lapTimeParts(this.getAttribute("milliseconds"));
    if (this.minutes.textContent !== minutes) this.minutes.textContent = minutes;
    if (this.seconds.textContent !== seconds) this.seconds.textContent = seconds;
    this.fraction.textContent = fraction;
    const best = this.getAttribute("best");
    const delta = this.hasAttribute("delta") ? Number(this.getAttribute("delta")) : NaN;
    this.badge.hidden = !best;
    this.delta.hidden = !Number.isFinite(delta);
    this.delta.classList.toggle("slower", delta > 0);
    const sign = delta > 0 ? "+ " : delta < 0 ? "− " : "";
    const gap = this.delta.hidden ? "" : sign + (Math.abs(delta) / 1000).toFixed(3);
    if (this.delta.textContent !== gap) this.delta.textContent = gap;
    const label = best === "session" ? "전체 베스트 " : best === "personal" ? "개인 베스트 " : "";
    const finalLap = this.hasAttribute("final-notice") ? "마지막 랩 " : "";
    this.setAttribute("aria-label", `랩 타이머 ${finalLap}${label}${minutes}:${seconds}.${fraction} ${gap}`.trim());
  }
}

class HudLapRecord extends HTMLElement {
  static observedAttributes = ["lap", "milliseconds"];

  connectedCallback() {
    if (!this.columns) {
      this.setAttribute("role", "img");
      this.innerHTML = `
        <div data-layer="number"></div>
        <div data-layer="plate"></div>
        <div data-layer="time"></div>
        <template>
          <svg class="record-dashes" viewBox="0 0 90 32" aria-hidden="true">
            <path d="M13 16.5h5v2h-5z M21 16.5h5v2h-5z
              M29.4 13.2h2.2v2.5h-2.2z M29.4 19.9h2.2v2.5h-2.2z
              M35 16.5h5v2h-5z M43 16.5h5v2h-5z M51.4 19.9h2.2v2.5h-2.2z
              M57 16.5h5v2h-5z M65 16.5h5v2h-5z M73 16.5h5v2h-5z"/>
          </svg>
        </template>`;
      this.columns = Array.from(this.querySelectorAll("[data-layer]"));
      this.dashes = this.querySelector("template").content;
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.columns) this.render();
  }

  // Rows carry their own session classification. A faster invalid lap must
  // never steal the best highlight from a slower valid one.
  setHistory(history) {
    if (this.history === history) return;
    this.history = history;
    if (this.columns) this.render();
  }

  static visibleRows(current, history = []) {
    const previous = history.filter(row => row.lap < current.lap)
      .sort((a, b) => b.lap - a.lap).slice(0, 9);
    return [current, ...previous];
  }

  render() {
    const lap = Math.max(1, Math.trunc(Number(this.getAttribute("lap"))) || 1);
    const current = {lap, ms: this.getAttribute("milliseconds")};
    const rows = HudLapRecord.visibleRows(current, this.history ?? []);
    const fragments = this.columns.map(() => document.createDocumentFragment());
    const labels = [];
    const tones = {session: "전체 베스트", personal: "개인 베스트", invalid: "기록 제외", pit: "피트"};
    for (const row of rows) {
      const [number, plate, time] = fragments.map(() => document.createElement("span"));
      number.className = "record-lap";
      number.appendChild(document.createElement("b")).textContent = row.lap;
      plate.className = "record-plate";
      plate.dataset.tone = row.tone || "normal";
      time.className = "record-time";
      const text = row.ms == null ? "" : lapTimeText(row.ms);
      if (text) time.appendChild(document.createElement("span")).textContent = text;
      else time.append(this.dashes.cloneNode(true));
      if (row.pit) time.appendChild(document.createElement("i")).textContent = "P";
      labels.push([`${row.lap}랩`, text || "기록 대기 중", tones[row.tone], row.pit && "P"].filter(Boolean).join(" "));
      [number, plate, time].forEach((cell, i) => fragments[i].append(cell));
    }
    this.style.setProperty("--rows", rows.length);
    this.columns.forEach((column, i) => column.replaceChildren(fragments[i]));
    this.setAttribute("aria-label", labels.join(", "));
  }
}

customElements.define("hud-lap-timer", HudLapTimer);
customElements.define("hud-lap-record", HudLapRecord);
