class HudOdometer extends HTMLElement {
  static observedAttributes = ["value"];

  connectedCallback() {
    this.setAttribute("role", "img");
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  get value() {
    const value = Number(this.getAttribute("value")) || 0;
    return Math.round(Math.max(0, Math.min(999999.9, value)) * 10) / 10;
  }

  set value(value) {
    this.setAttribute("value", value);
  }

  render() {
    const reading = this.value.toFixed(1);
    this.setAttribute("aria-label", "주행거리 " + reading);
    const digits = document.createElement("span");
    digits.textContent = reading.padStart(8, "0");
    this.replaceChildren(digits);
  }
}

customElements.define("hud-odometer", HudOdometer);
