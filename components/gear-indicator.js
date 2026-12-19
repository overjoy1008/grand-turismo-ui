class HudGearIndicator extends HTMLElement {
  static observedAttributes = ["gear", "suggested", "mode", "blink-off"];

  // GT7's 0x90 byte uses 0 for reverse and F for no suggestion. The manual
  // component API also accepts "N", which is not inferred from that byte.
  setGearByte(byte, blinkOff = false) {
    if (!Number.isInteger(byte) || byte < 0 || byte > 255) throw new RangeError("gear byte");
    this.gear = (byte & 15) || "R";
    const target = byte >> 4;
    this.setRecommendation(target === 15 ? null : target, blinkOff);
  }

  setRecommendation(value, blinkOff = false) {
    if (this.suggested !== value) this.suggested = value;
    this.toggleAttribute("blink-off", Boolean(this.suggested && blinkOff));
  }

  connectedCallback() {
    if (!this.current) {
      this.setAttribute("role", "img");
      this.current = document.createElement("span");
      this.current.className = "gear-current";
      this.modeLabel = document.createElement("span");
      this.modeLabel.className = "gear-mode";
      this.target = document.createElement("span");
      this.target.className = "gear-target";
      this.replaceChildren(this.current, this.modeLabel, this.target);
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.current) this.render();
  }

  get gear() {
    const value = (this.getAttribute("gear") || "N").toUpperCase();
    if (value === "-1" || value === "R") return "R";
    return /^[1-9]$/.test(value) ? value : "N";
  }

  set gear(value) {
    this.setAttribute("gear", value);
  }

  get suggested() {
    const value = this.getAttribute("suggested");
    return /^[1-9]$/.test(value) ? Number(value) : null;
  }

  set suggested(value) {
    if (value == null) this.removeAttribute("suggested");
    else this.setAttribute("suggested", value);
  }

  get mode() {
    return this.getAttribute("mode") === "AT" ? "AT" : "MT";
  }

  set mode(value) {
    this.setAttribute("mode", value);
  }

  render() {
    const gear = this.gear;
    const suggested = this.suggested;
    const showTarget = Number(gear) > 0 && suggested !== null;
    this.current.textContent = gear;
    this.modeLabel.textContent = this.mode;
    this.target.textContent = showTarget ? String(suggested) : "";

    const description = { R: "후진", N: "중립" }[gear] || gear + "단";
    const advice = showTarget ? ", 권장 " + suggested + "단" : "";
    this.setAttribute("aria-label", this.mode + " " + description + advice);
  }
}

customElements.define("hud-gear", HudGearIndicator);
