// Percent lit, then percent of the high-RPM colour. Measured on the Monza
// ribbon, independently of the cyan shift flashes (references/validation.md).
const revColorStops = [[50, 0], [55, 9], [60, 30], [65, 48], [70, 71], [75, 88], [82, 93], [100, 100]];

class HudRevBar extends HTMLElement {
  static observedAttributes = ["level"];

  connectedCallback() {
    this.setAttribute("role", "meter");
    this.setAttribute("aria-label", "RPM 게이지");
    this.setAttribute("aria-valuemin", "0");
    this.setAttribute("aria-valuemax", "100");
    this.resize ??= new ResizeObserver(([entry]) => {
      const pixels = entry.devicePixelContentBoxSize?.[0]?.inlineSize;
      this.sizeTicks(pixels ?? Math.round(entry.contentRect.width * devicePixelRatio));
    });
    const hiDpi = "devicePixelContentBoxSize" in ResizeObserverEntry.prototype;
    this.resize.observe(this, { box: hiDpi ? "device-pixel-content-box" : "content-box" });
    this.render();
  }

  disconnectedCallback() {
    this.resize.disconnect();
  }

  sizeTicks(width) {
    if (!width || width === this.ribbonWidth) return;
    this.ribbonWidth = width;
    // Snap each column independently. Rounding belongs in the gaps, never
    // in the stroke width. Both end ticks fit completely inside the ribbon.
    const count = 80;
    const stroke = Math.max(1, Math.round(width * 1.8 / 396));
    const marks = Array.from({ length: count }, (_, i) => {
      const x = Math.round(i * (width - stroke) / (count - 1));
      return `M${x} 0h${stroke}v1h-${stroke}Z`;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 1" preserveAspectRatio="none"><path shape-rendering="crispEdges" d="${marks.join("")}"/></svg>`;
    this.style.setProperty("--rev-columns", `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  get level() {
    return Math.max(0, Math.min(100, Number(this.getAttribute("level")) || 0));
  }

  set level(value) {
    this.setAttribute("level", value);
  }

  // upshiftRpm is the car's rev-bar reference. It can differ from the limiter.
  // Pass time since crossing the flash threshold for deterministic scrubbing.
  setRPM(rpm, upshiftRpm, flashElapsedMs = 0) {
    const valid = Number.isFinite(rpm) && Number.isFinite(upshiftRpm) && upshiftRpm > 0;
    const level = valid ? (100 * rpm - 85 * upshiftRpm) / (14 * upshiftRpm) * 100 : 0;
    this.level = Math.max(0, Math.min(100, level));
    this.toggleAttribute("shift-off", this.level === 100 && Math.floor(flashElapsedMs / 50) % 2 === 1);
  }

  static colorBlend(level) {
    if (level <= revColorStops[0][0]) return 0;
    const i = revColorStops.findIndex(([x]) => x >= level);
    const [x, a] = revColorStops[i - 1];
    const [end, b] = revColorStops[i];
    return a + (b - a) * (level - x) / (end - x);
  }

  render() {
    const level = this.level;
    this.setAttribute("aria-valuenow", level);
    this.setAttribute("aria-valuetext", level === 100 ? "100%, 변속 시점" : level + "%");
    this.style.setProperty("--rev-width", level + "%");
    this.style.setProperty("--rev-blend", HudRevBar.colorBlend(level) + "%");
    this.classList.toggle("shift", level === 100);
  }
}

customElements.define("hud-rev-bar", HudRevBar);
