// A road has width in the ground plane. Project both edges, so a distant
// section narrows naturally even when the road changes direction.
class HudTrackRoute extends HTMLElement {
  static projection = { lateral: 1.4, forward: .77, perspective: .0049 };

  connectedCallback() {
    if (this.road) return;
    this.innerHTML = `
      <svg viewBox="-160 -98 320 196" aria-hidden="true" fill="currentColor">
        <path class="map-branch" fill-rule="evenodd"></path>
        <path class="map-road" fill-rule="evenodd"></path>
      </svg>`;
    this.road = this.querySelector(".map-road");
    this.branch = this.querySelector(".map-branch");
  }

  static ribbon(d, width) {
    const curve = document.createElementNS("http://www.w3.org/2000/svg", "path");
    curve.setAttribute("d", d);
    const length = curve.getTotalLength();
    const steps = Math.ceil(length / 2);
    const left = [], right = [];
    for (let i = 0; i <= steps; i++) {
      const t = length * i / steps;
      const p = curve.getPointAtLength(t);
      const a = curve.getPointAtLength(Math.max(0, t - 0.5));
      const b = curve.getPointAtLength(Math.min(length, t + 0.5));
      const k = width / (2 * Math.hypot(b.x - a.x, b.y - a.y));
      const dx = (b.y - a.y) * k;
      const dy = (a.x - b.x) * k;
      left.push([p.x + dx, p.y + dy]);
      right.push([p.x - dx, p.y - dy]);
    }
    return left.concat(right.reverse());
  }

  setCourse({road, branch}) {
    this.roadEdges = HudTrackRoute.ribbon(road, 2.45);
    this.branchEdges = branch ? HudTrackRoute.ribbon(branch, 1.08) : [];
  }

  project([x, y, degrees]) {
    const projection = HudTrackRoute.projection;
    const angle = degrees * Math.PI / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const path = points => {
      if (!points.length) return "";
      let d = "M";
      for (const [u, v] of points) {
        const forward = (x - u) * cos + (y - v) * sin;
        const side = (u - x) * sin + (y - v) * cos;
        const depth = Math.max(0.15, 1 + projection.perspective * forward);
        d += (projection.lateral * side / depth).toFixed(2) + " " + (-projection.forward * forward / depth).toFixed(2) + " ";
      }
      return d + "Z";
    };
    this.road.setAttribute("d", path(this.roadEdges));
    this.branch.setAttribute("d", path(this.branchEdges));
  }

  // Invert the local view so both maps use the same five moving samples.
  static toCourse([x, y, degrees], offsets) {
    const projection = HudTrackRoute.projection;
    const angle = degrees * Math.PI / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const positions = [];
    for (let i = 0; i < offsets.length; i += 3) {
      const dy = offsets[i + 1];
      const forward = -dy / (projection.forward + projection.perspective * dy);
      const side = offsets[i] * (1 + projection.perspective * forward) / projection.lateral;
      positions.push(x - forward * cos + side * sin, y - forward * sin - side * cos,
        degrees + offsets[i + 2] - 90);
    }
    return positions;
  }
}

class HudTrackMarker extends HTMLElement {
  connectedCallback() {
    if (this.firstElementChild) return;
    this.setAttribute("aria-hidden", "true");
    this.innerHTML = `
      <svg viewBox="0 0 18 16">
        <path fill="var(--map-base)" d="M9 0L18 15H0Z"/>
        <path fill="var(--map-side)" d="M9 0L0 15L9 6Z"/>
        <path fill="var(--map-facet)" d="M9 0V6L18 15Z"/>
        <path fill="var(--map-edge)" d="M9 0L10 5.6L18 15L9 7L0 15L8 5.6Z"/>
        <path fill="white" opacity=".62" d="M9 2L9.9 5.8L9 6.6L8.1 5.8Z"/>
      </svg>`;
  }

