class HudTires extends HTMLElement {
  static wheels = {
    "front-left": "왼쪽 앞타이어",
    "front-right": "오른쪽 앞타이어",
    "rear-left": "왼쪽 뒤타이어",
    "rear-right": "오른쪽 뒤타이어"
  };
  static damageParts = {
    front: "앞쪽", "front-left": "왼쪽 앞 서스펜션", "front-right": "오른쪽 앞 서스펜션",
    "rear-left": "왼쪽 뒤 서스펜션", "rear-right": "오른쪽 뒤 서스펜션", engine: "엔진"
  };
  static observedAttributes = [...Object.keys(HudTires.wheels), "front-compound", "rear-compound", "damage"];

  connectedCallback() {
    if (!this.meters) {
      this.setAttribute("role", "group");
      this.setAttribute("aria-label", "타이어");
      this.innerHTML = `
        <span class="tire-compound front" aria-hidden="true"></span>
        <svg viewBox="0 0 48 80" aria-hidden="true" class="tire-car">
          <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <path data-zone="front" d="M9 9C13 2 35 2 39 9"/>
            <path d="M8 25V54M40 25V54M8 70Q8 76 13 76H35Q40 76 40 70"/>
          </g>
          <path data-zone="front-left" fill="currentColor" d="M3 13L10 17L3 21Z"/>
          <path data-zone="front-right" fill="currentColor" d="M45 13L38 17L45 21Z"/>
          <path data-zone="rear-left" fill="currentColor" d="M3 57L10 61L3 65Z"/>
          <path data-zone="rear-right" fill="currentColor" d="M45 57L38 61L45 65Z"/>
          <path fill="currentColor" d="M12 23Q15 16 24 18Q33 17 36 23L32 32Q24 29 16 32Z
            M14 62Q24 65 34 62L35 68Q33 71 24 71T13 68Z"/>
          <path data-zone="engine" fill="currentColor" d="M20 36H28V38H26V39H29L31 41V54L28 57H20L17 54V41L19 39H22V38H20Z"/>
        </svg>
        <span class="tire-compound rear" aria-hidden="true"></span>`;
      this.zones = this.querySelectorAll("[data-zone]");
      this.meters = {};
      for (const name of Object.keys(HudTires.wheels)) {
        const meter = document.createElement("span");
        meter.className = "tire-slot " + name.replace("-", " ");
        meter.setAttribute("role", "meter");
        meter.setAttribute("aria-valuemin", "0");
        meter.setAttribute("aria-valuemax", "100");
        this.meters[name] = meter;
        this.append(meter);
      }
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.meters) this.render();
  }

  // The outline is a visual intensity per wheel, not a Celsius scale.
  setHeat(wheel, strength) {
    const meter = this.meters?.[wheel];
    if (!meter) return;
    const heat = Math.max(0, Math.min(1, Number(strength) || 0));
    if (heat === (meter.heat ?? 0)) return;
    meter.heat = heat;
    meter.style.setProperty("--tire-heat", heat);
    this.updateDescription(meter);
  }

  updateDescription(meter) {
    meter.setAttribute("aria-valuetext", meter.getAttribute("aria-valuenow") + "%" + (meter.heat ? ", 온도 상승" : ""));
  }

  // Damage comes from a separate event, never from a low tire bar.
  setDamage(parts, intensity = 1) {
    const value = parts.filter(part => Object.hasOwn(HudTires.damageParts, part)).join(" ");
    if (!value) this.removeAttribute("damage");
    else if (this.getAttribute("damage") !== value) this.setAttribute("damage", value);
    this.style.setProperty("--damage-strength", Math.max(0, Math.min(1, intensity)) * 100 + "%");
  }

  render() {
    const zones = (this.getAttribute("damage") ?? "").split(/\s+/);
    const damaged = [];
    for (const zone of this.zones) {
      const active = zones.includes(zone.dataset.zone);
      zone.classList.toggle("damaged", active);
      if (active) damaged.push(HudTires.damageParts[zone.dataset.zone]);
    }
    this.setAttribute("aria-label", damaged.length ? "타이어, 손상 표시 " + damaged.join(", ") : "타이어");
    for (const axle of ["front", "rear"]) {
      const code = this.getAttribute(axle + "-compound")?.trim().slice(0, 2).toUpperCase() || "CM";
      this.querySelector(".tire-compound." + axle).textContent = code;
      for (const side of ["left", "right"]) {
        const name = axle + "-" + side;
        const value = Number(this.getAttribute(name) ?? 100);
        const level = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 100;
        const meter = this.meters[name];
        meter.style.setProperty("--tire-level", level + "%");
        meter.setAttribute("aria-label", HudTires.wheels[name] + " " + code);
        meter.setAttribute("aria-valuenow", level);
        this.updateDescription(meter);
      }
    }
  }
}

customElements.define("hud-tires", HudTires);
