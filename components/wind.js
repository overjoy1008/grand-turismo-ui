class HudWindArrow extends HTMLElement {
  static observedAttributes = ["direction"];

  connectedCallback() {
    if (!this.arrow) {
      this.setAttribute("role", "img");
      this.innerHTML = `
        <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
          <path d="M16 1L26 19H21V30H11V19H6Z"/>
        </svg>`;
      this.arrow = this.querySelector("svg");
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.arrow) this.render();
  }

  render() {
    const degrees = Number(this.getAttribute("direction"));
    const direction = Number.isFinite(degrees) ? (degrees % 360 + 360) % 360 : 0;
    this.arrow.style.transform = `rotate(${direction}deg)`;
    this.setAttribute("aria-label", `풍향 위에서 시계 방향 ${direction}도`);
  }
}

class HudWindSpeed extends HTMLElement {
  static observedAttributes = ["value"];

  connectedCallback() {
    if (!this.number) {
      this.setAttribute("role", "img");
      this.innerHTML = '<span class="wind-value"></span><span class="wind-unit">m/s</span>';
      this.number = this.querySelector(".wind-value");
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.number) this.render();
  }

  render() {
    const reading = Number(this.getAttribute("value"));
    const speed = (Number.isFinite(reading) ? Math.max(0, reading) : 0).toFixed(1);
    this.number.textContent = speed;
    this.setAttribute("aria-label", `풍속 초속 ${speed}미터`);
  }
}

customElements.define("hud-wind-arrow", HudWindArrow);
customElements.define("hud-wind-speed", HudWindSpeed);
