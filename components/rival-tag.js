class HudTagRank extends HTMLElement {
  set rank(value) {
    if (!this.firstElementChild) this.append(document.createElement("b"));
    this.firstElementChild.textContent = value;
  }
}

class HudTagName extends HTMLElement {
  setName(name, width) {
    // Keep the name on one baseline even when the system sans-serif changes.
    this.style.width = width + "em";
    this.innerHTML = `<svg viewBox="0 0 ${width} 40" aria-hidden="true">
      <text x="0" y="29" textLength="${width}" lengthAdjust="spacingAndGlyphs"></text>
    </svg>`;
    this.querySelector("text").textContent = name;
  }
}

class HudRivalTag extends HTMLElement {
  connectedCallback() {
    if (this.badge) return;
    this.setAttribute("role", "img");
    this.innerHTML = `<hud-tag-rank></hud-tag-rank>
      <span class="tag-identity">
        <hud-country-flag></hud-country-flag>
        <hud-tag-name></hud-tag-name>
      </span>`;
    this.badge = this.querySelector("hud-tag-rank");
    this.flag = this.querySelector("hud-country-flag");
    this.nickname = this.querySelector("hud-tag-name");
  }

  setDriver(rank, driver, width) {
    if (this.driver !== driver) {
      this.flag.setAttribute("country", driver.country);
      this.nickname.setName(driver.name, width);
      this.driver = driver;
    }
    this.badge.rank = rank;
    this.setAttribute("aria-label", `${rank}위 ${this.flag.getAttribute("aria-label")} ${driver.name}`);
  }

  place(x, y, height, opacity = 1) {
    this.style.setProperty("--tag-x", x);
    this.style.setProperty("--tag-y", y);
    this.style.setProperty("--tag-scale", height / 40);
    this.style.opacity = opacity;
  }
}

customElements.define("hud-tag-rank", HudTagRank);
customElements.define("hud-tag-name", HudTagName);
customElements.define("hud-rival-tag", HudRivalTag);
