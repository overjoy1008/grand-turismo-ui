// The visible high-rev band has no RPM numbers. Its range is 0–100% lit.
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

  render() {
    const level = this.level;
    this.setAttribute("aria-valuenow", level);
    this.setAttribute("aria-valuetext", level === 100 ? "100%, 변속 시점" : level + "%");
    this.style.setProperty("--rev-width", level + "%");
    const t = Math.max(0, Math.min(1, (level - 50) / 32));
    this.style.setProperty("--rev-blend", t * t * (3 - 2 * t) * 100 + "%");
    this.classList.toggle("shift", level === 100);
  }
}

customElements.define("hud-rev-bar", HudRevBar);
