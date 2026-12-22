class HudCountryFlag extends HTMLElement {
  static observedAttributes = ["country"];
  static countries = {
    SE: ["스웨덴", '<path fill="#006aa7" d="M0 0H27V18H0Z"/><path stroke="#fecc02" stroke-width="3.4" d="M0 9H27M10 0V18"/>'],
    DK: ["덴마크", '<path fill="#c8102e" d="M0 0H27V18H0Z"/><path stroke="white" stroke-width="2.5" d="M0 9H27M9 0V18"/>'],
    BE: ["벨기에", '<path d="M0 0H9V18H0Z"/><path fill="#fdda24" d="M9 0H18V18H9Z"/><path fill="#ef3340" d="M18 0H27V18H18Z"/>'],
    NL: ["네덜란드", '<path fill="#ae1c28" d="M0 0H27V6H0Z"/><path fill="white" d="M0 6H27V12H0Z"/><path fill="#21468b" d="M0 12H27V18H0Z"/>'],
    JP: ["일본", '<path fill="white" d="M0 0H27V18H0Z"/><circle cx="13.5" cy="9" r="5.4" fill="#bc002d"/>'],
    IT: ["이탈리아", '<path fill="#009246" d="M0 0H9V18H0Z"/><path fill="white" d="M9 0H18V18H9Z"/><path fill="#ce2b37" d="M18 0H27V18H18Z"/>'],
    FR: ["프랑스", '<path fill="#002654" d="M0 0H9V18H0Z"/><path fill="white" d="M9 0H18V18H9Z"/><path fill="#ed2939" d="M18 0H27V18H18Z"/>'],
    FI: ["핀란드", '<path fill="white" d="M0 0H27V18H0Z"/><path stroke="#002f6c" stroke-width="5" d="M0 9H27M10 0V18"/>'],
    US: ["미국", `<path fill="white" d="M0 0H27V18H0Z"/>
      <path stroke="#b22234" stroke-width="1.39" d="M0 .7H27M0 3.46H27M0 6.23H27M0 9H27M0 11.77H27M0 14.54H27M0 17.3H27"/>
      <path fill="#3c3b6e" d="M0 0H12V9.7H0Z"/>
      <path stroke="white" stroke-width=".65" stroke-dasharray=".7 1.25" d="M1 1H12M2 3H11M1 5H12M2 7H11M1 9H12"/>`],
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
    const sign = Number(ms) < 0 ? "-" : "+";
    const text = known ? sign + (Math.abs(Number(ms)) >= 10000 ? "" : " ") + value : kind === "leader" ? "--.--" : "--:--.---";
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
  // Source entries are indexed by absolute rank. Leave unseen cars empty
  // rather than inventing drivers between the podium and the player.
  static visibleRows(entries, position, total = entries.length) {
    const first = Math.max(4, Math.min(position - 2, total - 4));
    const rows = [];
    for (let rank = 1; rank <= Math.min(3, total); rank++) rows.push(rank);
    for (let rank = first; rank <= Math.min(first + 4, total); rank++) rows.push(rank);
    return rows.map(rank => ({rank, driver: entries[rank - 1]})).filter(row => row.driver);
  }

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
    const {entries, position, total = entries.length} = state;
    if (this.entries !== entries || this.position !== position || this.total !== total) {
      const rows = HudStandings.visibleRows(entries, position, total);
      const gaps = Object.values(this.gaps);
      for (const gap of gaps) gap.remove();
      this.fastestRow?.remove();
      while (this.childElementCount > rows.length) this.lastElementChild.remove();
      rows.forEach(({rank, driver}, index) => {
        if (!this.children[index]) this.append(document.createElement("hud-driver-row"));
        const row = this.children[index];
        row.setDriver(rank, driver, rank === position);
        row.setAttribute("aria-posinset", rank);
        row.setAttribute("aria-setsize", total);
        if (rank === position) row.append(...gaps);
      });
      this.gaps.ahead.hidden = position === 1;
      this.gaps.behind.hidden = position === total;
      this.toggleAttribute("leading", position === 1);
      this.toggleAttribute("last", position === total);
      if (this.fastestRow && state.fastest) this.append(this.fastestRow);
      this.entries = entries;
      this.position = position;
      this.total = total;
    }
    for (const kind of ["ahead", "leader", "behind"]) {
      this.gaps[kind].milliseconds = kind === "leader" && position === 1 ? null : state[kind];
    }
    this.gaps.leader.toggleAttribute("compact", position === 1 || Boolean(state.compact));
    if (this.fastest !== state.fastest || (state.fastest && !this.fastestRow?.isConnected)) {
      this.fastest = state.fastest;
      this.fastestRow?.remove();
      this.fastestRow = null;
      if (state.fastest) {
        const {driver, ms} = state.fastest;
        this.fastestRow = document.createElement("hud-driver-row");
        this.fastestRow.className = "fastest-lap";
        this.append(this.fastestRow);
        this.fastestRow.setDriver("FL", driver, false);
        this.fastestRow.setAttribute("aria-label", `최속 랩 ${driver.name} ${lapTimeText(ms)}`);
        this.fastestRow.appendChild(document.createElement("span")).textContent = lapTimeText(ms);
      }
    }
  }
}

customElements.define("hud-country-flag", HudCountryFlag);
customElements.define("hud-race-gap", HudRaceGap);
customElements.define("hud-driver-row", HudDriverRow);
customElements.define("hud-standings", HudStandings);
