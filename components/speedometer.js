// kmh is the physical speed. Switching display units never changes it.
class HudSpeedometer extends HTMLElement {
  static observedAttributes = ["kmh", "unit"];

  connectedCallback() {
    if (!this.digits) {
      this.setAttribute("role", "img");
      this.digits = document.createElement("span");
      this.digits.className = "speed-digits";
      this.unitLabel = document.createElement("span");
      this.unitLabel.className = "speed-unit";
      this.replaceChildren(this.digits, this.unitLabel);
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.digits) this.render();
  }

  get kmh() {
    const speed = Number(this.getAttribute("kmh"));
    return Number.isFinite(speed) ? Math.abs(speed) : 0;
  }

  set kmh(value) {
    this.setAttribute("kmh", value);
  }

  get unit() {
    return this.getAttribute("unit") === "mph" ? "mph" : "km/h";
  }

  set unit(value) {
    this.setAttribute("unit", value);
  }

  get displaySpeed() {
    return Math.round(this.unit === "mph" ? this.kmh / 1.609344 : this.kmh);
  }

  set displaySpeed(value) {
    this.kmh = this.unit === "mph" ? value * 1.609344 : value;
  }

  render() {
    const display = String(this.displaySpeed);
    if (display === this.digits.textContent && this.unit === this.unitLabel.textContent) return;

    this.digits.textContent = display;
    this.unitLabel.textContent = this.unit;
    this.setAttribute("aria-label", "속도 " + display + " " + this.unit);
  }
}

customElements.define("hud-speedometer", HudSpeedometer);
