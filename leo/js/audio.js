// Every sound is synthesised, so there are no audio files to load.
import { Score } from './music.js';
let ac, master, noiseBuf, eng, score, mbus, send, hum; export const audio = { vol: .6, mvol: .7, music: true, theme: 'title', level: 0 };
export function initAudio() {
  if (ac) { ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = audio.vol * .5;
    const c = ac.createDynamicsCompressor(); master.connect(c); c.connect(ac.destination); mbus = ac.createGain(); mbus.gain.value = audio.music ? audio.mvol : 0; mbus.connect(c); score = new Score(ac, mbus); score.theme(audio.theme); send = ac.createGain(); send.gain.value = .16; master.connect(send); send.connect(score.rev);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(() => { if (ac.state === 'running' && !document.hidden) score.run(ac.currentTime + .6); }, 150);
  } catch (e) { ac = null; }
}
export function setMusic(v = audio.mvol, on = audio.music) { audio.mvol = v; audio.music = on; if (mbus) mbus.gain.setTargetAtTime(on ? v : 0, ac.currentTime, .1); }
export function theme(k) { audio.theme = k; score?.theme(k); }
export function intensity(l) { audio.level = l; score?.intensity(l); }
export function setVol(v) { audio.vol = v; if (master) master.gain.value = v * .5; }
function tone(type, f0, f1, t, v, at = 0) { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(Math.max(1, f0), n); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g); g.connect(master); o.start(n); o.stop(n + t + .02); }
function hiss(f0, f1, t, v, q = 1, type = 'lowpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime; s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + t); s.connect(f); f.connect(g); g.connect(master); s.start(n, Math.random() * .5); s.stop(n + t); }
const last = {}; export function saberHum(on, k = 0) { if (!ac) return; if (!hum) { if (!on) return; const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.value = 92; o2.frequency.value = 93.4; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(); o2.start(); hum = { o, f, g }; } const t = ac.currentTime; hum.g.gain.setTargetAtTime(on ? .045 + k * .1 : 0, t, .06); hum.f.frequency.setTargetAtTime(420 + k * 1300, t, .05); hum.o.detune.setTargetAtTime(k * 300, t, .05); }
const S = {
  blaster: () => { tone('square', 900, 160, .13, .16); tone('sawtooth', 1500, 300, .08, .1); },
  pulse: () => { tone('sawtooth', 1300, 420, .07, .12); },
  scatter: () => { hiss(3500, 300, .25, .5); tone('square', 420, 60, .18, .22); },
  flamer: () => hiss(900, 400, .12, .22, 2, 'bandpass'), cryo: () => tone('sine', 1800 + Math.random() * 200, 2200, .08, .06),
  rail: () => { tone('sawtooth', 2600, 80, .4, .24); hiss(6000, 200, .4, .3); }, arc: () => { hiss(5000, 1200, .12, .3, 5, 'bandpass'); tone('square', 160, 80, .1, .12); },
  plasma: () => { tone('sine', 220, 50, .35, .5); tone('square', 500, 90, .2, .12); }, void: () => { tone('sine', 60, 260, .7, .5); tone('triangle', 900, 40, .8, .2); },
  boom: () => { hiss(1400, 60, .7, .9); tone('sine', 120, 28, .6, .7); }, hit: () => tone('square', 700, 500, .04, .07), kill: () => { tone('triangle', 420, 80, .22, .25); hiss(1800, 200, .18, .22); },
  hurt: () => { tone('sawtooth', 200, 70, .2, .28); }, enemy: () => tone('square', 380, 140, .16, .1), growl: () => { tone('sawtooth', 95, 50, .4, .22); hiss(500, 150, .35, .15); },
  reload: () => { tone('square', 200, 180, .04, .1); tone('square', 320, 300, .04, .1, .18); }, empty: () => tone('square', 140, 130, .04, .1), jump: () => hiss(700, 300, .12, .12),
  pickup: () => { tone('sine', 660, 660, .1, .18); tone('sine', 990, 990, .16, .18, .08); }, ui: () => tone('triangle', 520, 620, .05, .1), talk: () => { for (let i = 0; i < 5; i++) tone('triangle', 200 + Math.random() * 260, 180 + Math.random() * 200, .07, .1, i * .075); },
  quest: () => [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, .3, .16, i * .1)), level: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone('square', f, f, .22, .07, i * .08)),
  warp: () => { tone('sine', 50, 900, 1.4, .4); hiss(200, 6000, 1.4, .3); }, 
  twinfang: () => { tone('square', 1200, 300, .07, .13); hiss(3000, 900, .05, .12); }, repeater: () => { hiss(2600, 500, .06, .3); tone('sawtooth', 320, 90, .06, .18); }, marksman: () => { hiss(5000, 300, .2, .45); tone('square', 700, 70, .2, .22); }, needler: () => tone('triangle', 1900, 900, .06, .13), bouncer: () => { tone('sine', 700, 1500, .12, .2); tone('square', 350, 700, .1, .07); },
  acid: () => { hiss(900, 200, .2, .3, 6, 'bandpass'); tone('sine', 300, 120, .15, .2); }, sonic: () => { tone('sawtooth', 160, 40, .5, .4); tone('sine', 80, 30, .6, .6); }, hornet: () => { hiss(1200, 4000, .4, .3, 1, 'bandpass'); tone('sawtooth', 200, 500, .3, .1); }, sunbeam: () => { tone('sawtooth', 220, 230, .09, .09); tone('sine', 880, 900, .09, .07); },
  swing: () => { hiss(500, 1800, .2, .28, 3, 'bandpass'); tone('sawtooth', 115, 175, .2, .16); tone('sawtooth', 118, 160, .22, .12); }, saberOn: () => { tone('sawtooth', 50, 170, .35, .22); hiss(300, 4000, .3, .2, 2, 'bandpass'); }, clash: () => { hiss(7000, 1500, .3, .5, 2, 'bandpass'); tone('square', 900, 300, .15, .15); }, deflect: () => { tone('square', 1500, 500, .1, .16); hiss(6000, 2000, .12, .25, 3, 'bandpass'); },
  throw: () => hiss(500, 900, .15, .12, 2, 'bandpass'), beep: () => tone('square', 1500, 1500, .05, .08), freeze: () => { hiss(9000, 2500, .5, .35, 2, 'bandpass'); [2100, 2800, 3500].forEach((f, i) => tone('sine', f, f, .4, .06, i * .04)); }, nuke: () => { hiss(900, 30, 2.6, 1.2); tone('sine', 90, 18, 2.2, 1); tone('sine', 50, 22, 2.8, .8, .1); }, rifle: () => { hiss(3200, 500, .09, .16); tone('square', 520, 130, .1, .09); }, thunder: () => { hiss(500, 40, 2.6, .5); tone('sine', 60, 25, 1.6, .3, .1); }, charge: () => tone('sine', 500, 1600, .8, .05),
  heal: () => tone('sine', 400, 900, .35, .2), step: () => hiss(420, 160, .07, .07),
};
export function sfx(n, gap = .03) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime; if (t - (last[n] || 0) < gap) return; last[n] = t; S[n]?.(); }
export function engine(on, k = 0) {
  if (!ac) return;
  if (!eng) { const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(); o2.start(); eng = { o, o2, f, g }; }
  const t = ac.currentTime; eng.o.frequency.setTargetAtTime(38 + k * 60, t, .1); eng.o2.frequency.setTargetAtTime(38.6 + k * 61, t, .1); eng.f.frequency.setTargetAtTime(150 + k * 500, t, .1); eng.g.gain.setTargetAtTime(on ? .07 + k * .07 : 0, t, .15);
}
