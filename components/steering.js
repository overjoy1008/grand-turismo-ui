class HudSteering extends HTMLElement {
  static observedAttributes = ["position"];

  connectedCallback() {
    if (!this.cursor) {
      this.setAttribute("role", "img");
      this.cursor = document.createElement("span");
      this.cursor.className = "steer-cursor";
      this.replaceChildren(this.cursor);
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
    // The pointer follows the same shallow arc as the rev strip.
    this.cursor.style.left = (1 + offset) * 50 + "%";
    this.cursor.style.top = "calc(50% + " + 14 * offset * offset + "em)";
    const direction = position < 0 ? "왼쪽 " : "오른쪽 ";
    this.setAttribute("aria-label", "조향 " + (position ? direction + Math.abs(position) + "%" : "중앙"));
  }
}

customElements.define("hud-steering", HudSteering);
