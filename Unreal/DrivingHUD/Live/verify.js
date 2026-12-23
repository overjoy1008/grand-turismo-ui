// Loaded only under -DriveVerify. The reference path is the normal preview
// frame selector. The second path drives the instrument adapter with the
// corresponding observations, including states absent from solo practice.
function installChecks({paint, send, reset, read, locate}) {
  const parts = [
    ".hud-panel","hud-speedometer","hud-gear",".gear-current",".gear-mode",".gear-target",
    "hud-steering","hud-rev-bar","hud-pedals",".pedal.brake",".pedal.throttle",
    "hud-tires",".tire-slot.front.left",".tire-slot.front.right",".tire-slot.rear.left",".tire-slot.rear.right",
    ".tire-compound.front",".tire-compound.rear","hud-fuel","hud-odometer",
    ...Object.keys(lamps).map(k=>'hud-status-light[kind="'+k+'"]'),
    'hud-side-signal[side="left"]','hud-side-signal[side="right"]',
    "hud-track-map","hud-track-route","hud-track-marker","hud-map-footer",".map-reticle",".map-dots",
    "hud-course-map","hud-wind-arrow","hud-wind-speed","hud-race-position","hud-lap-counter",
    "hud-standings","hud-driver-row",".driver-place",".driver-name","hud-country-flag","hud-race-gap",
    "hud-lap-timer",".timer-best",".timer-delta","hud-lap-record",".record-time","#start-signal"
  ];
  const report = {size:[innerWidth,innerHeight],frames:[],parts:{},differences:[]};
  function measure(el) {
    const r=el.getBoundingClientRect();
    const css=getComputedStyle(el);
    return [el.localName,r.x,r.y,r.width,r.height,css.display,css.visibility,css.opacity,css.transform,
      css.color,css.backgroundColor,css.font,css.textShadow,css.fill,css.stroke,css.clipPath,css.maskImage,
      el.getAttribute("d"),el.getAttribute("class"),el.childElementCount?null:el.textContent,
      el===startSignal && !el.hidden ? el.toDataURL() : null];
  }
  function snapshot(selectors) {
    return selectors.map(s=>[s,Array.from(instruments.querySelectorAll(s),el=>
      [el,...el.querySelectorAll("*")].map(measure))]);
  }
  function compare(f,ref) {
    for (const [selector,before] of ref) {
      const after=snapshot([selector])[0][1];
      const item=report.parts[selector]??={matched:0,checked:0,visible:0};
      if(!before.length) continue;
      item.checked++;
      if (before.some(group=>group[0][3]>0 && group[0][4]>0 && group[0][6]!=="hidden")) item.visible++;
      if (JSON.stringify(before)===JSON.stringify(after)) item.matched++;
      else report.differences.push([f,selector]);
    }
  }
  function observation(f) {
    const long=f>=firstLap.start, local=f-autumnLead;
    const a=long?firstLap.read(f):launchReading(f);
    const map=long?lapScene(f):{camera:sampleAtFrame(mapCamera,local),rivals:sampleAtFrame(mapTraffic,local)};
    const field=long?firstLap.race(f):raceSample(local);
    const timing=long?firstLap.timing(f):timingSample(local);
    return {f,s:driveFrames[f].s,pose:driveFrames[f],kmh:a.mph*1.609344,gear:a.gear??1,auto:false,
      grid:a,rpm:950,gas:a.throttle/100,gasRed:a.throttleRed??0,brake:a.brake/100,brakeRed:a.brakeRed??0,
      abs:a.abs,steer:a.steer/100,distance:a.distance??heldReading(distanceChanges,0),fuel:100,
      side:a.side,strength:a.strength,field,timing,map,adviceFrame:long?f:0};
  }
  window.verifyComponents = () => {
    try {
      reset();
      const reverse = [-37,-45].map(station=>{
        const {s}=read([360,station,0,0,15,3000,0,1,1,0,0,0,0,10,100,0,0,0,15,0]);
        return {s,x:locate(s,0,0).camera[0]};
      });
      if(reverse[0].s!==1203 || reverse[1].s!==1195 || reverse[0].x===reverse[1].x)
        throw new Error("Reverse motion stopped at grid");
      report.reverse=reverse;
      for(const f of [100,265,1278,2490,3499,3764,4630,5895,6598,1800]) {
        // Radar hides the route SVG and keeps its last path. Both passes
        // must enter radar from the same final non-radar observation.
        const history = () => { if (f>=2476 && lapScene(f).radar) showFrame(2475); };
        history();
        showFrame(f);
        const ref=snapshot(parts);
        const data=observation(f);
        showFrame(f===100?1800:100);
        history();
        reset();
        paint(data);
        compare(f,ref);
        report.frames.push(f);
      }
      // The web preview intentionally exposes opponent tags only on their own.
      rivalTags.hidden=false;
      showRivals(0,raceSample(0).entries);
      const ref=snapshot(["hud-rival-tag","hud-tag-rank","hud-rival-tag hud-country-flag","hud-tag-name"]);
      showRivals(180,raceSample(180).entries);
      showRivals(0,raceSample(0).entries);
      compare("rival",ref);
      rivalTags.hidden=true;
      report.fonts=[document.fonts.check('70px Michroma'),document.fonts.check('40px "HUD Wide"','123')];
    } catch(e) {
      console.error("component check "+e.stack);
      report.error=e.stack;
    }
    send(-2,JSON.stringify(report,null,2));
  };
  // A single video of the three component studies. The captions are outside
  // the instrument panel and are never installed in the driving views.
  let caption, clock;
  window.gaugeFrame = async n => {
    try {
      const index=n-1;
      const [id,label,f]=index<600 ? ["laguna","Laguna Seca   /   Gr.3",index] :
        index<1200 ? ["gardens","Dragon Trail Gardens   /   Gr.4",index-600] :
        ["dial","Monza   /   Gr.3",index-1200];
      if(index===0){
        window.nativeTrack=false;
        stage.classList.remove("bonnet");
        setDriveCluster("bumper");
        caption=document.createElement("div");
        caption.style.cssText="position:fixed;bottom:5%;width:100%;text-align:center;font:500 2.55vh/1.3 'Segoe UI',sans-serif;letter-spacing:.04em;font-variant-numeric:tabular-nums;color:#bbc2c8;white-space:pre";
        document.body.appendChild(caption);
        // CEF can acknowledge a frame before Slate receives its texture.
        // This tiny counter is checked and removed by SaveGaugeFrame.
        const stamp=document.createElement("canvas");
        stamp.width=52; stamp.height=4;
        stamp.style.cssText="position:fixed;top:0;left:0;width:52px;height:4px;z-index:10000";
        document.body.appendChild(stamp);
        clock=stamp.getContext("2d",{alpha:false});
      }
      if(!f) showView("center",id);
      showFrame(f);
      caption.textContent=label+"     ·     F"+String(f).padStart(3,"0")+"     ·     "+currentRun.rpm+" rpm";
      for(let bit=0;bit<13;bit++) {
        clock.fillStyle=((4096+n)>>bit)&1?"white":"black";
        clock.fillRect(bit*4,0,4,4);
      }
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    } catch(e) {console.error("Gauge fail "+e.stack);}
    send(n,"");
  };
  window.previewStudy = i => {
    try {
      const [view,id,f]=[["center","laguna",210],["center","gardens",420],["center","dial",406],
        ["both","lap2",1850],["speed","laguna",120],["revs","gardens",420]][i];
      window.nativeTrack=false;
      stage.classList.remove("bonnet");
      setDriveCluster("bumper");
      const visible=el=>el.getBoundingClientRect().width>0;
      if(i===0 || i===2){
        showView("mfd",id);
        if(visible(speedDial) || visible(tachometer) ||
          visible(balancePage)!==(i===0) || visible(sectorPage)!==(i===2))
          throw new Error("Individual display "+id);
      }
      showView(view,id);
      showFrame(f);
      const run=reviewClips[id];
      if(run.run){
        const a=bumperReading(run,f);
        if(speedometer.displaySpeed!==a.speed || indicator.gear!==String(a.gear) ||
            tachometer.getAttribute("aria-label")!==a.rpm+" rpm" ||
            speedDial.getAttribute("aria-label")!==a.speed+" "+run.unit)
          throw new Error("Gauge reading "+id);
      }
      if(clip!==run || frameSlider.valueAsNumber!==f || !bumperActive() ||
        visible(speedDial)!==(view!=="revs") || visible(tachometer)!==(view!=="speed") ||
        visible(rearView)!==(view==="both") || visible(pressureDial)!==(i===0||i===2) ||
        visible(balancePage)!==(i===0||i===1) || visible(sectorPage)!==(i===2))
        throw new Error("Unexpected layout "+i);
      console.log("Gauge rendered "+i);
    } catch(e) {console.error("Gauge fail "+e.stack);}
  };
}
