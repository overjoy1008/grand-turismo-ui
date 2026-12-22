// Build textures once, with a fixed seed so seeking never changes the trees.
function createScenery() {
  let seed = 51297;
  const rand = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296;
  function texture(w,h,draw) {
    const canvas = document.createElement("canvas");
    canvas.width=w;
    canvas.height=h;
    draw(canvas.getContext("2d"));
    return canvas;
  }
  const palette = [
    ["#302622","#742e1d","#b54220","#d75925","#f28639"],
    ["#30281d","#735122","#b17827","#d59931","#ffc95c"],
    ["#17261c","#384325","#59602d","#788242","#a7a15b"],
    ["#251e21","#4c2021","#7c2522","#a4381f","#ce5730"],
    ["#19221c","#263623","#3f4b2f","#57623b","#7b8546"]
  ];
  function tree(colors) {
    return texture(256,320,c=>{
      c.strokeStyle="#393131";
      c.lineWidth=8;
      c.beginPath();
      c.moveTo(128,320);
      c.lineTo(126,116);
      c.stroke();
      const branches=[];
      for(let i=0;i<48;i++) {
        const a=rand()*2*Math.PI, r=Math.sqrt(rand());
        const x=126+Math.cos(a)*r*90,y=124+Math.sin(a)*r*94;
        c.lineWidth=1.5+rand()*2;
        c.beginPath();
        c.moveTo(128,180+rand()*85);
        c.quadraticCurveTo(x,164,x,y);
        c.stroke();
        branches.push({x,y});
      }
      for(const {x,y} of branches.sort((a,b)=>b.x+b.y-a.x-a.y)) {
        const base = (x+y<200?1:0) + rand()*.9;
        for(let i=0;i<240;i++) {
          const a=rand()*2*Math.PI, r=Math.sqrt(rand())*28;
          const dx=Math.sin(a)*r,dy=Math.cos(a)*r;
          const level=Math.floor(base+rand()*1.6-(dx+dy)/22);
          c.fillStyle=colors[Math.min(4,Math.max(0,level))];
          c.beginPath();
          c.arc(x+dx,y+dy,i<30?6:.5+rand()*2,0,2*Math.PI);
          c.fill();
        }
      }
    });
  }
  const trees=palette.map(tree);
  const hills=texture(4096,460,c=>{
    for(let j=0;j<3;j++) {
      c.fillStyle=["#79889a","#57666a","#384436"][j];
      for(let x=0;x<4096;x++) {
        const a=x*2*Math.PI/4096;
        const h=180+j*51+48*Math.sin(3*a+j)+34*Math.sin(7*a+j)+15*Math.sin(19*a)+rand()*6;
        c.fillRect(x,h,1,460-h);
      }
    }
    for(let i=0;i<280;i++) {
      const x=rand()*4096, h=50+rand()*110;
      for(const p of [x,x-4096]) c.drawImage(trees[Math.floor(rand()*5)],p,440-h,.85*h,h);
    }
  });
  const grain=texture(512,512,c=>{
    const pixels=c.createImageData(512,512);
    for(let i=0;i<pixels.data.length;i+=4) {
      const value=rand()>.54?255:0;
      pixels.data.set([value,value,value,rand()*46],i);
    }
    c.putImageData(pixels,0,0);
  });
  const stand=texture(384,196,c=>{
    c.fillStyle="#403e3d";
    c.fillRect(0,0,384,196);
    for(let row=0;row<12;row++) {
      const y=10+row*16;
      c.fillStyle="#7b7671";
      c.fillRect(0,y+4,384,4);
      for(let x=4;x<384;x+=13) {
        const p=x+rand()*3;
        c.fillStyle=["#e1d7bf","#222531","#404653","#ae3026","#d5aa6f","#4b5367","#786258"][Math.floor(rand()*7)];
        c.fillRect(p,y-4,8,10);
        c.fillStyle=rand()>.4?"#c29274":"#282023";
        c.fillRect(p+2,y-9,4,5);
      }
    }
  });
  return {trees,hills,grain,stand};
}
