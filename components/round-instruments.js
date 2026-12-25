// A shared polar scale keeps the speed and engine faces independent of the
// shift strip. Values are physical readings until the final display conversion.
const RoundInstrument = (() => {
  const bound = (v,max=1)=>Math.min(max,Math.max(0,Number(v)||0));
  const sweep = (v,max)=>270*bound(v/max);
  const point = (r,a)=>[Math.cos(a*Math.PI/180)*r,Math.sin(a*Math.PI/180)*r].map(v=>v.toFixed(2));
  const arc = (r,a,b)=>`M${point(r,a)}A${r},${r} 0 ${b-a>180?1:0} 1 ${point(r,b)}`;
  function speed(kmh,unit) {
    const mph=unit==="mph";
    return {value:Math.abs(kmh)/(mph?1.609344:1),limit:mph?200:280,step:mph?20:40,unit};
  }
  function tach(rpm,shift) {
    // On the 8k faces the arc is already red at about 6250 even when the
    // separate upshift strip is dark. Fit the green-channel falloff first.
    const hot=.32*bound((rpm-5100)/650)+.68*bound((rpm-5750)/500);
    return {value:rpm/1000,limit:Math.max(8,Math.ceil(shift/1000)),step:1,
      hot,redline:shift/1000,unit:"×1000 rpm"};
  }
  function scale({unit,step,limit,redline}) {
    let marks="";
    const divisions=unit==="km/h"?4:5;
    const count=limit/step*divisions;
    for(let i=0;i<=count;i++){
      const a=135+270*i/count;
      const [x,y]=point(91,a);
      const minor=i%divisions!==0;
      marks+=`<path d="M${point(113,a)}L${point(minor?108:103,a)}" opacity="${minor?.42:.92}"/>`;
      if(!minor) marks+=`<text x="${x}" y="${y}">${step*i/divisions}</text>`;
    }
    const band=redline?`<path stroke="#ff3950" stroke-width="3" d="${arc(111,135+sweep(.96*redline,limit),405)}"/>`:"";
    const edge=arc(117,135,405);
    return `<svg viewBox="-128 -128 256 256" class="round-face" aria-hidden="true">
      <circle r="122" fill="rgb(0 0 0 / 29%)"/>
      <g stroke="currentColor" stroke-width="1.4" fill="none">
        <path d="${edge}" opacity=".4"/>${marks}${band}
        <path d="${edge}" pathLength="270" class="dial-level" stroke-width="6"/>
        <path class="dial-end" stroke-width="3" d="M102 0h21"/>
      </g><text y="-58" class="dial-unit">${unit}</text></svg>`;
  }
  class Dial extends HTMLElement {
    paint(face) {
      const {unit,value,limit,hot=0,redline}=face;
      const key=unit+"-"+limit+"-"+redline;
      if(key!==this.key){
        this.key=key;
        this.querySelector(".round-face")?.remove();
        this.insertAdjacentHTML("afterbegin",scale(face));
        this.line=this.querySelector(".dial-level");
        this.end=this.querySelector(".dial-end");
        this.setAttribute("role","img");
      }
      const a=sweep(value,limit);
      const color=`rgb(${242-18*hot} ${243-233*hot} ${245-212*hot})`;
      this.line.setAttribute("stroke-dasharray",a+" 271");
      this.end.setAttribute("transform","rotate("+(135+a)+")");
      for(const part of [this.line,this.end]) part.setAttribute("stroke",color);
    }
  }
  class SpeedDial extends Dial {
    update(kmh,unit) {
      const s=speed(kmh,unit);
      this.paint(s);
      this.setAttribute("aria-label",Math.round(s.value)+" "+s.unit);
    }
  }
  class Tachometer extends Dial {
    update(rpm,shift) {
      this.paint(tach(rpm,shift));
      this.setAttribute("aria-label",Math.round(rpm)+" rpm");
    }
  }
  class Boost extends HTMLElement {
    update(kpa) {
      this.hidden=kpa==null;
      if(this.hidden) return;
      if(!this.line){
        this.setAttribute("role","img");
        const marks=Array.from({length:16},(_,i)=>`<path d="M${point(37,i*18+90)}L${point(i%5?34:29,i*18+90)}"/>`).join("");
        this.innerHTML=`<svg viewBox="-60 -65 120 126" aria-hidden="true">
          <g fill="none" stroke="currentColor"><path d="${arc(38,90,360)}" opacity=".57"/>${marks}
          <path class="boost-level" stroke-width="5"/></g>
          <text x="-50">0</text><text y="-50">1</text><text x="50">2</text><text y="50">−1</text>
          <text class="pressure-unit" x="9" y="15">×100 kPa</text></svg>`;
        this.line=this.querySelector(".boost-level");
      }
      const end=90+.9*bound(kpa+100,300);
      this.line.setAttribute("d",end===180?"":arc(38,Math.min(180,end),Math.max(180,end)));
      this.setAttribute("aria-label",kpa+" kPa");
    }
  }
  class Balance extends HTMLElement {
    update(value) {
      this.hidden=value==null;
      if(this.hidden || this.value===value) return;
      this.value=value;
      const bias=bound(5+value,10)-5;
      this.setAttribute("aria-label","브레이크 밸런스 "+bias);
      this.innerHTML=`<div class="mfd-heading">Brake Balance</div>
        <svg viewBox="-138 -112 276 154" aria-hidden="true">
         <path fill="none" stroke="#f3255c" d="${arc(100,210,330)}" stroke-width="4"/>
         <g fill="none" stroke="white" stroke-width="14">
           ${Array.from({length:11},(_,i)=>`<path d="M0 -94v8" opacity="${i===5+bias?1:.12}" transform="rotate(${(i-5)*11})"/>`).join("")}
         </g>
         <g fill="white">
           <circle cy="-56" r="11" fill="#0005"/><circle cy="23" r="11" fill="#0005"/>
           <path d="M-5 -52L0 -61L5 -52Z M-5 19L0 28L5 19Z"/>
         </g>
         <text x="-87" y="-15">FRONT</text><text x="87" y="-15">REAR</text>
         <text y="-13" class="bias-value">${bias}</text>
        </svg>`;
    }
  }
  class Best extends HTMLElement {
    update(data) {
      this.hidden=!data;
      if(!data || data===this.source) return;
      this.source=data;
      this.innerHTML='<div class="mfd-heading">Session Best</div><div class="sector-list"></div>';
      for(const [label,time,delta,invalid] of data){
        const row=document.createElement("div");
        if(label==="BEST") row.className="best";
        if(invalid) row.className="invalid";
        for(const text of [label,time,delta??""]){
          const item=document.createElement("span");
          item.textContent=text;
          row.append(item);
        }
        if(delta) row.lastChild.className=delta.startsWith("-")?"ahead":delta.startsWith("+")?"behind":"equal";
        this.lastChild.append(row);
      }
    }
  }
  customElements.define("hud-speed-dial",SpeedDial);
  customElements.define("hud-tachometer",Tachometer);
  customElements.define("hud-boost",Boost);
  customElements.define("hud-brake-balance",Balance);
  customElements.define("hud-session-best",Best);
  return {speed,tach,sweep};
})();
