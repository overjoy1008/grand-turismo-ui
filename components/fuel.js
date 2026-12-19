class HudFuel extends HTMLElement {
  static observedAttributes = ["level", "low"];

  connectedCallback() {
    if (!this.arc) {
      this.setAttribute("role", "meter");
      this.setAttribute("aria-label", "연료");
      this.setAttribute("aria-valuemin", "0");
      this.setAttribute("aria-valuemax", "100");
      this.innerHTML = `
        <svg viewBox="0 0 108 50" aria-hidden="true">
          <g fill="none" stroke="currentColor">
            <path d="M16 40A38 38 0 0 1 92 40" stroke-width="1" opacity=".43"/>
            <path d="M16 40A38 38 0 0 1 92 40" stroke-width="4" class="fuel-arc" pathLength="100"/>
            <path d="M15 39H26M82 39H93M54 3V12" stroke-width="1.5"/>
            <path d="M28 14L32 18M80 14L76 18" stroke-width="1.2"/>
          </g>
          <g fill="currentColor" text-anchor="middle" font-size="12.5">
            <text x="5.5" y="43">E</text>
            <text x="102.5" y="43">F</text>
          </g>
          <circle class="fuel-alert" cx="54" cy="40" r="16"/>
          <g class="fuel-pump">
          <path fill="currentColor" fill-rule="evenodd"
            d="M45.5 49V47.5H47V32Q47 31 48 31H55Q56 31 56 32V47.5H57.5V49Z
               M48.5 32.5H54.5V37.5H48.5Z"/>
          <path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"
            d="M55 38H56.5Q58 38 58 40V44Q58 46 60 46T62 44V35.5L58 31.5M60 34V36L62 37"/>
          </g>
        </svg>`;
      this.arc = this.querySelector(".fuel-arc");
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.arc) this.render();
  }

  get level() {
    const value = Number(this.getAttribute("level") ?? 100);
    return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 100;
  }

  set level(value) {
    this.setAttribute("level", value);
  }

  // A zero capacity (e.g. a non-fuel vehicle) is not an empty tank.
  setTank(remaining, capacity, low = false, phaseMs = 0) {
    if (!Number.isFinite(remaining) || !Number.isFinite(capacity) || capacity <= 0) return false;
    this.level = 100 * remaining / capacity;
    this.setWarning(low, phaseMs);
    return true;
  }

  // Phase zero is the brightest part of the 500 ms cycle. Only the pump
  // fades. The short red arc stays visible until all the fuel is gone.
  static pulse(phaseMs) {
    const t = ((phaseMs % 500) + 500) % 500;
    const distance = Math.min(1, Math.abs(250 - t) / 125);
    return 1 - (1 - distance) ** 2;
  }

  setWarning(low, phaseMs = 0) {
    this.toggleAttribute("low", Boolean(low));
    this.style.setProperty("--pump-strength", HudFuel.pulse(phaseMs));
  }

  render() {
    const warn = this.hasAttribute("low") || this.level === 0;
    this.toggleAttribute("warning", warn);
    this.arc.setAttribute("stroke-dasharray", this.level + " 100");
    this.setAttribute("aria-valuenow", this.level);
    this.setAttribute("aria-valuetext", this.level + "%" + (warn ? ", 연료 부족" : ""));
  }
}

customElements.define("hud-fuel", HudFuel);
