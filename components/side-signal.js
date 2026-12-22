class HudSideSignal extends HTMLElement {
  static observedAttributes = ["side", "active", "level"];

  connectedCallback() {
    this.setAttribute("role", "img");
    this.innerHTML = `
      <svg viewBox="0 0 64 70" aria-hidden="true">
        <circle cx="16" cy="53" r="16" fill="rgb(0 0 0 / 6%)"/>
        <path fill="rgb(255 255 255 / 10%)" d="M5 53L17 43V47H25V59H17V63Z"/>
        <g transform="translate(37 31) rotate(45)">
          <g fill="none" stroke="rgb(0 0 0 / 5%)" stroke-width="6">
            <path class="outer" d="M-24 0A24 24 0 0 1 24 0"/>
            <path class="inner" d="M-15 0A15 15 0 0 1 15 0"/>
          </g>
          <path fill="currentColor" d="M-9 0A9 9 0 0 1 9 0Z"/>
        </g>
      </svg>`;
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  render() {
    const side = this.getAttribute("side") === "right" ? "오른쪽" : "왼쪽";
    const level = this.hasAttribute("active") ? Number(this.getAttribute("level")) || 1 : 0;
    this.setAttribute("aria-label", side + " 측면 표시 " + (level ? level + "단계" : "꺼짐"));
  }
}

customElements.define("hud-side-signal", HudSideSignal);
