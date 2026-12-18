function lapTimeParts(value) {
  const ms = Math.max(0, Math.trunc(Number(value)) || 0);
  return {
    minutes: String(Math.floor(ms / 60000)),
    seconds: String(Math.floor(ms / 1000) % 60).padStart(2, "0"),
    fraction: String(ms % 1000).padStart(3, "0")
  };
}

class HudLapTimer extends HTMLElement {
  static observedAttributes = ["milliseconds"];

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
        </svg>`;
      [this.minutes, this.seconds, this.fraction] = this.querySelectorAll("text");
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
    this.setAttribute("aria-label", `랩 타이머 ${minutes}:${seconds}.${fraction}`);
  }
}

class HudLapRecord extends HTMLElement {
  static observedAttributes = ["lap", "milliseconds"];

  connectedCallback() {
    if (!this.number) {
      this.setAttribute("role", "img");
      this.innerHTML = `
        <span class="record-lap" data-layer="number"><b></b></span>
        <span class="record-plate" data-layer="plate"></span>
        <span class="record-time" data-layer="time">
          <svg viewBox="0 0 90 32" aria-hidden="true">
            <path d="M13 16.5h5v2h-5z M21 16.5h5v2h-5z
              M29.4 13.2h2.2v2.5h-2.2z M29.4 19.9h2.2v2.5h-2.2z
              M35 16.5h5v2h-5z M43 16.5h5v2h-5z M51.4 19.9h2.2v2.5h-2.2z
              M57 16.5h5v2h-5z M65 16.5h5v2h-5z M73 16.5h5v2h-5z"/>
          </svg>
          <span></span>
        </span>`;
      this.number = this.querySelector("b");
      this.reading = this.querySelector(".record-time span");
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.number) this.render();
  }

  render() {
    const lap = this.getAttribute("lap") || "1";
    this.number.textContent = lap;
    let time = "";
    if (this.hasAttribute("milliseconds")) {
      const { minutes, seconds, fraction } = lapTimeParts(this.getAttribute("milliseconds"));
      time = `${minutes.padStart(2, "0")}:${seconds}.${fraction}`;
    }
    this.reading.textContent = time;
    this.setAttribute("aria-label", `${lap}랩 ${time || "기록 대기 중"}`);
  }
}

customElements.define("hud-lap-timer", HudLapTimer);
customElements.define("hud-lap-record", HudLapRecord);
