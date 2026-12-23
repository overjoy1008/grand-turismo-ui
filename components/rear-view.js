// Web only. Project the same road backwards in a short, wide viewport.
function createRearView(canvas) {
  const context=canvas.getContext("2d",{alpha:false});
  const scale=canvas.width/1920;
  context.setTransform(scale,0,0,scale,0,canvas.height*.40-520*scale);
  const draw=createTrack(canvas,reviewClips.lap2.cues,shadeZones);
  return state=>draw({...state,rear:true,pitch:-state.pitch},
    {...sceneLayers,asphalt:false,rubber:false});
}
