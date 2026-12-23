(async () => {
  const port = window.browserDrivePort ?? window.ue.drive;
  const send = (n, data) => port.receive(n, data);
  const style = document.createElement("style");
  style.textContent = "main > :not(#stage){display:none!important}main,#stage{position:fixed;inset:0;display:flex;width:100%;height:100%;min-height:0!important;overflow:hidden!important}body{overflow:hidden}";
  document.head.append(style);
  await document.fonts.ready;
  await new Promise(requestAnimationFrame);
  console.log("HUD",JSON.stringify(instruments.getBoundingClientRect()),getComputedStyle(instruments).fontSize, document.fonts.check('70px Michroma'), document.fonts.check('40px "HUD Wide"','123'), typeof clip, scenery.hidden);
  function connect() {
    if (!window.nativeTrack) return send(-1,"");
    const headings=[], profile=[];
    for(let i=0;i<1240;i++) {
      headings.push(DrivePath.heading(i));
      const edges=Number(RoadSurface.hasCurb(i,-1))+2*Number(RoadSurface.hasCurb(i,1))+4*Number(DrivePath.isPit(i));
      profile.push(...RoadSurface.line(i),edges);
    }
    profile.push(cue.cues[0][0],go);
    send(-1,headings.join(",")+"|"+profile.join(","));
  }
  function revealTrack() {
    style.textContent += "html,body,main,#stage,#instruments{background:transparent!important}#track,#bonnet{display:none!important}";
  }
  // The reference check needs a complete, opaque web frame until it hands
  // over to the live session. Normal UE play never creates the web track.
  if (window.nativeTrack && !window.auditMode) {
    // Only the map, time and shift hints need the measured distance table.
    driveFrames ??= DrivePath.timeline(drivingSound.trace(reviewClips.lap2).frames,3598,6590);
    revealTrack();
  }
  const road = drivingSound.roadProfile;
  const cue = reviewClips.lap2;
  const go = cue.cues.at(-1)[0];
  const solo = {entries:[raceDrivers.F], position:1, total:1,changeAge:25};
  const markers = [driveFrames[1651].s, driveFrames[2899].s,1240];
  const byId = Object.fromEntries(controls.map(c=>[c.input.id,c]));
  const mix = new HudSoundPlayer();
  mix.id = "lap2";
  const gain = mix.gainFor("engine");
  // Prepare the countdown samples before starting UE's session clock.
  let primed = drivingSound.stream(cue);
  let prev, synth, lap, origin, sectors, records, split, sector, lastSplit, manualLaunch, parked;
  const round = x=>Math.round(100*x);
  function reset() {
    synth = primed ?? drivingSound.stream(cue);
    primed = null;
    prev = null;
    lap = 1; origin = go; sector = 0; sectors = []; records = []; lastSplit = []; split = null;
    manualLaunch = false;
    parked = null;
    resetWind();
    setSide("none");
    tires.setDamage([]);
    for (const id of Object.keys(HudTires.wheels)) {
      setInput(byId[id],Number(byId[id].input.defaultValue));
      tires.setHeat(id,0);
    }
  }
  function timeAt(frame, s, invalid) {
    const ms = Math.max(0,Math.round((frame-origin)*1000/60));
    if (s >= markers[sector]+(lap-1)*1240) {
      const prior = lastSplit[sector];
      const delta = prior == null || invalid ? null : ms-prior;
      const best = !invalid && (prior==null || delta<0) ? "personal" : null;
      split = {frame, milliseconds:ms, delta, best};
      sectors.push(ms);
      if (++sector===3) {
        const fastest = !invalid && records.every(row=>row.tone==="invalid" || row.ms>ms);
        records = [{lap,ms,tone:invalid?"invalid":fastest?"personal":""}, ...records].slice(0,9);
        if (!invalid) lastSplit = sectors;
        lap++; origin=frame; sector=0; sectors=[];
      }
    }
    const held = split && frame-split.frame<180;
    return {lap,history:records,visible:true, milliseconds:ms,...(held ? split : {})};
  }
  // Find the map observation by distance along the same road. No replay
  // clock is used for the player's position or for the actual lap times.
  function locate(s,offset,yaw) {
    let lo=0,hi=3598;
    while(lo+1<hi) {
      const mid=(lo+hi)>>1;
      if (driveFrames[mid].s<s) lo=mid; else hi=mid;
    }
    const j=Math.abs(s-driveFrames[lo].s)<Math.abs(s-driveFrames[hi].s)?lo:hi;
    const sample = j>=firstLap.start ? lapScene(j).camera : sampleAtFrame(mapCamera,j-autumnLead);
    const [x,y,h]=sample;
    const side=(offset-driveFrames[j].offset)*.21;
    return {j,camera:[x+side*Math.sin(h*Math.PI/180),y-side*Math.cos(h*Math.PI/180),h+yaw*180/Math.PI]};
  }
  function scene(a) {
    const {s,offset,yaw,kmh,brake,load,f}=a;
    // No camera motion on the grid. Redraw only on a change of signal
    // or position so audio does not compete with identical canvas work.
    const key = kmh ? null : [s,offset,yaw,f<cue.cues[0][0],f<go,f<630,bumperActive()].join();
    if (key && key===parked) return;
    parked=key;
    const motion=Math.min(1,kmh/60);
    const state={s,offset,yaw:yaw+DrivePath.heading(s),frame:f,kmh,
      turn:DrivePath.heading(s+12)-DrivePath.heading(s-12),
      bump:motion*(Math.sin(s*2)+Math.sin(s*3.4)*.4),pitch:motion*(brake*12-load*4)};
    livePose=state;
    drawTrack(state,sceneLayers);
    if(bumperActive()) paintRear(state);
    else drawBonnet(state,sceneLayers);
  }
  function paint(a) {
    if (a.pose) {drawTrack(a.pose,sceneLayers);drawBonnet(a.pose,sceneLayers);}
    else if (!window.nativeTrack) scene(a);
    const {j,camera}=locate(a.s,a.offset,a.yaw);
    paintMap(a.map?.camera??camera,a.map?.rivals??[],a.map??{radar:!!a.radar});
    paintRace(a.f-autumnLead,a.field??solo,a.timing);
    if (lap>cue.total) lapCounter.setAttribute("total",String(lap+1));
    speedometer.kmh=a.kmh;
    indicator.gear=a.gear||"R";
    indicator.mode=a.auto?"AT":"MT";
    const suggestion = (a.adviceFrame??j)>=firstLap.start?firstLap.data:autumnAdvice;
    const hintFrame=a.adviceFrame??(j>=firstLap.start?j:Math.max(0,j-autumnLead));
    indicator.setRecommendation(heldReading(suggestion.suggested,hintFrame)||null,isFrameIn(suggestion.blinkOff,hintFrame));
    revBar.setRPM(a.rpm,8000,a.f*1000/60);
    updateRound(a.f,a.rpm);
    if (a.grid) {revBar.level=a.grid.revs; revBar.toggleAttribute('shift-off',a.grid.off);}
    steering.position=Math.round(a.steer*1000)/10;
    pedals.setInput("throttle",round(a.gas),a.gasRed??round(a.gas*a.cut));
    pedals.setInput("brake",round(a.brake),a.brakeRed??round(a.brake*a.abs));
    setLights(a.abs?"active":"ready",a.side??"none",{brake:a.hand?"active":"off",slip:a.slip?"active":"off"},a.strength);
    if(odometer.value!==a.distance) odometer.value=a.distance;
    fuel.level=Math.round(a.fuel);
    fuel.setWarning(a.fuel<=10,a.f*1000/60);
    startSignal.hidden=a.f>=cue.cues.at(-1)[1];
    if (!startSignal.hidden) drawStart(a.f);
  }
  function read([f,station,offset,yaw,kmh,rpm,gear,auto,gas,brake,steer,cut,abs,metres,fuel,slip,invalid,radar,layers,hand]) {
    if (!f) reset();
    const timing=timeAt(f,station,invalid);
    // Past the back of the starting grid, continue onto the previous
    // straight. Keep the signed station for lap and sector crossings.
    const s=station>=DrivePath.grid && station<0 ? station : station-1240*Math.floor(station/1240);
    let hz=Math.max(60,rpm*road.reference/8000);
    let combustion=1, measuredPitch=false, grid;
    manualLaunch ||= gas>0 || brake>0;
    if (f<go && !manualLaunch) {
      const start=grid=launchReading(f);
      gas=start.throttle/100; brake=start.brake/100; hz=start.hz;
      rpm=start.revs?8000*(.85+.14*start.revs/100):Math.min(6800,8000*hz/road.reference);
      combustion=start.combustion??1; measuredPitch=true;
    }
    const distance=Math.round((.8+metres/1609.344)*10)/10;
    return {f,grid,s,offset,yaw,kmh,rpm,gear,auto,gas,brake,steer,cut,abs,distance,fuel,slip,invalid,radar,layers,hand,timing,
      hz,combustion,measuredPitch,load:gas*(1-cut)};
  }
  function pcm(a,b,buffer,offset) {
    const {engine,shifts,tires,hud}=synth(a,b);
    const mask=a.layers;
    for (let i=0;i<engine.length;i++) {
      const mono=((mask&1)?engine[i]:0)+((mask&2)?shifts[i]:0);
      for (let c=0;c<2;c++) {
        const x=mono+((mask&4)?tires[c][i]:0)+((mask&8)?hud[c][i]||0:0);
        buffer[offset++]=Math.round(32767*Math.max(-1,Math.min(1,gain*x)));
      }
    }
    return offset;
  }
  // The Slate browser can deliver several packets per paint, particularly
  // around the pits. Render only the latest image, but synthesize every sample.
  let latest;
  function present() {
    const state=latest;
    latest=null;
    try {paint(state);} catch(error) {console.error("DrivingHUD paint "+error.stack);}
  }
  window.liveDrive = async (n,values) => {
    try {
      if (window.nativeTrack && window.auditMode && n===1) revealTrack();
      const buffer = new Int16Array(1068*(values.length+1));
      let at=0, a;
      for(const raw of values) {
        a=read(raw);
        if(prev) at=pcm(prev,a,buffer,at);
        prev=a;
      }
      if(window.captureMode && a.f===839) at=pcm(a,a,buffer,at);
      const bytes=window.browserDrivePort ? buffer.subarray(0,at) : btoa(String.fromCharCode(...new Uint8Array(buffer.buffer,0,at*2)));
      if (!window.captureMode) send(n,bytes);
      if (!window.captureMode && !window.auditMode) {
        if (!latest) requestAnimationFrame(present);
        latest=a;
      } else paint(a);
      if(window.captureMode) {
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
      }
      if (window.captureMode) send(n,bytes);
    } catch(error) { console.error("DrivingHUD tick "+error.stack); send(n,""); }
  };
  if (window.auditMode) {
    showFrame(1800);
    installChecks({paint,send,reset,read,locate});
    await new Promise(resolve=>setTimeout(resolve,1800));
  } else if (!window.browserDrivePort) {
    // Allow the initial scene and web fonts to reach the Slate texture.
    await new Promise(resolve=>setTimeout(resolve,950));
  }
  connect();
})().catch(err => console.error("UE init " + err.stack));
