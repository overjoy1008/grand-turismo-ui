// The 1920 x 240 strip uses full-frame coordinates. Half sections are
// mirrored about the centreline, but incident light is evaluated per side.
function createBonnet(canvas, zones) {
  const ctx = canvas.getContext("2d");
  const shell = new Path2D(
    "M350 1085 C455 994 552 923 637 910 Q666 906 735 914 " +
    "Q798 907 879 903 C896 894 920 891 960 889 " +
    "C1000 891 1024 894 1041 903 Q1122 907 1185 914 " +
    "Q1254 906 1283 910 C1368 923 1465 994 1570 1085Z"
  );
  const trim = new Path2D("M270 1089 Q960 959 1650 1089");
  const cowl = new Path2D("M270 1089 Q960 959 1650 1089Z");
  const wing = new Path2D("M220 914 Q287 934 391 1066 L605 1090 L375 896Z");
  const seam = new Path2D("M220 914 Q287 934 391 1066");
  const bulge = new Path2D("M0 889 C52 892 73 897 82 904 Q105 921 137 1060 H0Z");
  const lip = new Path2D("M221 914 Q300 902 339 913");

  function fill(path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }
  function stroke(path,color,width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  function gradient(x,y,u,v,...colors) {
    const g = ctx.createLinearGradient(x,y,u,v);
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
    return g;
  }

  function half(side, light, dark, reflect) {
    const key = side * light.lateral;
    const lit = key > 0;
    const sideMix = Math.min(1,Math.abs(key)*3.5);
    const high = dark ? "#abc0d6" : "#fffaf3";
    ctx.save();
    ctx.translate(960,0);
    ctx.scale(side,1);

    // The central rise flattens into the two lower shoulders. The dark
    // return on the far side widens towards the windscreen.
    ctx.save();
    ctx.globalAlpha = sideMix;
    fill(bulge, gradient(0,934,110,906,
      "#e6ebfd0e", "#f2f3ff08", "#ecf1ff0a", lit ? "#161a2c20" : "#fff6e332"));
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = Math.abs(key);
    const fold = new Path2D("M64 896 Q88 906 121 1060 H166 Q119 929 116 905Z");
    fill(fold, gradient(76,926,119,912,"#27263800",
      lit ? "#2a2a4090" : "#fff8ed78", lit ? "#33334725" : "#fffaf029", "#11111b00"));
    ctx.restore();

    fill(wing,gradient(330,908,288,1026, "#21243138", "#fff9f032", "#f6f6ff12", "#3937441e"));
    if (reflect) {
      const shift = 6 * side * light.glint;
      const height = 918 + 5*light.sunlight;
      const arc = new Path2D();
      arc.moveTo(0,height-6);
      arc.quadraticCurveTo(82,height-3,94,933+shift);
      arc.quadraticCurveTo(106,946+shift,109,931+shift);
      arc.quadraticCurveTo(110,922+shift,122,924+shift);
      arc.quadraticCurveTo(228,934+shift,318,971+shift);
      const sky = new Path2D(arc);
      sky.lineTo(385,1050);
      sky.lineTo(0,1033);
      sky.closePath();
      fill(sky,gradient(0,915,0,1015,"#c1d4ee36","#d2e1ff1e","#cfdcfa09"));
      ctx.save();
      ctx.globalAlpha = dark ? .16 : .06 + .3 * Math.max(0,key);
      stroke(arc,gradient(0,911,0,953,high,high,"#f5f7ff00"),3.2);
      ctx.restore();

      // The mirror casts a short tapered shadow on the fender facing away
      // from the sun. Its length changes continuously through the corner.
      if (key < 0) {
        ctx.save();
        ctx.globalAlpha = Math.abs(key) * (dark ? .3 : .84);
        ctx.translate(0,shift*.4);
        fill(new Path2D("M390 927 Q334 910 182 939 Q321 935 390 945Z"),
          gradient(312,920,312,939,"#2b426300","#354c6ad9","#33486700"));
        ctx.restore();
      }
      const crown = new Path2D("M246 928 Q296 911 365 931");
      ctx.save();
      ctx.globalAlpha = sideMix;
      stroke(crown, gradient(250,920,365,930,"#ffffff11",lit?"#fffaf590":"#aab8cc44","#ffffff08"),4);
      ctx.restore();
      const sunX = 300 + 57 * shift / 6;
      const gleam = ctx.createRadialGradient(sunX,913,0,sunX,913,15);
      gleam.addColorStop(0,"#fffff5e0");
      gleam.addColorStop(.28,"#fff7df77");
      gleam.addColorStop(1,"#fff4e200");
      ctx.save();
      ctx.globalAlpha = dark ? .04 : Math.max(0,key);
      ctx.fillStyle = gleam;
      ctx.fillRect(205,898,185,32);
      ctx.restore();
    }
    stroke(seam,"#2525319e",1.7);
    ctx.globalAlpha = sideMix;
    stroke(lip,lit?"#fffcf287":"#202634b0",2.6);
    stroke(seam,gradient(224,914,353,1034,
      lit ? "#fff9f3bd" : "#312f3ad9", lit ? "#fff9edbc" : "#221e26ec",
      lit ? "#fff6ed88" : "#171519f5"),3.4);
    stroke(new Path2D("M228 918 Q287 937 385 1065"),lit?"#41434f44":"#fffdfc6b",1.35);
    stroke(new Path2D("M407 1044 Q395 1015 371 1012 L300 1002"),
      lit ? "#fffcf790" : "#141221b0",1.9);
    ctx.restore();
  }

  // Project a narrow band of the surroundings through the changing surface
  // slope. The lower shoulders reflect more of the trackside than the ridge.
  function clearCoat(light, dark) {
    const {s, glint} = light;
    const road = ((s % 1240) + 1240) % 1240;
    const pit = DrivePath.isPit(road);
    const height = 949 + 8*light.sunlight;
    const outline = new Path2D();
    const rail = new Path2D();
    for (let dx=-494; dx<=494; dx+=4) {
      const u = Math.abs(dx);
      const rib = Math.exp(-((u/90)**4));
      const wing = Math.exp(-(((u-315)/59)**2));
      const y = height + dx*dx*.00018 - 20*rib - 17*wing;
      const station = s + dx*.045 + glint*4 + (rib-wing)*2;
      const span = (station%4+4)%4;
      const canopy = 5*Math.sin(station*2.9) + 3*Math.sin(station*6.2) + 2*Math.cos(station*14);
      const edge = pit ? (span<.25 ? 7 : 0) : canopy;
      outline.lineTo(960+dx,y+edge);
      rail.lineTo(960+dx,y+6+.6*Math.sin(station));
    }
    outline.lineTo(1454,1050);
    outline.lineTo(466,1050);
    outline.closePath();
    const fade = gradient(0,913,0,1017,"#15182800","#192237de","#14182700");
    ctx.save();
    ctx.globalAlpha = dark ? .22 : .065;
    fill(outline,fade);
    ctx.globalAlpha = dark ? .21 : .08;
    stroke(rail,gradient(470,0,1450,0,"#faf1dd00","#f4f3fe","#babdd3aa","#faf6ed","#faf1dd00"),pit?4:3);
    ctx.restore();
  }

  function finish(light, dark, reflect) {
    ctx.save();
    ctx.clip(shell);
    const gain = light.recovery;
    const white = dark ? ["#303b55","#40516b","#394964","#313f5a"]
      : ["#b5b1b1","#cec8c5","#d5cecc","#c6bfbe"];
    fill(shell,gradient(0,888,0,1067,...white));
    if (dark && light.deep) {
      ctx.fillStyle = "rgba(12,18,31," + (.56*(1-gain)**3) + ")";
      ctx.fillRect(350,888,1220,200);
    }
    const pitShade = Math.max(0,1-Math.abs(light.s - 1240*Math.round(light.s/1240))/110);
    if (pitShade) {
      ctx.fillStyle = "rgba(21,38,68," + .12*pitShade + ")";
      ctx.fillRect(350,888,1220,200);
    }
    if (dark && gain) {
      ctx.fillStyle = "rgba(182,169,168," + gain*.48 + ")";
      ctx.fillRect(350,888,1220,200);
    }
    if (reflect) {
      ctx.save();
      ctx.globalAlpha = .1 + .9*Math.max(0,light.sunlight)**5;
      ctx.fillStyle = gradient(0,888,0,1060,"#ffffff00","#fff7e433","#ffffff00");
      ctx.fillRect(350,888,1220,200);
      ctx.restore();
    }
    half(-1,light,dark,reflect);
    half(1,light,dark,reflect);
    if (reflect) {
      clearCoat(light,dark);
      // Stretched reflections under the clear coat follow the ridge instead
      // of sliding through it as a single straight highlight.
      const mid = 931 + light.sunlight*17;
      const image = new Path2D();
      image.moveTo(560,mid+27);
      for (let dx=-400; dx<=400; dx+=8) {
        const y = mid + dx*dx*.00017 - 16*Math.exp(-((dx/92)**4)) +
          2*Math.sin(dx*.027+light.glint*4);
        image.lineTo(960+dx,y);
      }
      const center = 960 - light.glint*220;
      stroke(image,gradient(center-310,0,center+310,0,
        "#ffffff00",dark?"#c6d4e445":"#fff6e839","#ffffff00"),dark ? 4 : 7);
      stroke(image,gradient(center-170,0,center+170,0,
        "#ffffff00",dark?"#eceaf29a":"#fffdf05c","#ffffff00"),1.6);
    }
    ctx.restore();
    fill(cowl,gradient(0,1025,0,1080,...(dark ?
      ["#434f65","#576782","#424e61"] : ["#b8b2b0","#d1cbc9","#c4bdbb"])));
    stroke(new Path2D("M270 1097 Q960 968 1650 1097"),dark?"#bac8dc50":"#fff9ee66",3);
  }
  function shadowEdge(path, distance, fromRight, leaves, s) {
    const y = 956 - (distance-1.38)*74;
    for (let i=0;i<=160;i++) {
      const x = (fromRight ? 1 : -1)*(660-i*8.25);
      const raised = 14*Math.exp(-((x/87)**4));
      const fringe = leaves ? 6*Math.sin(.051*x+s*3) + 4*Math.sin(.19*x+s*4) : 0;
      path.lineTo(960+x,y+.00014*x*x-raised+fringe);
    }
  }

  return (state, options) => {
    const light = BodyLight.at(state,zones);
    const {x,y,angle} = options.motion ? BodyLight.pose(state) : {x:0,y:0,angle:0};
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.translate(960+x,60+y);
    ctx.rotate(angle);
    ctx.translate(-960,-900);
    if (options.mirrors) FenderMirrors.draw(ctx,state,zones,light,options);
    finish(light,false,options.paint);
    for (const zone of light.nearby) {
      const leaves = zone.type===1;
      const shade = new Path2D();
      shadowEdge(shade,zone.to-state.s,false,leaves,state.s);
      shadowEdge(shade,zone.from-state.s,true,leaves,state.s);
      shade.closePath();
      ctx.save();
      ctx.clip(shade);
      finish(light,true,options.paint);
      if (leaves) {
        ctx.clip(shell);
        // Sun flecks travel in the same direction as the shadow boundary.
        for (let i=0;i<64;i++) {
          const u=960+Math.sin(i*92.4)*495;
          const v=862+(state.s*84+i*97.1+55*Math.sin(i*39.7))%267;
          const length=35+20*Math.sin(i*50);
          ctx.save();
          ctx.translate(u,v);
          ctx.rotate((u-960)*.00047);
          ctx.scale(length*1.36,5+i%9);
          const sun = ctx.createRadialGradient(0,0,0,0,0,1);
          sun.addColorStop(0,"#fff7e5b0");
          sun.addColorStop(1,"#fff7e500");
          ctx.fillStyle = sun;
          ctx.fillRect(-1,-1,2,2);
          ctx.restore();
        }
      }
      ctx.restore();
    }
    stroke(trim,"#17161c",9);
  };
}
