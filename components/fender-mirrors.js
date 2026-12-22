// Round, downward-aimed fender mirrors. Trace each scan line back to the
// road plane. Increasing world x stays on the right in a reflected view.
const FenderMirrors = (() => {
  const radius = 29;
  const focal = 74;
  const stalkShape = () => new Path2D("M-28 7 Q-42 19 -57 34 L-38 40 Q-32 25 -19 18Z");
  function rows(state, zones) {
    const result = [];
    const {s, yaw, pitch, bump} = state;
    let center = -state.offset, z = 0, from = s+1.18;
    for (let y = radius; y >= -radius; y--) {
      const depth = .99*focal / (y + 38 + .16*pitch + bump*.12);
      const station = s + 1.18 - depth;
      const angle = DrivePath.heading((from + station)/2) - yaw;
      center -= (depth - z)*Math.sin(angle);
      z = depth;
      from = station;
      const d = (station % 1240 + 1240) % 1240;
      result.push({y, center, depth, d, station, pit: DrivePath.isPit(d),
        shade: zones.some(zone => station >= zone.roadFrom && station < zone.roadTo)});
    }
    return result;
  }

  function glass(ctx, side, rows, options) {
    for (const {y, center, depth, d, station, pit, shade} of rows) {
      const scale = focal / depth;
      const x = offset => (center + offset - side*.91)*scale - side*34;
      const grain = Math.sin(station*23.5) * 2 + Math.sin(station*51) * 1.6;
      const level = Math.round(65 + grain - 5*y/radius);
      ctx.fillStyle = shade ? "#181921" : "rgb(" + (level+6) + "," + level + "," + (level-6) + ")";
      ctx.fillRect(-31,y,62,1.15);
      const line = (a,b,color) => {
        const u = Math.max(-31,x(a)), w = Math.min(31,x(b))-u;
        if (w <= 0) return;
        ctx.fillStyle = color;
        ctx.fillRect(u,y,w,1.15);
      };
      const white = shade ? "#6b727e" : "#cbc4b9";
      for (const edge of [-1,1]) {
        const strip = (a,b,color) => edge>0 ? line(a,b,color) : line(-b,-a,color);
        strip(6.05,6.22,white);
        if (pit) strip(6.56,10,"#205438");
        else {
          strip(6.22,8.04,"#302f32");
          if (options.curbs && RoadSurface.hasCurb(d,edge)) {
            strip(6.22,6.99,RoadSurface.white(d) ? white : shade ? "#202538" : "#344465");
          }
          strip(8.04,10,"#6a5b2e");
        }
        strip(10,16,shade ? "#343337" : "#918b80");
      }
      if (d<.42 && (d<.148 || d>.272)) line(-6,6,white);
      if (d>=76 && d<132 && d%4<2.08) line(-.51,-.34,white);
      if (d>=1152 && d%12<1) {
        const grid = d%24<12 ? 2.5 : -2.5;
        if (d%12<.12) line(grid-1.15,grid+1.15,white);
        line(grid-1.15,grid-1.06,white);
        line(grid+1.06,grid+1.15,white);
      }
      if (y>20) line(-.95,.95,"#141418a0");
    }
  }

  function draw(ctx, state, zones, light, options) {
    const rear = rows(state,zones);
    const support = stalkShape();
    for (const side of [-1,1]) {
      ctx.save();
      ctx.translate(side<0 ? 550 : 1369,899);
      ctx.save();
      ctx.scale(side,1);
      const stalk = ctx.createLinearGradient(-35,35,-53,20);
      for (const [stop,color] of [[0,"#0d0c0e"],[.36,"#262426"],[.48,"#74716d"],[.66,"#292729"],[1,"#0e0d11"]]) {
        stalk.addColorStop(stop,color);
      }
      ctx.fillStyle = stalk;
      ctx.fill(support);
      ctx.globalAlpha = .45*(1-side*light.lateral);
      ctx.fillStyle = "#121114";
      ctx.fill(support);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0,0,31,0,Math.PI*2);
      ctx.fillStyle="#121114";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0,0,radius,0,Math.PI*2);
      ctx.clip();
      glass(ctx,side,rear,options);
      const vignette = ctx.createRadialGradient(0,0,14,0,0,30);
      vignette.addColorStop(0,"#e5e1d803");
      vignette.addColorStop(.8,"#07070908");
      vignette.addColorStop(1,"#08080b55");
      ctx.fillStyle=vignette;
      ctx.fillRect(-30,-30,60,60);
      ctx.restore();
    }
  }
  return {draw, rows};
})();
