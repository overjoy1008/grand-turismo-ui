class HudSideSignal extends HTMLElement {
  static observedAttributes = ["side", "active"];

  connectedCallback() {
    this.setAttribute("role", "img");
    this.innerHTML = `
      <svg viewBox="0 0 64 70" aria-hidden="true">
        <circle cx="16" cy="53" r="16" fill="rgb(0 0 0 / 6%)"/>
        <path fill="rgb(255 255 255 / 10%)" d="M5 53L17 43V47H25V59H17V63Z"/>
        <g transform="translate(37 31) rotate(45)">
          <path fill="none" stroke="rgb(0 0 0 / 5%)" stroke-width="6"
            d="M-24 0A24 24 0 0 1 24 0M-15 0A15 15 0 0 1 15 0"/>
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
    this.setAttribute("aria-label", side + " 측면 표시 " + (this.hasAttribute("active") ? "작동" : "꺼짐"));
  }
}

customElements.define("hud-side-signal", HudSideSignal);
