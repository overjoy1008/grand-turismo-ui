class HudRacePosition extends HTMLElement {
  static observedAttributes = ["position", "total"];

  connectedCallback() {
    if (!this.rank) {
      this.setAttribute("role", "img");
      this.innerHTML = `
        <span class="position-plate"><span></span></span>
        <span class="race-caption">POSITION</span>
        <span class="race-count"><i>/</i><b></b></span>`;
      this.rank = this.querySelector(".position-plate span");
      this.total = this.querySelector("b");
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.rank) this.render();
  }

  render() {
    this.rank.textContent = this.getAttribute("position");
    this.total.textContent = this.getAttribute("total");
    this.setAttribute("aria-label", `${this.total.textContent}대 중 ${this.rank.textContent}위`);
  }

  // Derive the flash from the selected frame so that seeking backwards
  // reproduces the same border, even when playback is paused.
  highlight(age) {
    if (age <= 0 || age >= 25) {
      if (this.hasAttribute("flashing")) this.removeAttribute("flashing");
      return;
    }
    this.toggleAttribute("flashing", true);
    const intensity = age <= 6 ? age / 6 : (24 - age) / 18;
    const progress = Math.min(1, age / 24);
    this.style.setProperty("--rank-flash", Math.max(0, intensity * .71));
    this.style.setProperty("--rank-spread", (20 * (2 * progress - progress ** 2)) + "em");
    this.style.setProperty("--rank-outline", .62 * Math.min(1, age / 3) * (1 - progress));
  }
}

class HudLapCounter extends HTMLElement {
  static observedAttributes = ["lap", "total"];

  connectedCallback() {
    if (!this.current) {
      this.setAttribute("role", "img");
      this.innerHTML = `
        <span class="race-caption"></span>
        <span class="race-count"><b></b><i>/</i><b></b></span>`;
      this.caption = this.querySelector(".race-caption");
      [this.current, this.total] = this.querySelectorAll("b");
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.current) this.render();
  }

  render() {
    this.current.textContent = this.getAttribute("lap");
    this.total.textContent = this.getAttribute("total");
    const last = Number(this.current.textContent) > 0 && Number(this.current.textContent) === Number(this.total.textContent);
    this.toggleAttribute("final", last);
    this.caption.textContent = last ? "FINAL LAP" : "LAP";
    this.setAttribute("aria-label", `총 ${this.total.textContent}랩 중 ${this.current.textContent}랩${last ? ", 마지막 랩" : ""}`);
  }
}

customElements.define("hud-race-position", HudRacePosition);
customElements.define("hud-lap-counter", HudLapCounter);
