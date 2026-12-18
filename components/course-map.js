// North on the display stays fixed. Heading is clockwise from the top.
class HudCourseMap extends HTMLElement {
  connectedCallback() {
    if (this.player) return;
    this.setAttribute("role", "group");
    this.setAttribute("aria-label", "전체 트랙 맵");
    this.innerHTML = `
      <svg viewBox="0 22 228 232" fill="none" stroke="currentColor" aria-hidden="true">
        <path data-layer="branch" stroke-width="1.45"/>
        <path data-layer="road" stroke-linejoin="round" stroke-width="4.25"/>
        <path data-layer="splits" stroke="rgb(0 0 0 / 40%)" stroke-width="1.45"/>
      </svg>
      <div class="course-cars">
        <div data-layer="traffic"></div>
        <hud-track-marker data-layer="player"></hud-track-marker>
      </div>`;
    this.player = this.querySelector('[data-layer="player"]');
    this.traffic = this.querySelector('[data-layer="traffic"]');
  }

  setCourse(course) {
    for (const path of this.querySelectorAll("path[data-layer]")) {
      path.setAttribute("d", course[path.dataset.layer] || "");
    }
  }

  setScene([x, y, heading], rivals) {
    this.player.place(x, y, heading, true);
    if (!this.traffic.hidden) HudTrackMarker.placeGroup(this.traffic, rivals, true);
  }
}

customElements.define("hud-course-map", HudCourseMap);
