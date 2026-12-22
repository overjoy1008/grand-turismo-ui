// 1920 x 240 lower strip. The body stays fixed to the camera while light
// and the small, abstract mirror views follow the road.
function createBonnet(canvas) {
  const ctx = canvas.getContext("2d");
  const shape = new Path2D("M365 1080 Q565 909 672 909 L735 914 Q801 908 874 904 Q897 891 960 889 Q1025 891 1046 904 L1185 915 Q1255 891 1345 943 Q1440 993 1555 1080Z");
  const paint = (path, fill) => {
    ctx.fillStyle = fill;
    ctx.fill(typeof path === "string" ? new Path2D(path) : path);
  };
  function gradient(x,y,u,v,colors) {
    const g = ctx.createLinearGradient(x,y,u,v);
    for (const [t,c] of colors) g.addColorStop(t,c);
    return g;
  }
  function mirror(x, side, state) {
    ctx.save();
    ctx.translate(x,900);
    ctx.scale(side,1);
    paint("M-58 37 Q-42 23 -22 0 L-17 12 L-36 43Z",
      gradient(-38,36,-53,18,[[0,"#111111"],[.43,"#424144"],[.64,"#141418"],[1,"#0d0d0e"]]));
    ctx.beginPath();
    ctx.arc(0,0,31,0,2*Math.PI);
    ctx.fillStyle = "#161519";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0,0,28,0,Math.PI*2);
    ctx.clip();
    const shift = state.turn * side * 18;
    ctx.rotate(.23);
    ctx.fillStyle = "#3c3935";
    ctx.fillRect(-42,-42,84,84);
    ctx.fillStyle = "#514d46";
    for (let i=0;i<8;i++) ctx.fillRect(-40,((i*9-state.s*3)%72+72)%72-36,80,1);
    ctx.fillStyle = "#255339";
    ctx.fillRect(-44,-62+shift,88,41);
    ctx.fillStyle = "#beb7ac";
    ctx.fillRect(-44,-21+shift,88,2);
    ctx.fillStyle = "#fff1";
    ctx.fillRect(-44,-40,88,80);
    ctx.restore();
  }
  return state => {
    ctx.setTransform(1,0,0,1,0,-840 + state.bump);
    ctx.clearRect(0,835,1920,260);
    mirror(550,-1,state);
    mirror(1370,1,state);
    ctx.save();
    ctx.clip(shape);
    paint(shape,gradient(0,888,0,1080,[[0,"#aaa49f"],[.22,"#e2dad6"],[.64,"#cec8c7"],[1,"#aaa6a5"]]));
    for (const side of [1,-1]) {
      ctx.save();
      ctx.translate(960,0);
      ctx.scale(side,1);
      paint("M222 915 Q305 881 410 954 L610 1080 H354 Q293 954 222 915",
        gradient(310,902,252,1012,[[0,"#9ca1a8"],[.24,"#ede8e5"],[.34,"#cac6c6"],[1,"#fff9f5"]]));
      paint("M213 914 Q302 953 374 1078 L361 1078 Q287 951 213 914",
        side===1 ? "#fff9f2" : "#383638");
      paint("M212 914 Q295 955 368 1078 L360 1078 Q288 957 212 914","#908c8c8c");
      paint("M79 904 Q126 906 216 915 L284 964 Q160 921 109 928 L121 987Z",
        gradient(102,906,99,957,[[0,"#9c9b9d66"],[.35,"#f8f4f0"],[.48,"#ccc9cb"],[1,"#a39b9622"]]));
      ctx.restore();
    }
    paint("M791 1072 Q843 913 875 903 Q950 871 1047 903 Q1090 935 1124 1072Z",
      gradient(827,981,1097,981,[[0,"#e1dad600"],[.14,"#fff9f380"],[.28,"#e4dfdf72"],
        [.49,"#ece9ea52"],[.78,"#b3b6be55"],[.9,"#777882aa"],[1,"#dbd6d508"]]));
    paint("M855 926 Q945 893 1031 913 L1076 987 Q1046 930 1028 920 Q951 900 855 926","#ffffff40");
    const glint = 960 - 410 * Math.cos(state.yaw - .35);
    ctx.fillStyle = gradient(glint-210,0,glint+210,0,[[0,"#ffffff00"],[.5,"#fff5e65e"],[1,"#ffffff00"]]);
    ctx.fillRect(0,880,1920,200);
    const station = state.s - 1240 * Math.round(state.s/1240);
    const shade = Math.max(0,1-Math.abs(station+4)/4);
    ctx.fillStyle = "rgba(26,41,69," + (shade*.54 + .13*(1-Math.cos(state.yaw))) + ")";
    ctx.fillRect(0,880,1920,200);
    ctx.restore();
    paint("M293 1084 Q960 954 1627 1084Z",gradient(0,1021,0,1080,[[0,"#aba8aa"],[.4,"#d6d0ce"],[1,"#b4aba7"]]));
    ctx.strokeStyle = "#1a191f";
    ctx.lineWidth = 9;
    ctx.stroke(new Path2D("M293 1084 Q960 954 1627 1084"));
  };
}
