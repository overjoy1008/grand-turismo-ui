class HudSteering extends HTMLElement {
  static observedAttributes = ["position", "variant"];

  connectedCallback() {
    if (!this.cursor) {
      this.setAttribute("role", "img");
      // Both centers must go through the same subpixel-to-device-pixel transform.
      this.innerHTML = `<svg viewBox="0 0 392 12" aria-hidden="true">
        <circle class="steer-center" cx="196" cy="6" r="2.5"/>
        <circle class="steer-cursor" cx="196" cy="6" r="2.5"/>
      </svg>`;
      this.scale = this.querySelector("svg");
      this.cursor = this.querySelector(".steer-cursor");
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.cursor) this.render();
  }

  get position() {
    return Math.max(-100, Math.min(100, Number(this.getAttribute("position")) || 0));
  }

  set position(value) {
    this.setAttribute("position", value);
  }

  render() {
    const position = this.position;
    const offset = position / 100;
    const alternate = this.getAttribute("variant") === "alternate";
    const span = alternate ? 320 : 392;
    if (this.span !== span) {
      this.span = span;
      this.scale.setAttribute("viewBox", "0 0 " + span + " 12");
      this.cursor.setAttribute("r", alternate ? 3 : 2.5);
    }
    this.cursor.setAttribute("cx", span / 2 * (1 + offset));
    this.cursor.setAttribute("cy", alternate ? 6 : 6 + 14 * offset * offset);
    const direction = position < 0 ? "왼쪽 " : "오른쪽 ";
    this.setAttribute("aria-label", "조향 " + (position ? direction + Math.abs(position) + "%" : "중앙"));
  }
}

customElements.define("hud-steering", HudSteering);
