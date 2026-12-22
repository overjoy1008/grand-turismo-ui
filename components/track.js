function createTrack(canvas, cues, zones) {
  const c = canvas.getContext("2d", {alpha:false});
  const red = cues[0][0], green = cues.at(-1)[0];
  const {trees,hills,grain,stand} = createScenery();
  const grit = c.createPattern(grain,"repeat");
  const focus = 1240;
  let horizon;
  const straight = DrivePath.isPit;
  function point(p,x,y=0) {
    const k = focus / Math.max(.65, p.z - x * p.sin);
    return [960 + (p.x + x * p.cos) * k, horizon + (1.52 - y) * k];
  }
  function polygon(color,...points) {
    c.fillStyle=color;
    c.beginPath();
    c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) c.lineTo(...points[i]);
    c.closePath();
    c.fill();
  }
  function band(p,q,x,u,color,y=0,v=y) {
    polygon(color,point(p,x,y),point(q,x,y),point(q,u,v),point(p,u,v));
  }
  function sky({yaw}) {
    const sky=c.createLinearGradient(0,0,0,horizon);
    sky.addColorStop(0,"#345579");
    sky.addColorStop(.67,"#7499c2");
    sky.addColorStop(1,"#c0d4e5");
    c.fillStyle=sky;
    c.fillRect(0,0,1920,1080);
    const sun=960+focus*Math.tan(-.92-yaw);
    if(Math.cos(-.92-yaw)>0) {
      const glow=c.createRadialGradient(sun,88,10,sun,88,560);
      glow.addColorStop(0,"#fffef9");
      glow.addColorStop(.065,"#fffdf0cc");
      glow.addColorStop(.25,"#fff5dd4a");
      glow.addColorStop(1,"#fff5dd00");
      c.fillStyle=glow;
      c.fillRect(0,0,1920,horizon);
    }
    const shift=((yaw/(2*Math.PI))%1+1)%1;
    const w=focus*2*Math.PI;
    for(const n of [-1,0,1]) c.drawImage(hills,960+(n-shift)*w,horizon-426,w+1,460);
    c.fillStyle="#777441";
    c.fillRect(0,horizon,1920,600);
  }
  function pavement(p,q) {
    const pit=straight(p.d), alternate=p.d%8===0;
    // Extend the base half a pixel through each seam at grazing angles.
    const near={...p,z:p.z-.035};
    // Stop at the walls. Extending grass past the turn radius folds the
    // inner edge over the asphalt at the tightest part of the hairpin.
    band(near,q,-10.4,10.4,"#77763e");
    band(near,q,-6.6,6.6,"#595754");
    for (const side of [-1,1]) {
      band(near,q,side*6.56,side*(pit?10:7.6),pit?(side>0?"#27744c":"#254b40"):
        (alternate?"#eee8db":"#2e446c"));
      band(near,q,side*6.05,side*6.22,"#e7e2d8");
      for(const x of [.95,2.96,4.6]) {
        band(p,q,side*(x-.48),side*(x+.48),"#19171413");
        band(p,q,side*(x-.22),side*(x+.19),"#1512110a");
      }
    }
    if(pit && p.d>=1152 && p.d%12===0) {
      const x=p.d%24===0?2.5:-2.5;
      const mid={...p,z:p.z+1};
      band(p,mid,x-1.15,x-1.06,"#eeeadd");
      band(p,mid,x+1.06,x+1.15,"#eeeadd");
      band(p,{...p,z:p.z+.10},x-1.15,x+1.15,"#eeeadd");
    }
    if(p.d===0) {
      band(p,{...p,z:p.z+.42},-6,6,"#fffcf0");
    }
    for (const zone of zones) {
      if (zone.from >= q.station) break;
      if (zone.to <= p.station) continue;
      const slice = distance => {
        const t = (distance-p.station)/4;
        return {x:p.x+(q.x-p.x)*t, z:p.z+(q.z-p.z)*t,
          sin:p.sin+(q.sin-p.sin)*t, cos:p.cos+(q.cos-p.cos)*t};
      };
      const a = zone.from <= p.station ? near : slice(zone.from);
      const b = zone.to >= q.station ? q : slice(zone.to);
      band(a,b,-9.6,9.6,zone.type===1 ? "#0a152997" : "#061127ba");
      if(zone.type===1) {
        for(let x=-8;x<9;x+=2) {
          const w = .7 + .5*Math.sin(x*19+p.d);
          band(a,b,x,x+w,"#f6e0be32");
        }
      }
    }
  }
  function grandstand(p,q) {
    const x=12;
    band(p,q,x,x,"#514e4b",1,6.7);
    // Narrow perspective slices carry the seating texture.
    if(p.z>3 && p.z<110) {
      const a=point(p,x,6.7), b=point(q,x,6.7);
      const h=point(p,x,1)[1]-a[1];
      if(a[0]>b[0] && b[0]<1920) {
        c.save();
        c.transform((a[0]-b[0])/384,(a[1]-b[1])/384,0,h/196,b[0],b[1]);
        c.drawImage(stand,0,0);
        c.restore();
      }
    }
    band(p,q,10,14,"#91887c",7.9,8.5);
    band(p,q,10,10,"#e3ded4",7.9,8.07);
    polygon("#532525",point(p,10,7.82),point(p,14,8.42),point(p,14,8.17),point(p,10,7.7));
    band(p,{...p,z:p.z+.13},11.7,11.7,"#4a4140",1,8.2);
  }
  function pitBuilding(p,q) {
    band(p,q,-12,-12,"#4c4945",0,6);
    band(p,q,-12,-12,"#23313b",3.4,5.6);
    band(p,q,-11.9,-11.9,"#958e85",2.72,3.4);
    band(p,q,-10,-13,"#373637",5.9,6.25);
    band(p,q,-10,-10,"#ccc2b5",5.92,6.22);
    band(p,{...p,z:p.z+.18},-11.9,-11.9,"#302e2e",0,5.92);
    band(p,q,-9.9,-12,"#aba7a1",2.55,2.94);
    band(p,q,-9.9,-9.9,p.d%16<8?"#994233":"#313842",2.22,2.55);
  }
  function roadside(p,q,side) {
    const pit=straight(p.d);
    const x=side*(pit?9.6:10.4);
    const near={...p,z:p.z-.04};
    if(pit && p.z>1) {
      if(side>0) grandstand(p,q);
      else pitBuilding(p,q);
    } else if(!pit && p.z>2) {
      const index=Math.floor(p.d/4)+(side>0?4:0);
      for(const layer of [1,0]) {
        const variation = Math.sin(index*19.41+layer*78);
        const h=8+variation*2.4+layer*4;
        const dx=side*(13+layer*6+index%3);
        const k=focus/Math.max(.8,p.z-dx*p.sin);
        const [u,v]=point(p,dx,-.12);
        if(u+h*k>0 && u-h*k<1920 && k<350) {
          const w=h*(.8+Math.sin(index*91.2)*.15);
          c.drawImage(trees[Math.floor((variation+1)*2.499)],u-.5*w*k,v-h*k,w*k,h*k);
        }
      }
    }
    if(p.z<.1) return;
    const wall=pit?(side>0?"#ece4d8":"#657575"):
      ["#dcd8ce","#c6c4bd","#98413a","#e5e1d4","#47614d"][Math.floor(p.d/12)%5];
    band(near,q,x,x,wall,0,1.18);
    band(near,q,x,x,"#29242165",0,.075);
    band(near,q,x,x,"#fff7eb94",1.13,1.18);
    if(side<0 && [1224,32,80,576,628].includes(p.d) && p.z>2) {
      const [u,v]=point(p,-7.45);
      const scale=focus/Math.max(1,p.z+7.45*p.sin);
      c.save();
      c.translate(u,v);
      c.scale(scale/120,scale/120);
      polygon("#20232c80",[-64,0],[64,0],[96,7],[-34,7]);
      polygon("#8c8a83",[64,0],[70,-52],[84,0]);
      polygon("#eeeae0",[-64,0],[-58,-52],[70,-52],[64,0]);
      c.fillStyle="#202125";
      c.font="italic bold 46px Arial";
      c.textAlign="center";
      c.fillText(p.d===1224?"150":p.d===32||p.d===576?"100":"50",3,-8);
      c.restore();
    }
    if(pit && side>0 && p.z<120) {
      band(near,q,x,x,"#7b818135",1.18,4.25);
      band(p,{...p,z:p.z+.084},x,x,"#b2b2ad",1.18,4.25);
      for(let i=0;i<12;i++) {
        const y=1.23+.27*i;
        band(p,q,x,x,"#e6e3dc90",y,y+.025);
      }
      for(let i=0;i<6;i++) {
        const v={...p,z:p.z+i*.65};
        band(v,{...v,z:v.z+.028},x,x,"#dbd9d38c",1.18,4.25);
      }
    }
  }
  function bridge(p,frame) {
    if(p.z<2) return;
    const [x,y]=point(p,0,5.95);
    const k=focus/p.z;
    c.save();
    c.translate(x,y);
    c.scale(k,k);
    c.fillStyle="#343434";
    for(const x of [-9.52,9.34]) c.fillRect(x,0,.22,5);
    c.fillRect(-9.8,-.9,19.6,1.28);
    c.fillStyle="#e1dcd5";
    c.fillRect(-9.8,-1,19.6,1.18);
    c.fillStyle="#164539";
    c.fillRect(-7.6,-1,15.2,1.18);
    c.fillStyle="#f3ebd8";
    c.textAlign="center";
    c.scale(.01,.01);
    c.font="italic bold 86px Georgia, serif";
    c.fillText("Maple Circuit",0,-14);
    c.scale(100,100);
    c.fillStyle="#181a20";
    c.fillRect(-.82,.36,1.64,1.42);
    for(let i=0;i<5;i++) for(let j=0;j<4;j++) {
      const lit=frame>=red && frame<green ? j>=2 : frame>=green && frame<630 && j<2;
      c.fillStyle=lit?(frame<green?"#ed002e":"#12d7a0"):"#302d32";
      c.beginPath();
      c.arc(.31*(i-2),.58+.315*j,.109,0,Math.PI*2);
      c.fill();
      if(lit) {
        c.fillStyle="#fff5";
        c.beginPath();
        c.arc(.31*(i-2),.58+.315*j,.058,0,Math.PI*2);
        c.fill();
      }
    }
    c.restore();
  }
  return state=>{
    horizon=544-state.pitch+state.bump;
    sky(state);
    const rows=DrivePath.sections(state);
    for(let i=rows.length-2;i>=0;i--) {
      const p=rows[i],q=rows[i+1];
      pavement(p,q);
      roadside(p,q,-1);
      roadside(p,q,1);
      if(p.d===0) bridge(p,state.frame);
    }
    for (const [y,h,rate,alpha] of [[16,40,2,.17],[56,58,6,.28],[114,110,16,.4],[224,150,44,.58],[374,240,95,.72]]) {
      c.save();
      const shift=Math.floor(state.s*rate)%512;
      c.translate(0,shift);
      c.fillStyle=grit;
      c.globalAlpha=alpha;
      c.fillRect(0,horizon+y-shift,1920,h);
      c.restore();
    }
    const mist=c.createLinearGradient(0,horizon-175,0,horizon+150);
    mist.addColorStop(0,"#d3deec00");
    mist.addColorStop(.53,"#c3d1dd24");
    mist.addColorStop(1,"#d3deec00");
    c.fillStyle=mist;
    c.fillRect(0,0,1920,1080);
  };
}
