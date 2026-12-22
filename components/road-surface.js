// Longitudinal stations are in the same metres as DrivePath. The paint,
// rubber and curb stones belong to the circuit, not to the current car.
const RoadSurface = (() => {
  const stone = 1240/1488;
  const curbs = [
    [[92,148],[190,244],[298,388],[470,512],[556,676],[886,970],[1060,1148]],
    [[120,192],[346,364],[404,458],[518,566],[698,790],[798,862],[1008,1116]]
  ];
  const hasCurb = (d,side) => curbs[side>0?1:0].some(([a,b])=>d>=a && d<b);
  const white = d => Math.floor(d/stone)%2===0;

  // Approximate well-used line from the reference. The third coordinate is
  // rubber build-up, strongest at the end of a braking zone and the apex.
  const rubber = [
    [0,.5,.12],[64,-1.1,.1],[116,-3.2,.38],[149,.8,.83],[172,3.9,.98],
    [189,2,.72],[224,-3.7,.29],[260,-.4,.15],[305,2,.34],[347,-1.7,.71],
    [371,-3.8,1],[400,-1.2,.63],[426,2.6,.46],[458,1.3,.33],[490,-3.8,.18],
    [537,3.9,.68],[582,-3.6,.35],[625,-4.2,.2],[673,-2.7,.28],[722,1.4,.67],
    [754,3.5,.87],[790,1.8,.64],[824,2.9,.56],[861,1.2,.33],[908,-2.4,.5],
    [936,-3.7,.79],[975,-.9,.33],[1000,1.4,.49],[1043,3.4,.77],
    [1094,2.1,.63],[1144,-2.7,.19],[1195,-.8,.11],[1240,.5,.12]
  ];
  function line(d) {
    const i = rubber.findIndex(p=>p[0]>d);
    if (i<1) return rubber[0].slice(1);
    const [a,x,v] = rubber[i-1], [b,y,w] = rubber[i];
    const t = .5-.5*Math.cos(Math.PI*(d-a)/(b-a));
    return [x+(y-x)*t, v+(w-v)*t];
  }

  function slice(p,q,t) {
    return {x:p.x+(q.x-p.x)*t, z:p.z+(q.z-p.z)*t,
      sin:p.sin+(q.sin-p.sin)*t, cos:p.cos+(q.cos-p.cos)*t};
  }

  function create(c,band) {
    let glare;
    function prepare(state,horizon) {
      const incidence = Math.cos(state.yaw-4.72);
      glare = null;
      if (incidence>.46) {
        const x=960+1400*Math.sin(4.72-state.yaw);
        const strength=(incidence-.46)/.54;
        glare=c.createRadialGradient(x,horizon+85,0,x,horizon+85,1090);
        glare.addColorStop(0,"rgba(255,242,222,"+strength*.86+")");
        glare.addColorStop(.31,"rgba(255,238,219,"+strength*.51+")");
        glare.addColorStop(.67,"rgba(255,238,222,"+strength*.15+")");
        glare.addColorStop(1,"#fff7ed00");
      }
    }

    function curb(p,q,side,near,enabled) {
      const x=side*6.22, edge=side*6.99;
      band(near,q,x,side*8.04,"#3c3b3b");
      if (!enabled || !hasCurb(p.d,side)) return;
      // At long range merge alternating blocks below pixel size.
      band(near,q,x,edge,"#858fa6",0,.024);
      if (p.z>54) return;
      for(let k=Math.floor(p.d/stone); k*stone<p.d+4; k++) {
        const start=Math.max(0,k*stone-p.d), end=Math.min(4,(k+1)*stone-p.d);
        if (end-start<.0001) continue;
        const a=slice(p,q,start/4), b=slice(p,q,end/4);
        const bright=k%2===0;
        const tone = bright ? ["#d8d4cf","#e1dcd4","#d4d0cc"] : ["#394f78","#425982","#344e7c"];
        band(a,b,x,edge,tone[k%3],0,.024);
        if(p.z>25) continue;
        // Rounded, worn shoulder, transverse joints and a narrow bevel.
        band(a,b,side*6.82,edge,"#efe9dc23",.019,.024);
        band(a,b,edge,side*7.025,"#272a34",.024,0);
        if(start>0 || k*stone===p.d) {
          const joint=slice(p,q,(start+.016)/4);
          band(a,joint,x,edge,"#24253666",0,.024);
        }
        const scuff=6.26+.23*(1+Math.sin(k*53.9));
        band(a,b,side*scuff,side*(scuff+.055),"#44372a20",.009,.01);
      }
    }


    function pavement(p,q,zones,options) {
      const pit=DrivePath.isPit(p.d);
      const near={...p,z:p.z-.035};
      band(near,q,-10.4,10.4,"#787738");
      const sun = .5-.5*Math.cos((p.d-40)*Math.PI/620);
      const gray = Math.round(79+34*sun);
      band(near,q,-6.6,6.6,"rgb("+(gray+4)+","+gray+","+(gray-5)+")");
      if (glare) band(near,q,-6.22,6.22,glare);
      for (const side of [-1,1]) {
        if (pit) band(near,q,side*6.56,side*10,side>0?"#27744c":"#254b40");
        else curb(p,q,side,near,options.curbs);
        band(near,q,side*6.05,side*6.22,"#d0ccc4");
        band(near,q,side*6.2,side*6.23,"#29252369");
      }
      if(pit && p.d>=1152 && p.d%12===0) {
        const x=p.d%24===0?2.5:-2.5;
        const mid=slice(p,q,.25);
        band(p,mid,x-1.15,x-1.06,"#eeeadd");
        band(p,mid,x+1.06,x+1.15,"#eeeadd");
        band(p,slice(p,q,.025),x-1.15,x+1.15,"#eeeadd");
      }
      if(p.d===0) {
        band(p,slice(p,q,.105),-6,6,"#bebbb6");
        band(slice(p,q,.037),slice(p,q,.068),-6,6,"#68635e");
      }
      if(p.d>=76 && p.d<132) band(p,slice(p,q,.52),-.51,-.34,"#d8d3cc");
      for (const zone of zones) {
        if (zone.roadFrom >= q.station) break;
        if (zone.roadTo <= p.station) continue;
        const a = zone.roadFrom <= p.station ? near : slice(p,q,(zone.roadFrom-p.station)/4);
        const b = zone.roadTo >= q.station ? q : slice(p,q,(zone.roadTo-p.station)/4);
        band(a,b,-9.6,9.6,zone.type===1 ? "#0a152997" : "#061127ba");
        if(zone.type===1) {
          for(let x=-8;x<9;x+=2) {
            const w = .7 + .5*Math.sin(x*19+p.d);
            band(a,b,x,x+w,"#f6e0be32");
          }
        }
      }
    }
    return {prepare,pavement};
  }
  return {create,hasCurb,white,stone,line};
})();
