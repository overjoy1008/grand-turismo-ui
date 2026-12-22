// Store the rubber left by earlier passes in road coordinates. Each row of
// the texture is a transverse cut through the circuit, at 25 cm intervals.
const TireMarks = (() => {
  const width=512, length=1240*4;
  function bake() {
    const atlas=new Uint8ClampedArray(width*length);
    let seed=9127;
    const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const drivers=Array.from({length:32},()=>({
      offset:(rand()+rand()-1)*1.65, axle:.68+.19*rand(),
      period:4+Math.floor(rand()*13), phase:rand()*Math.PI*2, width:3+rand()*4.5
    }));
    for(let j=0;j<length;j++) {
      const [center,wear]=RoadSurface.line(j/4);
      const angle=2*Math.PI*j/length;
      for(const car of drivers) {
        const path=center+car.offset+.46*Math.sin(angle*car.period+car.phase);
        const load=wear*(1.7+1.2*Math.sin(33*angle+car.phase));
        for(const side of [-1,1]) {
          const x=(path+side*car.axle+7)*width/14;
          for(let u=Math.ceil(x-car.width);u<x+car.width;u++) {
            const r=(u-x)/car.width;
            atlas[j*width+u]+=load*(1-r*r)*(.6+.8*rand());
          }
        }
      }
    }
    // Short, overlapping braking streaks. Vary the two wheel loads and
    // let each end taper out rather than stopping on a transverse seam.
    for(const start of [80,112,133,304,332,352,488,657,694,720,807,900,1004,1062]) {
      for(let pass=0;pass<7;pass++) {
        const offset=(rand()-.5)*3.9, drift=rand()*2-1;
        const n=40+Math.floor(rand()*180), begin=start*4+Math.floor(rand()*60);
        for(let i=0;i<n;i++) {
          const j=begin+i,t=i/n;
          const [center,wear]=RoadSurface.line(j/4);
          const fade=Math.sin(t*Math.PI)*wear;
          for(const side of [-1,1]) {
            const x=(center+offset+drift*t+side*.77+7)*width/14;
            for(let u=Math.round(x)-4;u<=Math.round(x)+4;u++) {
              if(u<0 || u>=width) continue;
              const r=(u-x)/4.5;
              atlas[j*width+u]+=(side>0?22:16)*fade*(1-r*r)*(.7+.6*rand());
            }
          }
        }
      }
    }
    return atlas;
  }

  // Intersect one horizontal ground-plane scan with adjacent cross sections.
  // The signed distances locate the fractional station even on a hairpin.
  function locate(rows, x, z, sample) {
    let i=sample.i;
    const distance=p=>(x-p.x)*p.sin+(z-p.z)*p.cos;
    while(i>0 && distance(rows[i])<0) i--;
    while(i<rows.length-2 && distance(rows[i+1])>0) i++;
    const p=rows[i],q=rows[i+1],a=distance(p),b=distance(q);
    const t=Math.max(0,Math.min(1,a/Math.max(.01,a-b)));
    // Correct the chord's sagitta between stations.
    const curve=p.cos*q.sin-p.sin*q.cos;
    const lateral=(x-p.x)*p.cos-(z-p.z)*p.sin;
    const next=(x-q.x)*q.cos-(z-q.z)*q.sin;
    sample.i=i;
    sample.u=(lateral*(1-t)+next*t-2*curve*t*(1-t)+7)*width/14;
    sample.v=(p.station+4*t)*4;
    return sample;
  }

  function create() {
    const atlas=bake();
    const sample={i:0};
    return (out,rows,y,stride) => {
      const dx=Asphalt.height*stride/y, z=Asphalt.focal*Asphalt.height/y;
      const left=(-960+stride*.5)*Asphalt.height/y;
      const fade=Math.min(1,Math.max(0,(y-23)/65));
      sample.i=Math.min(rows.length-2,Math.floor(z/4));
      locate(rows,left,z,sample);
      for(let i=0;i<out.length;i+=16) {
        let {u,v}=sample;
        locate(rows,left+(i+16)*dx,z,sample);
        const du=(sample.u-u)/16, dv=(sample.v-v)/16;
        for(let k=i;k<i+16;k++,u+=du,v+=dv) {
          if (u<35 || u>=477) {out[k]=0; continue;}
          const j=Math.floor(v),a=Math.floor(u);
          const index=(j+length)%length*width+a;
          const next=(index+width)%atlas.length;
          const alpha=atlas[index]+(atlas[index+1]-atlas[index])*(u-a);
          const beta=atlas[next]+(atlas[next+1]-atlas[next])*(u-a);
          out[k]=Math.min(39,(alpha+(beta-alpha)*(v-j))*fade*.64);
        }
      }
    };
  }
  return {bake,locate,create};
})();
