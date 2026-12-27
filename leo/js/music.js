// The score. Everything is played live by synthesised instruments, so it can follow the action:
// level 0 exploring, 1 danger nearby, 2 fight, 3 boss.
const MODES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], harm: [0, 2, 3, 5, 7, 8, 11], phryDom: [0, 1, 4, 5, 7, 8, 10] };
// The Defender theme: scale steps and lengths in eighth notes. Every world plays its own version of it.
const HERO = [[0, 3], [4, 1], [4, 4], [3, 2], [2, 2], [1, 4], [2, 3], [4, 1], [6, 4], [5, 2], [4, 2], [4, 8], [null, 4]];
const LONE = [[4, 6], [2, 2], [3, 4], [1, 4], [0, 6], [-1, 2], [0, 8], [null, 8]];
const SPARK = [[7, 1], [4, 1], [6, 2], [4, 1], [2, 1], [4, 2], [null, 4], [5, 1], [4, 1], [2, 2], [1, 4], [null, 4]];
export const THEMES = {
  title: { bpm: 76, root: 38, mode: 'minor', ch: [0, 5, 2, 6], lead: 'horn', mel: HERO, pad: 'strings', arp: 'harp', amb: 'wind' },
  space: { bpm: 66, root: 36, mode: 'lydian', ch: [0, 1, 5, 4], lead: 'choir', mel: LONE, pad: 'glass', arp: 'bell', amb: 'space' },
  junk: { bpm: 84, root: 40, mode: 'dorian', ch: [0, 3, 0, 6], lead: 'whistle', mel: HERO, pad: 'strings', arp: 'pluck', amb: 'wind', perc: 'scrap' },
  jungle: { bpm: 92, root: 41, mode: 'dorian', ch: [0, 3, 5, 4], lead: 'flute', mel: SPARK, pad: 'warm', arp: 'marimba', amb: 'insects', perc: 'hand' },
  lava: { bpm: 72, root: 33, mode: 'phrygian', ch: [0, 1, 0, 5], lead: 'horn', mel: LONE, pad: 'dark', arp: 'low', amb: 'lava', perc: 'anvil' },
  ice: { bpm: 60, root: 42, mode: 'lydian', ch: [0, 4, 1, 5], lead: 'bell', mel: LONE, pad: 'glass', arp: 'bell', amb: 'cold' },
  desert: { bpm: 80, root: 38, mode: 'phryDom', ch: [0, 1, 0, 3], lead: 'reed', mel: SPARK, pad: 'strings', arp: 'pluck', amb: 'wind', perc: 'hand' },
  crystal: { bpm: 88, root: 43, mode: 'lydian', ch: [0, 1, 4, 2], lead: 'bell', mel: SPARK, pad: 'choir', arp: 'harp', amb: 'space' },
  hive: { bpm: 70, root: 34, mode: 'harm', ch: [0, 5, 1, 4], lead: 'choir', mel: LONE, pad: 'dark', arp: 'low', amb: 'lava', perc: 'heart' },
  ocean: { bpm: 74, root: 41, mode: 'major', ch: [0, 4, 5, 3], lead: 'flute', mel: HERO, pad: 'warm', arp: 'harp', amb: 'sea' },
  city: { bpm: 102, root: 36, mode: 'minor', ch: [0, 5, 3, 4], lead: 'synth', mel: SPARK, pad: 'warm', arp: 'acid', amb: 'city', perc: 'beat' },
  toxic: { bpm: 64, root: 35, mode: 'harm', ch: [0, 1, 5, 4], lead: 'reed', mel: LONE, pad: 'dark', arp: 'marimba', amb: 'insects', perc: 'heart' },
  machine: { bpm: 108, root: 33, mode: 'phrygian', ch: [0, 0, 1, 5], lead: 'synth', mel: LONE, pad: 'dark', arp: 'acid', amb: 'city', perc: 'anvil' },
  bone: { bpm: 58, root: 36, mode: 'harm', ch: [0, 3, 5, 4], lead: 'choir', mel: LONE, pad: 'choir', arp: 'bell', amb: 'cold', perc: 'heart' },
  sky: { bpm: 82, root: 43, mode: 'major', ch: [0, 5, 3, 4], lead: 'horn', mel: HERO, pad: 'strings', arp: 'harp', amb: 'wind' },
};
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
export class Score {
  constructor(ac, out) {
    this.ac = ac; const n = ac.sampleRate, G = v => { const g = ac.createGain(); g.gain.value = v; return g; }; this.out = G(1); this.out.connect(out);
    const len = Math.floor(n * 3.4), ir = ac.createBuffer(2, len, n); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.75 - .6 * t); d[i] = lp * Math.pow(1 - t, 2.6) * (i < 900 ? i / 900 : 1); } } this.rev = ac.createConvolver(); this.rev.buffer = ir; const rg = G(1.1); this.rev.connect(rg); rg.connect(this.out);
    this.nb = ac.createBuffer(1, n * 2, n); { const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const bus = (v, r) => { const g = G(v), s = G(r); g.connect(this.out); g.connect(s); s.connect(this.rev); return g; }; this.b = { pad: bus(1.15, .5), mel: bus(1.4, .6), arp: bus(1.15, .45), tens: bus(0, .3), bass: bus(.9, .06), drum: bus(0, .22), brass: bus(0, .4), perc: bus(.6, .3), amb: bus(.9, 0) };
    this.level = 0; this.step = 0; this.t = 0; this.bar = 0; this.amb = []; this.T = null; this.next = null; this.mi = 0; this.ml = 0;
  }
  theme(k) { if (this.k === k || !THEMES[k]) return; this.k = k; this.T = THEMES[k]; this.step = 0; this.bar = 0; this.mi = 0; this.ml = 12; const t = this.ac.currentTime; this.t = Math.max(this.t, t + .15); this.ambience(this.T.amb); }
  intensity(l) { if (l === this.level) return; const up = l > this.level; this.level = l; const t = this.ac.currentTime, set = (b, v, s) => b.gain.setTargetAtTime(v, t, s); const s = up ? .35 : 2.2; set(this.b.tens, [0, .55, .7, .75][l], s); set(this.b.drum, [0, .16, .85, 1][l], s); set(this.b.brass, [0, 0, .7, .95][l], s); set(this.b.perc, [.6, .5, .25, .15][l], s); set(this.b.mel, [1.4, 1.1, .6, .7][l], s); set(this.b.arp, [1.15, 1, .7, .45][l], s); }
  n(deg) { const S = MODES[this.T.mode], o = Math.floor(deg / 7); return this.T.root + S[deg - o * 7] + o * 12; }
  env(g, t, a, d, v, r = .2) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + d - r)); g.gain.exponentialRampToValueAtTime(.0001, t + d + r); }
  osc(type, f, t, d, dest, det = 0) { const o = this.ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(dest); o.start(t); o.stop(t + d); return o; }
  filt(type, f, q = .7) { const x = this.ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; }
  gain() { return this.ac.createGain(); }
  noise(t, d, v, type, f0, f1, q, dest) { const s = this.ac.createBufferSource(), f = this.filt(type, f0, q), g = this.gain(); s.buffer = this.nb; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + d + .02); }
  // --- instruments ---
  pad(ms, t, d) {
    const p = this.T.pad, f = this.filt('lowpass', p === 'dark' ? 420 : p === 'glass' ? 2400 : p === 'warm' ? 900 : 1300), g = this.gain(); this.env(g, t, d * .35, d, p === 'glass' ? .05 : .042, d * .4); f.connect(g); g.connect(this.b.pad); if (p === 'strings') { f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1700, t + d * .6); f.frequency.linearRampToValueAtTime(800, t + d * 1.3); }
    let dst = f; if (p === 'choir') { const a = this.filt('bandpass', 620, 5), b = this.filt('bandpass', 1080, 7), c = this.gain(); c.gain.value = 3.2; a.connect(c); b.connect(c); c.connect(f); f.frequency.value = 3000; dst = { a, b }; }
    for (const m of ms) for (const dt of p === 'glass' ? [-4, 5] : [-9, 1, 8]) { const o = this.ac.createOscillator(); o.type = p === 'glass' ? 'sine' : p === 'warm' ? 'triangle' : 'sawtooth'; o.frequency.value = hz(m + (p === 'glass' ? 12 : 0)); o.detune.value = dt; if (dst.a) { o.connect(dst.a); o.connect(dst.b); } else o.connect(dst); o.start(t); o.stop(t + d * 1.45); }
  }
  lead(kind, m, t, d, v = 1, dest = this.b.mel) {
    const g = this.gain(), f = this.filt('lowpass', 2200); f.connect(g); g.connect(dest); const vib = (o, amt, r = 5.2) => { const l = this.ac.createOscillator(), q = this.gain(); l.frequency.value = r; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(amt, t + Math.min(.5, d * .6)); l.connect(q); q.connect(o.detune); l.start(t); l.stop(t + d + .6); };
    if (kind === 'horn') { f.frequency.setValueAtTime(350, t); f.frequency.linearRampToValueAtTime(1500, t + .18); f.frequency.linearRampToValueAtTime(800, t + d); this.env(g, t, .09, d, .085 * v, .3); for (const x of [-6, 6]) vib(this.osc('sawtooth', hz(m + 12), t, d + .5, f, x), 9, 4.6); this.osc('triangle', hz(m), t, d + .5, f); }
    else if (kind === 'flute' || kind === 'whistle') { this.env(g, t, .08, d, .12 * v, .2); vib(this.osc(kind === 'flute' ? 'triangle' : 'sine', hz(m + 24), t, d + .4, f), 18); this.noise(t, Math.min(.25, d), .03 * v, 'bandpass', hz(m + 24), hz(m + 24), 3, g); }
    else if (kind === 'reed') { f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 1.2; this.env(g, t, .05, d, .16 * v, .16); const o = this.osc('sawtooth', hz(m + 12), t, d + .4, f); o.frequency.setValueAtTime(hz(m + 11), t); o.frequency.exponentialRampToValueAtTime(hz(m + 12), t + .12); vib(o, 26, 5.8); }
    else if (kind === 'choir') { const a = this.filt('bandpass', 700, 4), b = this.filt('bandpass', 1150, 6); this.env(g, t, .25, d, .5 * v, .5); a.connect(g); b.connect(g); for (const x of [-10, 0, 11]) { const o = this.osc('sawtooth', hz(m + 12), t, d + 1, a, x); o.connect(b); vib(o, 14, 4.8); } }
    else if (kind === 'synth') { f.Q.value = 6; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(600, t + d); this.env(g, t, .01, d, .05 * v, .15); for (const x of [-9, 9]) this.osc('sawtooth', hz(m + 12), t, d + .3, f, x); }
    else this.bell(m + 24, t, 1.3 * v, dest);
  }
  bell(m, t, v = 1, dest = this.b.arp) { const g = this.gain(), c = this.ac.createOscillator(), o = this.ac.createOscillator(), q = this.gain(), f = hz(m); c.frequency.value = f; o.frequency.value = f * 3.5; q.gain.setValueAtTime(f * 1.4, t); q.gain.exponentialRampToValueAtTime(1, t + .7); o.connect(q); q.connect(c.frequency); g.gain.setValueAtTime(.05 * v, t); g.gain.exponentialRampToValueAtTime(.0001, t + 2.4); c.connect(g); g.connect(dest); c.start(t); o.start(t); c.stop(t + 2.5); o.stop(t + 2.5); }
  pluck(kind, m, t, v = 1) {
    if (kind === 'bell') return this.bell(m + 24, t, v * .8); const g = this.gain(), f = this.filt('lowpass', 2600), up = { harp: 24, pluck: 12, marimba: 24, low: 0, acid: 12 }[kind], d = { harp: 1.3, pluck: .5, marimba: .35, low: .6, acid: .2 }[kind]; f.frequency.setValueAtTime(kind === 'acid' ? 1900 : 3400, t); f.frequency.exponentialRampToValueAtTime(kind === 'acid' ? 260 : 500, t + d * .7); if (kind === 'acid') f.Q.value = 9; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime((kind === 'acid' ? .045 : kind === 'low' ? .12 : .085) * v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); f.connect(g); g.connect(this.b.arp); this.osc(kind === 'marimba' ? 'sine' : kind === 'acid' ? 'sawtooth' : 'triangle', hz(m + up), t, d, f); if (kind === 'marimba') this.osc('sine', hz(m + up) * 3.93, t, .06, g);
  }
  bass(m, t, d, v = 1) { const g = this.gain(), f = this.filt('lowpass', 320 + this.level * 160); this.env(g, t, .02, d, .17 * v, .1); f.connect(g); g.connect(this.b.bass); this.osc('sine', hz(m), t, d + .3, g); this.osc('sawtooth', hz(m), t, d + .3, f, 5); }
  stac(m, t, v = 1) { const g = this.gain(), f = this.filt('lowpass', 1900); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.075 * v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .2); f.connect(g); g.connect(this.b.tens); for (const x of [-8, 7]) this.osc('sawtooth', hz(m), t, .24, f, x); }
  brass(ms, t, d, v = 1) { const g = this.gain(), f = this.filt('lowpass', 500, 1.2); f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(2300, t + .07); f.frequency.exponentialRampToValueAtTime(700, t + d); this.env(g, t, .03, d, .055 * v, .18); f.connect(g); g.connect(this.b.brass); for (const m of ms) for (const x of [-9, 6]) this.osc('sawtooth', hz(m), t, d + .3, f, x); }
  drum(k, t, v = 1, dest = this.b.drum) {
    const hit = (f0, f1, d, a, type = 'sine') => { const g = this.gain(), o = this.osc(type, f0, t, d, g); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d * .5); g.gain.setValueAtTime(a * v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.connect(dest); };
    if (k === 'taiko') { hit(110, 44, .7, .8); this.noise(t, .09, .3 * v, 'lowpass', 900, 200, 1, dest); } if (k === 'tom') hit(190, 88, .35, .5); if (k === 'kick') { hit(150, 42, .3, .75); this.noise(t, .02, .2 * v, 'highpass', 2000, 3000, 1, dest); } if (k === 'snare') { this.noise(t, .19, .32 * v, 'bandpass', 1900, 1300, .7, dest); hit(230, 170, .12, .25, 'triangle'); } if (k === 'hat') this.noise(t, .045, .12 * v, 'highpass', 8000, 9000, 1, dest); if (k === 'crash') this.noise(t, 2.2, .24 * v, 'highpass', 5200, 3000, .5, dest); if (k === 'anvil') { for (const f of [830, 1277, 2110]) hit(f, f * .99, .5, .05, 'square'); } if (k === 'scrap') { hit(410 + Math.random() * 300, 300, .13, .1, 'square'); this.noise(t, .07, .12 * v, 'bandpass', 3000, 1500, 4, dest); } if (k === 'hand') { hit(260, 190, .16, .26); } if (k === 'handL') { hit(140, 96, .28, .34); } if (k === 'heart') hit(70, 38, .28, .55);
  }
  // --- one sixteenth note ---
  tick(t) {
    const T = this.T, s = this.step % 16, s16 = 15 / T.bpm, L = this.level, bar = this.bar, c = T.ch[bar % 4], cn = [c, c + 2, c + 4], f16 = L >= 2 ? .5 : 1;
    if (s === 0) { this.pad([this.n(c), this.n(c + 4) , this.n(c + 7), this.n(c + 9)], t, s16 * 16 * 1.02); if (L < 2 && bar % 2 === 0) this.bass(this.n(c), t, s16 * 14, .42); }
    // melody: long rests while exploring, so the world can breathe
    if (this.step % 2 === 0) { if (this.ml > 0) this.ml--; if (this.ml <= 0) { const [d, len] = T.mel[this.mi % T.mel.length]; if (d !== null) this.lead(L === 3 ? 'horn' : T.lead, this.n(d + (L === 3 ? 0 : 0)) + (T.root < 36 ? 12 : 0), t, len * s16 * 2 * .92, .85 + Math.random() * .2, L === 3 ? this.b.brass : this.b.mel); this.mi++; this.ml = len; if (this.mi % T.mel.length === 0) this.ml = L >= 2 ? 16 : 32 + Math.floor(Math.random() * 3) * 16; } }
    // broken chords
    const every = T.arp === 'acid' ? 1 : T.bpm < 70 ? 4 : 2; if (s % every === 0 && Math.random() < (T.arp === 'acid' ? .8 : .72) * (bar % 8 < 6 ? 1 : .35)) { const P = [0, 2, 4, 7, 9, 7, 4, 2]; this.pluck(T.arp, this.n(c + P[(this.step / every | 0) % 8]), t, .6 + Math.random() * .5); }
    // local percussion
    const P = T.perc; if (P === 'hand') { if ([0, 6, 10].includes(s)) this.drum('handL', t, .8, this.b.perc); if ([3, 4, 7, 12, 14].includes(s) && Math.random() < .75) this.drum('hand', t, .5 + Math.random() * .4, this.b.perc); } if (P === 'scrap' && ([0, 5, 8, 11].includes(s)) && Math.random() < .6) this.drum('scrap', t, .7, this.b.perc); if (P === 'anvil' && (s === 4 || s === 12 && bar % 2)) this.drum('anvil', t, .8, this.b.perc); if (P === 'heart' && (s === 0 || s === 3)) this.drum('heart', t, s ? .6 : .9, this.b.perc); if (P === 'beat') { if (s % 8 === 0 || s === 10) this.drum('kick', t, .5, this.b.perc); if (s === 4 || s === 12) this.drum('snare', t, .35, this.b.perc); if (s % 2) this.drum('hat', t, .5, this.b.perc); }
    if (L >= 1) { const O = [0, 0, 4, 0, 2, 0, 4, 1]; this.stac(this.n(c + O[(s / f16 | 0) % 8]) + 12, t, s % 4 ? .7 : 1.15); if (L === 1 && (s === 0 || s === 6)) this.drum('taiko', t, .7); }
    if (L >= 2) {
      if ([0, 3, 6, 10, 12].includes(s)) this.bass(this.n(c), t, s16 * 1.7, 1.1); const big = L === 3; if ([0, 6, 8, 14].includes(s)) this.drum('taiko', t, s ? .75 : 1.1); if (s === 4 || s === 12) this.drum('snare', t, .9); if (s % 2 === 0) this.drum('hat', t, s % 4 ? .7 : .4); if (big && [2, 3, 10, 11, 15].includes(s)) this.drum('tom', t, .7); if (bar % 4 === 3 && s >= 12) this.drum(s % 2 ? 'tom' : 'snare', t, .5 + (s - 12) * .15); if (s === 0 && bar % 4 === 0) this.drum('crash', t, .8);
      const H = [[0, 3], [3, 2], [6, 4], [12, 3]]; for (const [a, l] of H) if (s === a && (bar % 2 === 0 || a > 3 || big)) this.brass(big ? [...cn.map(x => this.n(x) + 12), this.n(c)] : [this.n(c) + 12, this.n(c + 4) + 12], t, l * s16, a ? .8 : 1);
    }
    this.step++; if (this.step % 16 === 0) this.bar++; return s16;
  }
  run(until) { if (!this.T) return; const now = this.ac.currentTime; if (this.t < now - .3) this.t = now + .05; while (this.t < until) this.t += this.tick(this.t); }
  // --- the sound of the place itself ---
  ambience(kind) {
    const ac = this.ac, t = ac.currentTime; for (const a of this.amb) { a.g.gain.setTargetAtTime(0, t, .8); for (const o of a.n) o.stop(t + 5); } this.amb = []; const bed = (type, f, q, v, lfoR, lfoA, trem = .5) => { const s = ac.createBufferSource(), fl = this.filt(type, f, q), g = this.gain(), g2 = this.gain(), l = ac.createOscillator(), la = this.gain(), lb = this.gain(); s.buffer = this.nb; s.loop = true; l.frequency.value = lfoR; la.gain.value = lfoA; lb.gain.value = trem * .5; g2.gain.value = 1 - trem * .5; l.connect(la); la.connect(fl.frequency); l.connect(lb); lb.connect(g2.gain); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 3); s.connect(fl); fl.connect(g2); g2.connect(g); g.connect(this.b.amb); s.start(t, Math.random()); l.start(t); this.amb.push({ g, n: [s, l] }); }, drone = (f, v, type = 'sine') => { const o = ac.createOscillator(), g = this.gain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 3); o.connect(g); g.connect(this.b.amb); o.start(t); this.amb.push({ g, n: [o] }); };
    if (kind === 'wind') { bed('bandpass', 480, 1.6, .1, .07, 260, .8); bed('bandpass', 1400, 3, .025, .11, 500, .9); } if (kind === 'cold') { bed('bandpass', 900, 4, .07, .06, 420, .9); bed('highpass', 5000, .5, .008, .2, 500, .8); } if (kind === 'insects') { bed('bandpass', 4600, 22, .1, 17, 60, 1); bed('bandpass', 3300, 26, .08, 9.3, 40, 1); bed('lowpass', 500, .7, .03, .08, 120); } if (kind === 'lava') { bed('lowpass', 150, 2, .34, .23, 60, .6); bed('bandpass', 700, 2, .025, .9, 350, .9); } if (kind === 'sea') { bed('lowpass', 700, .6, .13, .11, 420, 1); bed('highpass', 2600, .5, .022, .11, 600, 1); } if (kind === 'city') { bed('lowpass', 210, 1.5, .16, .05, 50, .3); drone(55, .02); drone(110.6, .008, 'triangle'); bed('highpass', 3800, .4, .014, .3, 300, .3); } if (kind === 'space') { drone(41.2, .05); drone(61.9, .02); bed('lowpass', 260, 2, .06, .05, 110, .7); }
  }
}
