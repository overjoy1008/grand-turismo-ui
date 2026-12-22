// The long run takes about a second to synthesize on a desktop. Prepare it
// while the user looks at the HUD. The audio context still starts on a gesture.
importScripts("./components/powertrain.js?v=4", "./components/tire-friction.js?v=2",
  "./components/hud-sound.js?v=1", "./preview-sound.js?v=10");

self.onmessage = ({data}) => {
  const sound = drivingSound.render(data);
  const layers = [sound.engine, sound.shifts, ...sound.tires, ...sound.hud];
  self.postMessage(sound, layers.map(channel => channel.buffer));
  self.close();
};
