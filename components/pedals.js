class HudPedals extends HTMLElement {
  static observedAttributes = ["brake", "throttle", "brake-red", "throttle-red"];

  connectedCallback() {
    if (!this.meters) {
      this.meters = {};
      for (const [name, label] of [["brake", "브레이크"], ["throttle", "가속"]]) {
        const symbol = name === "brake"
          ? `<path d="M4 2.5Q-1.5 8 4 13.5M16 2.5Q21.5 8 16 13.5"/>
             <circle cx="10" cy="8" r="6.4"/>
             <path d="M7 8h.3M10 8h.3M13 8h.3" stroke-width="1.8"/>`
          : `<path d="M2 1Q6 8 2 15M18 1Q14 8 18 15M6 4l8 8" />
             <circle cx="10" cy="8" r="1.7" fill="currentColor" stroke="none"/>`;
        const meter = document.createElement("div");
        meter.className = "pedal " + name;
        meter.setAttribute("role", "meter");
        meter.setAttribute("aria-label", label);
        meter.setAttribute("aria-valuemin", "0");
        meter.setAttribute("aria-valuemax", "100");
        meter.innerHTML = `
          <span class="pedal-label">${name.toUpperCase()}</span>
          <span class="pedal-value"></span>
          <span class="pedal-track"></span>
          <svg class="pedal-symbol" viewBox="0 0 20 16" aria-hidden="true"
               fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round">
            ${symbol}
          </svg>`;
        this.meters[name] = meter;
        this.appendChild(meter);
      }
    }
    this.render("brake");
    this.render("throttle");
  }

  attributeChangedCallback(name) {
    if (this.meters) this.render(name.split("-")[0]);
  }

  // Use when both signals are available, in percent. An automatic blip can
  // produce white throttle even when the driver has released the pedal.
  setLevels(name, requested, applied = requested) {
    const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
    const white = clamp(Number.isFinite(applied) ? applied : requested);
    const total = Math.max(clamp(requested), white);
    this.setInput(name, total, total - white);
  }

  // The red segment occupies the tip of the filled bar in the footage.
  setInput(name, total, red = 0) {
    if (name !== "brake" && name !== "throttle") return;
    if (Number(this.getAttribute(name)) !== total) this.setAttribute(name, total);
    if (Number(this.getAttribute(name + "-red")) !== red) this.setAttribute(name + "-red", red);
  }

  render(name) {
    const meter = this.meters[name];
    const total = Math.max(0, Math.min(100, Number(this.getAttribute(name)) || 0));
    const red = Math.max(0, Math.min(total, Number(this.getAttribute(name + "-red")) || 0));
    meter.setAttribute("aria-valuenow", total);
    const text = Math.round(total) + "%" + (red ? `, 빨간 구간 ${Math.round(red)}%p 포함` : "");
    meter.setAttribute("aria-valuetext", text);
    meter.querySelector(".pedal-value").textContent = Math.round(total) + "%";
    meter.style.setProperty("--pedal-total", total + "%");
    meter.style.setProperty("--pedal-white", (total - red) + "%");
  }
}

customElements.define("hud-pedals", HudPedals);
