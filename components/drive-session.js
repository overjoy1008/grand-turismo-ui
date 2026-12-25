// Sector durations and the cumulative lap clock use the same 60 Hz crossings.
// Records never depend on which dashboard page happened to be visible.
class DriveSession {
  constructor(markers, go) {
    this.markers=markers;
    this.go=go;
    this.reset();
  }

  reset() {
    this.lap=1;
    this.origin=this.go;
    this.previous=null;
    this.crossings=[];
    this.history=[];
    this.rows=[];
    this.bestSectors=[];
    this.bestLap=null;
    this.split=null;
    this.invalid=false;
    this.display=this.table();
  }

  static delta(ms,reference) {
    if(reference==null || ms==null) return null;
    const d=ms-reference;
    return (d<0?"-":d>0?"+":"")+(Math.abs(d)/1000).toFixed(3);
  }

  table() {
    const time=ms=>ms==null?"–:––.–––":lapTimeText(ms);
    const rows=this.rows.map(({sector,ms,delta,invalid})=>
      [String(sector),time(ms),delta,invalid]);
    while(rows.length<3) rows.push(["–",time(null)]);
    const last=this.history[0];
    const opt=this.bestSectors.length===this.markers.length ?
      this.bestSectors.reduce((a,b)=>a+b,0) : null;
    return [...rows,["LAST",time(last?.ms),last?.delta,last?.tone==="invalid"],
      ["BEST",time(this.bestLap?.at(-1))],["OPT.",time(opt)]];
  }

  cross(frame,ms) {
    const index=this.crossings.length;
    const duration=ms-(this.crossings.at(-1)??0);
    const valid=!this.invalid;
    const prior=this.bestLap?.[index];
    const delta=prior==null || !valid ? null : ms-prior;
    const best=valid && (prior==null || ms<prior) ? "personal" : null;
    this.split={frame,milliseconds:ms,delta,best};
    this.rows=[{sector:index+1,ms:duration,invalid:!valid,
      delta:valid?DriveSession.delta(duration,this.bestSectors[index]):null},...this.rows].slice(0,3);
    this.crossings.push(ms);
    if(this.crossings.length===this.markers.length){
      const last={lap:this.lap,ms,tone:!valid?"invalid":best?"personal":"",
        delta:valid?DriveSession.delta(ms,prior):null};
      this.history=[last,...this.history].slice(0,9);
      // Commit minima together, so a later collision can't poison OPT.
      if(valid){
        this.bestSectors=this.crossings.map((end,i)=>
          Math.min(end-(this.crossings[i-1]??0),this.bestSectors[i]??Infinity));
        if(best) this.bestLap=this.crossings;
      }
      this.lap++;
      this.origin=frame;
      this.crossings=[];
      this.invalid=false;
    }
    this.display=this.table();
  }

  timeAt(frame,station,invalid) {
    const finish=this.markers.at(-1);
    const goal=(this.lap-1)*finish+this.markers[this.crossings.length];
    const prev=this.previous;
    this.previous={frame,station};
    if(frame>=this.go && invalid) this.invalid=true;
    // Use signed distance across the line. Reverse motion and a second pass
    // over a completed gate cannot generate another time.
    if(frame>=this.go && prev && prev.station<goal && station>=goal){
      const part=(goal-prev.station)/(station-prev.station);
      const crossing=prev.frame+part*(frame-prev.frame);
      this.cross(crossing,Math.round((crossing-this.origin)*1000/60));
    }
    const held=this.split && frame-this.split.frame<180;
    const milliseconds=Math.max(0,Math.round((frame-this.origin)*1000/60));
    return {lap:this.lap,history:this.history,visible:true,milliseconds,
      ...(held?this.split:{}),sectors:this.display};
  }
}
