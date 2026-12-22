// Shared by the live HUD and the desktop video export. Drawing is a pure
// function of the selected frame, including the brief gaps between numbers.
const StartSignal = (() => {
  function state(clip, frame) {
    const cue = clip.cues.find(([start, end]) => start <= frame && frame < end);
    if (!cue) return null;
    const [start, end, label] = cue;
    const age = frame - start;
    return {label, sweep: Math.min(1, age / 14), erase: Math.max(0, 1 - (end - frame) / 14)};
  }

  function lettering(ctx, text, width, height, y) {
    ctx.save();
    ctx.font = "70px Michroma, sans-serif";
    ctx.textAlign = "center";
    const metrics = ctx.measureText(text);
    const ascent = metrics.actualBoundingBoxAscent || 50;
    const descent = metrics.actualBoundingBoxDescent || 0;
    ctx.translate(0, y);
    ctx.scale(width / metrics.width, height / (ascent + descent));
    ctx.fillText(text, 0, (ascent - descent) / 2);
    ctx.restore();
  }

  // The isolated view includes the lap timer for an unambiguous START
  // frame. Full screen already has the independently editable timer.
  function draw(ctx, clip, frame, isolated) {
    const cue = state(clip, frame);
    const {width, height} = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(width / 480, height / 480);
    ctx.translate(240, isolated ? 292 : 240);
    ctx.fillStyle = "#fafafa";
    ctx.shadowColor = "rgba(0,0,0,.52)";
    ctx.shadowBlur = 2 * width / 480;
    if (isolated) {
      const ms = launchReading(frame).milliseconds;
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(0,0,0,.26)";
      ctx.beginPath();
      ctx.roundRect(-113, -260, 226, 38, 4);
      ctx.fill();
      ctx.restore();
      const value = "0:0" + Math.floor(ms / 1000) + "." + String(ms % 1000).padStart(3, "0");
      lettering(ctx, value, 181, 16, -241);
    }
    if (cue?.label === "START") {
      lettering(ctx, cue.label, 352, 51, 0);
    } else if (cue) {
      ctx.strokeStyle = "#fafafa";
      const angle = fraction => Math.PI * (2 * fraction - .5);
      ctx.save();
      ctx.globalAlpha = .5;
      ctx.lineWidth = 1;
      for (let i = 0; i < 60; i++) {
        ctx.beginPath();
        ctx.moveTo(0, -113);
        ctx.lineTo(0, -119);
        ctx.stroke();
        ctx.rotate(Math.PI / 30);
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, 117, angle(cue.erase), angle(cue.sweep));
      ctx.lineWidth = 5;
      ctx.stroke();
      lettering(ctx, cue.label, cue.label === "1" ? 29 : 74, 55, 0);
    }
    ctx.restore();
    return cue?.label ?? "";
  }
  return {state, draw};
})();
