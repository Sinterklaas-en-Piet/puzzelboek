// Music and sound effects through Web Audio: gapless loops and crossfades. Starts after the first tap.
import { store } from "./store.js";

let ctx = null, master = null;
const buffers = {};
let current = null; // { name, src, gain }
let wanted = null;  // music asked for before unlock or while muted
const VOL = 0.6;

function load(path) {
  if (!buffers[path]) {
    buffers[path] = fetch(path).then(r => { if (!r.ok) throw new Error(path); return r.arrayBuffer(); })
      .then(b => ctx.decodeAudioData(b));
  }
  return buffers[path];
}

function stop(track, ms = 900) {
  if (!track) return;
  const t = ctx.currentTime;
  track.gain.gain.cancelScheduledValues(t);
  track.gain.gain.setValueAtTime(track.gain.gain.value, t);
  track.gain.gain.linearRampToValueAtTime(0, t + ms / 1000);
  track.src.stop(t + ms / 1000 + 0.05);
}

async function start(name) {
  const buf = await load(`music/${name}.mp3`).catch(() => null);
  if (!buf || wanted !== name || store.s.muted) return;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = name !== "finale";
  const gain = ctx.createGain();
  gain.gain.value = 0;
  src.connect(gain).connect(master);
  src.start();
  gain.gain.linearRampToValueAtTime(VOL, ctx.currentTime + 1.2);
  stop(current);
  current = { name, src, gain };
}

export const audio = {
  unlock() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    ctx.resume();
    if (wanted) { const w = wanted; wanted = null; this.play(w); }
  },
  play(name) {
    if (current && current.name === name) return;
    wanted = name;
    if (!ctx) return;
    if (!name) { stop(current); current = null; return; }
    start(name);
  },
  sfx(name, vol = 0.8) {
    if (!ctx || store.s.muted) return;
    load(`sfx/${name}.mp3`).then(buf => {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      g.gain.value = vol;
      src.buffer = buf;
      src.connect(g).connect(master);
      src.start();
    }).catch(() => {});
  },
  setMuted(m) {
    store.set({ muted: m });
    if (m) { const w = current && current.name; stop(current, 300); current = null; wanted = w; }
    else if (wanted && ctx) { const w = wanted; wanted = null; this.play(w); }
  },
  suspend() { if (ctx) ctx.suspend(); },
  resume() { if (ctx) ctx.resume(); },
};
