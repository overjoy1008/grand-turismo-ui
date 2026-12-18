class HudCountryFlag extends HTMLElement {
  static observedAttributes = ["country"];
  static countries = {
    GB: ["영국", `<path fill="#18366a" d="M0 0H27V18H0Z"/>
      <path stroke="white" stroke-width="4" d="M0 0L27 18M0 18L27 0"/>
      <path stroke="#cc1928" stroke-width="1.5" d="M0 0L12 8M15 10L27 18M0 18L12 10M15 8L27 0"/>
      <path stroke="white" stroke-width="6" d="M0 9H27M13.5 0V18"/>
      <path stroke="#c9172b" stroke-width="3.2" d="M0 9H27M13.5 0V18"/>`],
    CH: ["스위스", `<path fill="#dd100c" d="M0 0H27V18H0Z"/>
      <path stroke="white" stroke-width="4" d="M7.5 9H19.5M13.5 3V15"/>`],
    PL: ["폴란드", `<path fill="#f6f5f1" d="M0 0H27V9H0Z"/>
      <path fill="#df201b" d="M0 9H27V18H0Z"/>`]
  };

  connectedCallback() {
    this.setAttribute("role", "img");
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  render() {
    const code = this.getAttribute("country");
    const [country, art] = HudCountryFlag.countries[code] || ["국적 미표시", ""];
    this.setAttribute("aria-label", country);
    this.innerHTML = `<svg viewBox="0 0 27 18" aria-hidden="true">${art}</svg>`;
  }
}

class HudRaceGap extends HTMLElement {
  static observedAttributes = ["milliseconds", "kind"];

  connectedCallback() {
    this.setAttribute("role", "img");
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  set milliseconds(ms) {
    if (ms == null) this.removeAttribute("milliseconds");
    else if (this.getAttribute("milliseconds") !== String(ms)) this.setAttribute("milliseconds", ms);
  }

  render() {
    const kind = this.getAttribute("kind");
    const label = {leader: "선두", ahead: "앞차", behind: "뒤차"}[kind];
    const ms = this.getAttribute("milliseconds");
    const known = ms !== null && Number.isFinite(Number(ms));
    const value = known ? (Math.abs(Number(ms)) / 1000).toFixed(3) : "";
    const text = known ? (Number(ms) < 0 ? "- " : "+ ") + value : kind === "leader" ? "--.--" : "--:--.---";
    this.innerHTML = "<span></span>";
    this.firstElementChild.textContent = text;
    this.setAttribute("aria-label", `${label}와의 차이 ${known ? value + "초" : "미집계"}`);
  }
}

class HudDriverRow extends HTMLElement {
  connectedCallback() {
    if (this.flag) return;
    this.setAttribute("role", "listitem");
    this.innerHTML = `
      <span class="driver-place" data-race-part="number"><b></b></span>
      <span class="driver-info">
        <span class="driver-name" data-race-part="name"></span>
        <hud-country-flag data-race-part="flag"></hud-country-flag>
      </span>`;
    this.number = this.querySelector("b");
    this.driver = this.querySelector(".driver-name");
    this.flag = this.querySelector("hud-country-flag");
  }

  setDriver(rank, {name, country}, selected) {
    this.number.textContent = rank;
    this.driver.textContent = name;
    if (this.flag.getAttribute("country") !== country) this.flag.setAttribute("country", country);
    this.toggleAttribute("selected", selected);
    if (selected) this.setAttribute("aria-current", "true");
    else this.removeAttribute("aria-current");
  }
}

class HudStandings extends HTMLElement {
  connectedCallback() {
    if (this.gaps) return;
    this.setAttribute("role", "list");
    this.setAttribute("aria-label", "현재 순위표");
    this.gaps = {};
    for (const kind of ["ahead", "leader", "behind"]) {
      const gap = document.createElement("hud-race-gap");
      gap.setAttribute("kind", kind);
      gap.dataset.racePart = kind === "leader" ? "leader" : "intervals";
      this.gaps[kind] = gap;
    }
  }

  setRace(state) {
    const {entries, position} = state;
    if (this.entries !== entries || this.position !== position) {
      while (this.childElementCount > entries.length) this.lastElementChild.remove();
      entries.forEach((entry, index) => {
        if (!this.children[index]) this.append(document.createElement("hud-driver-row"));
        this.children[index].setDriver(index + 1, entry, index + 1 === position);
      });
      if (this.position !== position) this.children[position - 1].append(...Object.values(this.gaps));
      this.entries = entries;
      this.position = position;
    }
    for (const kind of ["ahead", "leader", "behind"]) this.gaps[kind].milliseconds = state[kind];
    this.gaps.leader.toggleAttribute("compact", state.compact);
  }
}

customElements.define("hud-country-flag", HudCountryFlag);
customElements.define("hud-race-gap", HudRaceGap);
customElements.define("hud-driver-row", HudDriverRow);
customElements.define("hud-standings", HudStandings);
