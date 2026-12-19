// Standard instrument symbols. Geometry is in a 32 × 32 coordinate system.
const brakeBrackets = '<path d="M6.6 7Q0 16 6.6 25M25.4 7Q32 16 25.4 25"/>';
const steeringWheel = `
  <circle cx="16" cy="16" r="10"/>
  <path d="M6 16H26M16 16V26"/>
  <circle cx="16" cy="16" r="4" stroke="none" fill="currentColor"/>`;
const statusSymbols = {
  abs: ["ABS", `
    ${brakeBrackets}
    <circle cx="16" cy="16" r="10"/>
    <text x="16" y="19.6" text-anchor="middle" textLength="14.5" lengthAdjust="spacingAndGlyphs"
      font-family="Arial, sans-serif" font-weight="bold" font-size="10.1" stroke="none" fill="currentColor">ABS</text>`],
  brake: ["사이드 브레이크", `
    <circle cx="16" cy="16" r="6.5"/>
    <path d="M8.6 9.5Q3 16 8.6 22.5M23.4 9.5Q29 16 23.4 22.5M16 12.8V17.1M16 19.5V19.6"/>`],
  "brake-assist": ["오토 드라이브 제동", `
    ${brakeBrackets}
    <circle cx="16" cy="16" r="10"/>
    <path stroke="none" fill="currentColor" d="M9 15H11V13.4L14.3 16L11 18.6V17H9Z
      M23 15H21V13.4L17.7 16L21 18.6V17H23Z"/>
    <circle cx="16" cy="16" r="1.05" fill="currentColor" stroke="none"/>`],
  wheel: ["오토 드라이브 조향", `<g stroke-width="1.9">${steeringWheel}</g>`],
  headlamp: ["전조등", `
    <path stroke-width="1.35" d="M5.8 10.4H12M5.8 13.2H12M5.8 16H12M5.8 18.8H12M5.8 21.6H12
      M15.2 9.8C29.1 9.8 29.1 22.2 15.2 22.2Q13.5 16 15.2 9.8Z"/>`],
  "steer-assist": ["카운터 스티어 어시스트", `
    <g transform="translate(4 4) scale(.75)" stroke-width="2.5">${steeringWheel}</g>
    <path stroke-width="1.9" stroke-linecap="butt" d="M16 2V6M16 26V30M2 16H6M26 16H30"/>`],
  slip: ["트랙션 컨트롤", `
    <path fill="currentColor" stroke="none" fill-rule="evenodd" d="M6 9H8.5L10.5 6Q11.2 4.7 13 4.7H19Q20.8 4.7 21.5 6L23.5 9H26V11H24V17H21.2V15.2H10.8V17H8V11H6Z
      M10.7 9.5H21.3L19.4 6.4H12.6Z"/>
    <path stroke-width="1.8" d="M12.6 19Q18.3 21 11.2 23.5T10 28M22.3 19Q28 21 20.9 23.5T19.7 28"/>`],
  warning: ["스태빌리티 매니지먼트", `
    <path stroke-linejoin="miter" d="M16 7.2L25 23H7Z"/>
    <path stroke-width="1.8" d="M16 13V18M16 20.4V20.5"/>`]
};

class HudStatusLight extends HTMLElement {
  static observedAttributes = ["kind", "state"];

  connectedCallback() {
    this.setAttribute("role", "img");
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  render() {
    const kind = this.getAttribute("kind");
    const [label, symbol] = statusSymbols[kind] ?? statusSymbols.warning;
    if (this.kind !== kind) {
      this.kind = kind;
      this.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor"
        stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${symbol}</svg>`;
    }
    const state = this.getAttribute("state");
    this.setAttribute("aria-label", label + (state === "active" ? " 작동" : state === "ready" ? " 대기" : " 꺼짐"));
  }
}

customElements.define("hud-status-light", HudStatusLight);
