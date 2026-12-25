if (webDriving) (() => {
  document.title = "오텀 링 · 직접 운전";
  const game = new SimulatorCar(DrivePath);
  const shell = document.createElement("div");
  shell.id = "driving";
  shell.innerHTML = `
    <button class="drive-pause" aria-label="일시정지" hidden>Ⅱ</button>
    <div class="drive-touch" hidden>
      <div><button data-key="KeyA" aria-label="왼쪽">◀</button><button data-key="KeyD" aria-label="오른쪽">▶</button></div>
      <div><button data-key="KeyS">제동</button><button data-key="KeyW">가속</button></div>
    </div>
    <div class="drive-mfd" hidden role="group" aria-label="범퍼형 다기능 표시">
      <button data-action="KeyJ" aria-label="이전 페이지">◀</button>
      <button data-action="KeyI" aria-label="뒤쪽 제동 비중 증가">＋</button>
      <button data-action="KeyK" aria-label="앞쪽 제동 비중 증가">−</button>
      <button data-action="KeyL" aria-label="다음 페이지">▶</button>
    </div>
    <div class="drive-sheet" role="dialog" aria-labelledby="drive-title">
      <section>
        <div class="drive-heading">
          <div><small>1.24 km  ·  6 LAPS</small><h1 id="drive-title">오텀 링</h1></div>
          <svg viewBox="0 22 228 232" aria-hidden="true"><path d="${mapCourse.road}"/><circle cx="138" cy="234" r="10"/></svg>
        </div>
        <div class="drive-keys">
          <span><kbd>W</kbd> 가속</span><span><kbd>S</kbd> 제동</span><span><kbd>A</kbd><kbd>D</kbd> 조향</span>
          <span><kbd>P</kbd> 일시정지</span><span><kbd>T</kbd> 복귀</span><span><kbd>Enter</kbd> 재시작</span>
        </div>
        <p class="drive-mfd-help"><b>J / L</b> 이전·다음 페이지　 <b>I / K</b> 밸런스 조절<br>지도 → 레이더 → 구간 기록 → 브레이크 밸런스</p>
        <details><summary>변속 · 후진 · 사운드</summary>
          <p>Q / E 감단·증단　 M 자동·수동　 R 후진<br>Space 핸드브레이크　 Tab 페이지 전환</p>
          <div class="drive-layers">${["엔진","변속","타이어","출발음"].map((n,i)=>`<button data-layer-id="${i}" aria-pressed="true">${i+1} ${n}</button>`).join("")}</div>
        </details>
        <div class="drive-actions"><a href="./?clip=lap2&scene=track,bonnet#original">미리보기</a>
          <button class="drive-view">V · 보닛</button>
          <button class="drive-restart" hidden>다시 시작</button>
          <button class="drive-start" disabled>준비 중…</button>
        </div>
      </section>
    </div>`;
  document.body.append(shell);
  const pick = name=>shell.querySelector(".drive-"+name);
  const sheet=pick("sheet"), start=pick("start"), restart=pick("restart");
  const touch=pick("touch"), pauseButton=pick("pause");
  const layers=[...shell.querySelectorAll("[data-layer-id]")];
  const held=new Set(), pointers=new Map(), sources=new Set();
  let ready=false,running=false,context,audioEnd=0,last=0,elapsed=0,sequence=0;
  function queue(samples) {
    if(!running || !samples.length || context?.state!=="running") return;
    const audio=context.createBuffer(2,samples.length/2,Powertrain.rate);
    const l=audio.getChannelData(0),r=audio.getChannelData(1);
    for(let i=0;i<audio.length;i++) {
      l[i]=samples[2*i]/32768;
      r[i]=samples[2*i+1]/32768;
    }
    const node=context.createBufferSource();
    node.buffer=audio;
    node.connect(context.destination);
    sources.add(node);
    node.onended=()=>sources.delete(node);
    if(audioEnd<context.currentTime+.004) audioEnd=context.currentTime+.055;
    node.start(audioEnd);
    audioEnd+=audio.duration;
  }
  function stopAudio() {
    for(const node of sources) node.stop();
    sources.clear();
    audioEnd=0;
  }
  function playDrive(reset=false) {
    if(!ready) return;
    if(reset) {game.reset();stopAudio();}
    try {
      context??=new (window.AudioContext||window.webkitAudioContext)({latencyHint:"interactive"});
      context.resume().catch(()=>{});
    } catch { /* The controls remain usable without an audio device. */ }
    last=performance.now();
    elapsed=0;
    running=true;
    sheet.hidden=true;
    pauseButton.hidden=false;
    touch.hidden=false;
    pick("mfd").hidden=!bumperActive();
    document.activeElement?.blur();
  }
  function pauseDrive() {
    if(!running) return;
    running=false;
    held.clear();
    pointers.clear();
    stopAudio();
    sheet.hidden=false;
    pauseButton.hidden=touch.hidden=true;
    pick("mfd").hidden=true;
    shell.querySelector("h1").textContent="일시정지";
    start.textContent="계속 주행";
    restart.hidden=false;
  }
  function action(code) {
    if(code==="KeyV") return switchView();
    if(code==="Enter") return playDrive(true);
    if(code==="KeyP" || code==="Escape") return running?pauseDrive():playDrive();
    if(code.startsWith("Digit")) {
      const i=Number(code.slice(5))-1;
      game.layers^=1<<i;
      layers[i].setAttribute("aria-pressed",String(Boolean(game.layers & (1<<i))));
    }
    if(!running && code==="KeyW") playDrive();
    if(!running) return;
    if(code==="KeyM") game.auto=!game.auto;
    if(code==="KeyE") game.shiftKey=1;
    if(code==="KeyQ") game.shiftKey=-1;
    if(bumperActive()){
      if(code==="KeyJ") game.changePage(-1);
      if(code==="Tab" || code==="KeyL") game.changePage(1);
      if(code==="KeyI") game.adjustBias(1);
      if(code==="KeyK") game.adjustBias(-1);
    } else if(code==="Tab") game.radar=!game.radar;
    if(code==="KeyT") game.recover();
  }
  function viewLabel(){
    pick("view").textContent="V · "+(bumperActive()?"범퍼":"보닛");
    pick("view").title=bumperActive()?"보닛으로 전환":"범퍼로 전환";
    pick("mfd-help").hidden=!bumperActive();
    pick("mfd").hidden=!running || !bumperActive();
    shell.querySelector(".drive-actions a").hash=bumperActive()?"bumper":"original";
  }
  function switchView(){
    const view=bumperActive()?"original":"bumper";
    history.replaceState(null,"","#"+view);
    setDriveCluster(view);
    viewLabel();
  }
  pick("view").onclick=switchView;
  for(const b of pick("mfd").querySelectorAll("button")){
    b.onpointerdown=e=>{e.preventDefault();action(b.dataset.action);};
    b.onclick=e=>{if(!e.detail) action(b.dataset.action);};
  }
  viewLabel();
  start.onclick=()=>playDrive();
  restart.onclick=()=>playDrive(true);
  pauseButton.onclick=pauseDrive;
  layers.forEach((b,i)=>b.onclick=()=>action("Digit"+(i+1)));
  const aliases={ArrowUp:"KeyW",ArrowDown:"KeyS",ArrowLeft:"KeyA",ArrowRight:"KeyD"};
  const keys=new Set(["KeyW","KeyA","KeyS","KeyD","KeyR","Space","KeyE","KeyQ","KeyM","KeyT","KeyP","Escape","Tab","Enter","Digit1","Digit2","Digit3","Digit4"]);
  for(const key of ["KeyV","KeyJ","KeyL","KeyI","KeyK"]) keys.add(key);
  window.addEventListener("keydown",e=>{
    const code=aliases[e.code]??e.code;
    if(e.ctrlKey || e.metaKey || e.altKey || !keys.has(code)) return;
    if(!running && (code==="Tab" || (code==="Space"||code==="Enter") && e.target.matches("button,summary,a"))) return;
    e.preventDefault();
    held.add(code);
    if(!e.repeat) action(code==="Tab" && bumperActive() && e.shiftKey ? "KeyJ" : code);
  });
  window.addEventListener("keyup",e=>held.delete(aliases[e.code]??e.code));
  for(const button of touch.querySelectorAll("button")) {
    button.onpointerdown=e=>{
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,button.dataset.key);
      button.classList.add("engaged");
    };
    button.onlostpointercapture=button.onpointercancel=button.onpointerup=e=>{
      pointers.delete(e.pointerId);
      button.classList.remove("engaged");
    };
  }
  window.addEventListener("blur",pauseDrive);
  document.addEventListener("visibilitychange",()=>{if(document.hidden) pauseDrive();});
  const padKeys={0:"KeyE",2:"KeyQ",9:"KeyP",12:"KeyM",13:"KeyT",15:"Tab"};
  const bumperKeys={0:"KeyE",2:"KeyQ",4:"KeyM",5:"KeyT",9:"KeyP",12:"KeyI",13:"KeyK",14:"KeyJ",15:"KeyL"};
  const previous=new Set();
  function poll() {
    const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.mapping==="standard");
    const pushed=i=>pad?.buttons[i]?.pressed??false;
    const mapping=bumperActive()?bumperKeys:padKeys;
    for(const id of Object.keys(bumperKeys)) {
      if(!pushed(id)) previous.delete(id);
      else if(!previous.has(id)) {previous.add(id);if(mapping[id]) action(mapping[id]);}
    }
    const active=k=>held.has(k)||[...pointers.values()].includes(k);
    const axis=pad?.axes[0]??0;
    return {
      gas:active("KeyW")?1:pad?.buttons[7]?.value??0,
      brake:active("KeyS")?1:pad?.buttons[6]?.value??0,
      turn:Number(active("KeyD"))-Number(active("KeyA")) || (Math.abs(axis)>.1?axis:0),
      hand:active("Space")||pushed(1),reverse:active("KeyR")||pushed(3)
    };
  }
  function tick(now) {
    const inputs=poll();
    if(running) {
      elapsed=Math.min(.25,elapsed+Math.max(0,now-last)/1000);
      last=now;
      const frames=[];
      while(elapsed>=1/60) {frames.push(game.step(inputs));elapsed-=1/60;}
      if(frames.length) window.liveDrive(++sequence,frames);
    }
    requestAnimationFrame(tick);
  }
  window.browserDrivePort={receive(n,data) {
    if(n===-1) {
      ready=true;
      start.disabled=false;
      start.textContent="주행 시작";
      requestAnimationFrame(tick);
    } else if(n>0) queue(data);
  }};
  const script=document.createElement("script");
  script.src="./Unreal/DrivingHUD/Live/drive.js?v=4";
  script.onerror=()=>{start.textContent="불러오기 실패";};
  document.head.append(script);
})();
