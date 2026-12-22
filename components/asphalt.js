// A road-plane texture. Each scanline intersects the same plane as the
// painted track geometry. The projected texel spacing grows toward the car.
const Asphalt = (() => {
  const size = 1024, mask = size-1, texels = size/8;
  const focal = 1240, height = 1.52;

  function horizon({s,pitch,bump}) {
    const distance = s-1240*Math.round(s/1240);
    const straight = Math.exp(-((distance/73)**4));
    const d = (s%1240+1240)%1240;
    const leftVerge = Math.exp(-(((d-495)/64)**2));
    return 544+26*straight+23*leftVerge-pitch+bump;
  }

  // Integrate the road's heading once. Quantise just the loop displacement
  // to whole texture periods so a point has the same grain on either lap.
  const route = [[0,0]];
  for (let i=0;i<1240;i++) {
    const a = DrivePath.heading(i+.5);
    route.push([route[i][0]+Math.sin(a), route[i][1]+Math.cos(a)]);
  }
  for (const axis of [0,1]) {
    const end = route.at(-1)[axis];
    const closure = Math.round(end/8)*8-end;
    route.forEach((p,i) => { p[axis] += closure*i/1240; });
  }

  function camera({s, offset, yaw}) {
    const d = (s%1240+1240)%1240;
    const i = Math.floor(d), t = d-i;
    const a = DrivePath.heading(s);
    return {
      x: route[i][0]*(1-t) + route[i+1][0]*t + offset*Math.cos(a),
      z: route[i][1]*(1-t) + route[i+1][1]*t - offset*Math.sin(a),
      sin: Math.sin(yaw), cos: Math.cos(yaw)
    };
  }

  function scan(pose, y) {
    const step = height/y;
    const depth = focal*step;
    return {
      x: pose.x + depth*pose.sin - 960*step*pose.cos,
      z: pose.z + depth*pose.cos + 960*step*pose.sin,
      dx: step*pose.cos, dz: -step*pose.sin
    };
  }

  function aggregate() {
    // Fine crushed stone, intermediate chips and broad patches of binder.
    let seed = 3815;
    const noise = () => {
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      return (seed>>>24)-127.5;
    };
    const tile = new Int16Array(size*size);
    for (const [period,weight] of [[1,.76],[2,.4],[4,.2],[16,.13],[64,.1]]) {
      const n = size/period;
      const grid = Float32Array.from({length:n*n},noise);
      for (let y=0;y<size;y++) {
        const j = Math.floor(y/period), fy = y/period-j;
        const top = j*n, bottom = (j+1)%n*n;
        for (let x=0;x<size;x++) {
          const i = Math.floor(x/period), fx = x/period-i, k = (i+1)%n;
          const a = grid[top+i]*(1-fx)+grid[top+k]*fx;
          const b = grid[bottom+i]*(1-fx)+grid[bottom+k]*fx;
          tile[y*size+x] += (a*(1-fy)+b*fy)*weight;
        }
      }
    }
    return tile;
  }

  function create() {
    const tile = aggregate();
    const rubber = TireMarks.create();
    const surface = document.createElement("canvas");
    const ctx = surface.getContext("2d");
    const palette = new Uint32Array(512);
    for (let i=0;i<512;i++) {
      const shade = i-256;
      // Neutral translucent chips preserve highlights and existing shadows.
      palette[i] = shade<0 ? (Math.min(240,-shade*3)<<24) :
        ((Math.min(220,Math.round(shade*1.55))<<24)|0xffffff);
    }
    let pixels, image, wear;
    function render(state,horizon,stride,rows,options) {
      const w=1920/stride, h=560/stride;
      if (surface.width!==w) {
        surface.width=w;
        surface.height=h;
        image=ctx.createImageData(w,h);
        pixels=new Uint32Array(image.data.buffer);
        wear=new Float32Array(w);
      }
      const pose=camera(state);
      // A finite shutter smears small stones along the travel direction.
      // Attenuate the finest scale more strongly than the broader mottling.
      const metres=state.kmh/216;
      const spread=metres*texels*.32;
      const sx=Math.round(spread*pose.sin), sz=Math.round(spread*pose.cos);
      const fine=.154/(1+metres*20);
      if (!options.rubber) wear.fill(0);
      for(let row=0; row<h; row++) {
        const y=520+(row+.5)*stride-horizon;
        if(y<26) {
          pixels.fill(0,row*w,(row+1)*w);
          continue;
        }
        const line=scan(pose,y);
        if (options.rubber) rubber(wear,rows,y,stride);
        const dx=line.dx*stride*texels, dz=line.dz*stride*texels;
        let x=line.x*texels+dx*.5, z=line.z*texels+dz*.5;
        const amount=Math.min(1.17,((y-26)/305)**1.35);
        const detail=options.asphalt ? amount*fine : 0;
        const patches=options.asphalt ? amount*.025 : 0;
        const binder=options.asphalt ? Math.min(1,amount*2)*.038 : 0;
        for(let i=row*w,j=0; j<w; i++,j++,x+=dx,z+=dz) {
          const u=Math.floor(x), v=Math.floor(z);
          const rock=tile[(v&mask)*size+(u&mask)];
          const blur=tile[((v+sz)&mask)*size+((u+sx)&mask)] +
                     tile[((v-sz)&mask)*size+((u-sx)&mask)];
          const mottling=tile[((v>>3)&mask)*size+((u>>3)&mask)];
          pixels[i]=palette[256+Math.round(detail*rock+patches*blur+binder*mottling-wear[j])];
        }
      }
      ctx.putImageData(image,0,0);
      return surface;
    }
    const compact=window.matchMedia("(max-width: 1024px)");
    let last, grainOn, marksOn;
    return (c,state,horizon,rows,options) => {
      const stride=(state.kmh<18 ? 1 : 2)*(compact.matches ? 2 : 1);
      if(last!==state || surface.width!==1920/stride ||
          grainOn!==options.asphalt || marksOn!==options.rubber) {
        render(state,horizon,stride,rows,options);
        grainOn=options.asphalt;
        marksOn=options.rubber;
      }
      last=state;
      c.drawImage(surface,0,520,1920,560);
    };
  }
  return {create, camera, scan, focal, height, horizon};
})();