  static placeGroup(group, positions, overhead = false, radar = false) {
    while (group.childElementCount > positions.length / 3) group.lastElementChild.remove();
    for (let i = 0; i < positions.length; i += 3) {
      let marker = group.children[i / 3];
      if (!marker) {
        marker = document.createElement("hud-track-marker");
        group.append(marker);
      }
      const [x, y, direction] = positions.slice(i, i + 3);
      marker.place(x, y, direction, overhead || radar);
      if (radar) {
        const radius = Math.hypot(x, y);
        const opacity = Math.min(.96, (139 - radius) / 40, (45 + y) / 19);
        marker.style.opacity = Math.max(0, opacity);
      } else if (marker.style.opacity) marker.style.removeProperty("opacity");
    }
  }

  place(x, y, heading, overhead = false) {
    if (overhead) {
      this.style.transform = `translate(${x}em, ${y}em) rotate(${heading}deg)`;
      return;
    }
    const scale = 0.92 + y * 0.006;
    // The arrows are foreshortened as they swing across the road.
    const side = Math.sin(heading * Math.PI / 180) ** 2;
    const width = scale * (1 + .15 * side);
    const height = scale * (.87 - .35 * side);
    this.style.transform = `translate(${x}em, ${y}em) scale(${width}, ${height}) rotate(${heading}deg)`;
  }
}

class HudMapFooter extends HTMLElement {
  static observedAttributes = ["page", "pages"];

  connectedCallback() {
    if (!this.firstElementChild) {
      this.innerHTML = `
        <span class="map-title" data-layer="title">Track Map</span>
        <span class="map-arrows" data-layer="arrows" aria-hidden="true"><i></i><i></i></span>
        <span class="map-dots" data-layer="pages" role="img"></span>`;
    }
    this.render();
  }

  attributeChangedCallback() {
    if (this.firstElementChild) this.render();
  }

  render() {
    const dots = this.querySelector(".map-dots");
    const count = Math.max(1, Math.min(9, Math.trunc(Number(this.getAttribute("pages"))) || 5));
    while (dots.children.length > count) dots.lastElementChild.remove();
    while (dots.children.length < count) dots.append(document.createElement("i"));
    const page = Math.max(1, Math.min(dots.children.length, Math.round(Number(this.getAttribute("page"))) || 1));
    Array.from(dots.children).forEach((dot, i) => dot.classList.toggle("current", i === page - 1));
    dots.setAttribute("aria-label", dots.children.length + "페이지 중 " + page + "페이지");
  }
}

class HudTrackMap extends HTMLElement {
  connectedCallback() {
    if (this.route) return;
    this.setAttribute("role", "group");
    this.setAttribute("aria-label", "주변 트랙 맵");
    this.innerHTML = `
      <div class="map-window">
        <hud-track-route data-layer="road"></hud-track-route>
        <div class="map-reticle" data-layer="reticle" aria-hidden="true"></div>
        <div class="map-traffic" data-layer="traffic"></div>
        <hud-track-marker data-layer="player"></hud-track-marker>
      </div>
      <hud-map-footer page="1"></hud-map-footer>`;
    this.route = this.querySelector("hud-track-route");
    this.traffic = this.querySelector(".map-traffic");
    this.footer = this.querySelector("hud-map-footer");
  }

  setScene(camera, rivals, radar = false, switching = false) {
    this.toggleAttribute("switching", switching);
    if (this.hasAttribute("radar") !== radar) {
      this.toggleAttribute("radar", radar);
      this.setAttribute("aria-label", radar ? "주변 차량 레이더" : "주변 트랙 맵");
      this.footer.querySelector(".map-title").textContent = radar ? "Radar" : "Track Map";
    }
    const page = radar && !switching ? "2" : "1";
    if (this.footer.getAttribute("page") !== page) this.footer.setAttribute("page", page);
    if (!radar && !this.route.hidden) this.route.project(camera);
    if (!this.traffic.hidden) HudTrackMarker.placeGroup(this.traffic, rivals, false, radar);
  }
}

customElements.define("hud-track-route", HudTrackRoute);
customElements.define("hud-track-marker", HudTrackMarker);
customElements.define("hud-map-footer", HudMapFooter);
customElements.define("hud-track-map", HudTrackMap);
