// Game state, main loop, quests, saving. Combat on foot is in ground.js, flying is in flight.js, menus are in ui.js.
import * as THREE from 'three';
import { Gfx, FX, U, makeSky } from './gfx.js';
import { Surface, Space, CAMP } from './world.js';
import { QUESTS, PLANETS, SYSTEMS, GUNS, PARTS, PART_GROUP, NPCS, ITEMS, ENEMIES } from './content.js';
import { GALAXIES, LOADOUT, BOMBS, GAL } from './content2.js';
import { $, clamp } from './util.js';
import { initAudio, sfx, engine, audio, setVol, setMusic, theme, intensity } from './audio.js';
import { Ground } from './ground.js';
import { Flight } from './flight.js';
import { UI } from './ui.js';

export const game = {
  S: null, view: 'title', open: false, gfx: null, fx: null, keys: {}, mouse: { dx: 0, dy: 0, l: 0, r: 0 }, touch: { on: false, x: 0, y: 0 }, t: 0, busy: false,
  opt: { quality: 'medium', sens: 1, invert: false, vol: .6, mvol: .7, music: true },
};
const g = game; window.GD = game; game.GUNS = GUNS;

// ---------- Saves ----------
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
g.saveKey = m => 'galatic_' + m; g.hasSave = m => store.get(g.saveKey(m)); g.save = () => { if (g.S) store.set(g.saveKey(g.S.mode), g.S); }; g.saveOpt = () => store.set('galatic_opt', g.opt);
Object.assign(g.opt, store.get('galatic_opt') || {});
g.give = id => { const S = g.S; if (S.guns.includes(id)) return; S.guns.push(id); if (S.load.length < 9) { S.load.push(id); S.gun = S.load.length - 1; } else S.load[S.gun] = id; g.ground.equip?.(); };
// Older saves pick up the new gear when they load.
const upgrade = S => { if (S.v === 2) return S; S.v = 2; if (S.mode === 'free') { S.guns = Object.keys(GUNS); S.load = [...LOADOUT]; S.parts = Object.keys(PART_GROUP); S.bombs = Object.fromEntries(Object.keys(BOMBS).map(k => [k, 10])); S.gun = 0; } else { S.load = S.guns.slice(0, 9); S.bombs = { frag: 3 }; S.gun = Math.min(S.gun, Math.max(0, S.load.length - 1)); } return S; };
export const DEFAULT_SHIP = () => ({ name: 'Rusty Promise', hull: 'scow', wings: 'stub', engine: 'twin', gun: 'pea', paint: 0xc8553d, trim: 0xe0b040 });
function newState(mode) {
  const free = mode === 'free';
  return { v: 2, load: free ? [...LOADOUT] : [], bombs: free ? Object.fromEntries(Object.keys(BOMBS).map(k => [k, k === 'nova' ? 3 : 10])) : {}, bomb: 'frag', saber: {}, mode, lvl: free ? 10 : 1, xp: 0, cr: free ? 25000 : 0, hp: 100, sh: 40, med: free ? 10 : 2, guns: free ? Object.keys(GUNS) : [], gunUp: {}, suit: 0, shUp: 0, gun: 0, q: {}, done: {}, shards: free ? 5 : 0, parts: free ? Object.keys(PART_GROUP) : ['scow', 'stub', 'twin', 'pea'], ships: free ? [DEFAULT_SHIP(), { name: 'Second Lunch', hull: 'dart', wings: 'swept', engine: 'ion', gun: 'twinpulse', paint: 0x3a6ab0, trim: 0xe8e2d4 }, { name: 'Bent Halo', hull: 'saucer', wings: 'ring', engine: 'quadpod', gun: 'storm', paint: 0x4a9c8c, trim: 0xffc861 }] : [], ship: 0, sys: 'rustbelt', planet: 'rustheap', where: 'surface', track: null, seen: { rustbelt: 1 }, gone: {}, kills: 0, god: false, density: 1 };
}
g.maxHp = () => 100 + (g.S.lvl - 1) * 10 + g.S.suit * 25; g.maxSh = () => 40 + (g.S.lvl - 1) * 5 + g.S.shUp * 20; g.power = id => (1 + .09 * (g.S.lvl - 1)) * (1 + .2 * (g.S.gunUp[id] || 0)); g.need = l => 100 + (l - 1) * 70;
g.sysOf = id => SYSTEMS.find(s => s.id === id);

// ---------- Quests ----------
g.quest = id => QUESTS[id] || g.S.q[id]?.def; g.step = id => g.quest(id)?.steps[g.S.q[id].s];
g.startQuest = (id, def) => { const S = g.S; if (S.q[id] || S.done[id]) return; S.q[id] = { s: 0, n: 0, ...(def ? { def } : {}) }; const Q = g.quest(id); if (Q.main || !S.track || !S.q[S.track]) S.track = id; g.ui.toast(Q.name, true); sfx('quest'); stepStart(id); g.save(); };
function stepStart(id) { const st = g.step(id); if (!st) return; if (st.type === 'land' && g.S.where === 'surface' && g.S.planet === st.planet) return g.event('land', st.planet); if (st.type === 'launch' && g.S.where === 'space') return g.event('launch'); if (g.view === 'surface') { g.ground.sync(); if (id === 's9' && st.type === 'kill') g.ground.ambush('harvester', 3); } if (st.type === 'space') g.flight.wave = 1; }
g.event = (type, key, n = 1) => {
  const S = g.S; if (!S) return; for (const id of Object.keys(S.q)) {
    const q = S.q[id], st = q && g.step(id); if (!st || st.type !== type || (st.key && st.key !== key) || (st.npc && st.npc !== key)) continue; if (st.planet && S.planet !== st.planet) continue;
    q.n += n; if (q.n >= (st.n || 1)) { q.s++; q.n = 0; const Q = g.quest(id); if (q.s >= Q.steps.length) complete(id, Q); else { sfx('pickup'); stepStart(id); } }
  }
};
function complete(id, Q) {
  const S = g.S, r = Q.reward || {}, L = []; delete S.q[id]; S.done[id] = 1; if (S.track === id) S.track = Object.keys(S.q).find(k => g.quest(k).main) || Object.keys(S.q)[0] || null; sfx('quest'); g.ui.toast('Mission complete', true);
  if (r.bombs) for (const b in r.bombs) { S.bombs[b] = (S.bombs[b] || 0) + r.bombs[b]; L.push(`${r.bombs[b]} × ${BOMBS[b].name.toLowerCase()}`); } if (r.gun && !S.guns.includes(r.gun)) { g.give(r.gun); L.push('New gun: ' + GUNS[r.gun].name); } if (r.part && !S.parts.includes(r.part)) { S.parts.push(r.part); L.push('New ship part: ' + PARTS[PART_GROUP[r.part]][r.part].name); } if (r.cr) { S.cr += r.cr; L.push(r.cr + ' credits'); } if (r.med) { S.med += r.med; L.push(r.med + ' medkits'); } if (r.shard) { S.shards++; L.push(`Star Key shard ${S.shards} of 5`); }
  g.ui.toast(Q.name + (L.length ? '. ' + L.join(', ') : '')); if (Q.end) setTimeout(() => g.ui.toast(Q.end), 1500); g.xp(r.xp || 0); for (const k in QUESTS) if (QUESTS[k].main && QUESTS[k].req === id && S.mode === 'story') setTimeout(() => g.S === S && g.startQuest(k), 2600); g.ground.sync?.(); if (Q.finale) setTimeout(() => g.ui.ending(Q.finale), 3500); g.save();
}
g.xp = n => { const S = g.S; S.xp += n; let up = false; while (S.xp >= g.need(S.lvl)) { S.xp -= g.need(S.lvl); S.lvl++; up = true; } if (up) { S.hp = g.maxHp(); S.sh = g.maxSh(); sfx('level'); g.ui.toast('Level ' + S.lvl, true); } };
g.available = npc => Object.values(QUESTS).filter(q => q.giver === npc && !g.S.q[q.id] && !g.S.done[q.id] && (!q.req || g.S.done[q.req] || g.S.mode === 'free'));
// Where should the marker point right now?
g.target = () => {
  const S = g.S, id = S.track; if (!id || !S.q[id]) return null; const st = g.step(id); if (!st) return null; const pl = st.planet || (st.npc && NPCS[st.npc].planet);
  if (g.view === 'surface') { if (['launch', 'space', 'mine'].includes(st.type)) return { pos: g.ground.shipPos(), text: 'Take off' }; if (st.type === 'build') return { pos: g.ground.shipPos(), text: 'Landing pad' }; if (pl && pl !== S.planet) return { pos: g.ground.shipPos(), text: 'Fly to ' + PLANETS[pl].name }; return g.ground.locate(st); }
  if (g.view === 'space') { if (pl) { const p = PLANETS[pl]; if (p.sys !== S.sys) return { text: `Open the galaxy map (M) and warp to ${g.sysOf(p.sys).name}${GAL(p.sys) !== GAL(S.sys) ? ' in ' + GALAXIES[GAL(p.sys)].name : ''}` }; return { pos: g.flight.world.planets.find(q => q.p.id === pl).pos, text: p.name }; } return g.flight.locate(st); } return null;
};

// ---------- Scenes ----------
const wait = ms => new Promise(r => setTimeout(r, ms));
g.fade = async (on, title = '', sub = '') => { if (on) { $('ft').textContent = title; $('fs').textContent = sub; $('fade').classList.remove('off'); await wait(380); } else { await wait(60); $('fade').classList.add('off'); } };
g.open$ = i => g.S.mode === 'free' || g.S.lvl >= GALAXIES[i].lvl || !!g.S.done.m12;
function leave() { intensity(0); g.ground.leave(); g.flight.leave(); g.fx.clear(); engine(false); }
g.toSurface = async (pid, first) => { if (g.busy) return; g.busy = true; const p = PLANETS[pid]; g.closeUI?.(); await g.fade(true, p.name, p.blurb); leave(); g.S.planet = pid; g.S.where = 'surface'; g.S.sys = p.sys; g.view = 'surface'; g.ground.enter(new Surface(p, g.gfx, g.S)); theme(p.biome); await prime(); g.busy = false; if (!first) g.event('land', pid); g.save(); await g.fade(false); g.ui.toast(p.name, true); g.ui.refresh(); };
g.toSpace = async (sid, from) => { if (g.busy) return; g.busy = true; const s = g.sysOf(sid); g.closeUI?.(); await g.fade(true, from === 'warp' ? s.name : 'Lift-off', from === 'warp' ? 'Warp jump complete' : 'Leaving ' + PLANETS[g.S.planet].name); leave(); g.S.where = 'space'; g.S.sys = sid; g.S.seen[sid] = 1; g.view = 'space'; g.flight.enter(new Space(s, g.gfx), from); theme('space'); await prime(); g.busy = false; if (from !== 'warp' && from !== 'load') g.event('launch'); g.save(); await g.fade(false); if (from === 'warp') g.ui.toast(s.name + ' system', true); g.ui.refresh(); };
async function prime() { await wait(20); g.active()?.update(0.001, g.t); try { g.gfx.r.compile(g.active().world.scene, g.active().cam); } catch { } await wait(20); }
g.active = () => g.view === 'surface' ? g.ground : g.view === 'space' ? g.flight : g.view === 'hangar' ? g.ui.hangar : null;
g.play = async (mode, fresh) => { initAudio(); g.lock(); const s = !fresh && g.hasSave(mode); g.S = s ? upgrade({ ...newState(mode), v: 0, ...s }) : newState(mode); $('title').classList.add('hide'); $('hud').classList.remove('hide'); if (g.touch.on) $('touch').classList.remove('hide'); g.open = false; if (g.S.where === 'space') { if (!g.sysOf(g.S.sys)) g.S.sys = 'rustbelt'; await g.toSpace(g.S.sys, 'load'); } else await g.toSurface(g.S.planet, true); if (s && mode === 'story') for (const k in QUESTS) { const Q = QUESTS[k]; if (Q.main && !g.S.done[k] && !g.S.q[k] && (!Q.req || g.S.done[Q.req])) g.startQuest(k); } if (!s) { if (mode === 'story') g.startQuest('m1'); else setTimeout(() => g.ui.toast('Everything is unlocked. Open the galaxy map from space, or pick up a bounty in camp.'), 1500); } };
g.toTitle = async () => { g.save(); g.closeUI(true); g.unlock(); await g.fade(true, 'Galatic Defender', ''); leave(); g.S = null; await title(); };
async function title() { g.view = 'title'; g.S = null; theme('title'); const w = new Surface(PLANETS.rustheap, g.gfx, { ships: [{ hull: 'dart', wings: 'xwing', engine: 'bertha', gun: 'pea', paint: 0xc8553d, trim: 0xe8e2d4 }], ship: 0 }); g.ground.enter(w, true); g.view = 'title'; $('hud').classList.add('hide'); $('touch').classList.add('hide'); $('title').classList.remove('hide'); g.ui.titleMenu(); await wait(60); await g.fade(false); }

// ---------- Input ----------
const cv = $('c'); let locked = false, noLock = 0, lastLock = 0;
g.lock = () => { if (g.touch.on || noLock > 1) return; try { const p = cv.requestPointerLock?.(); p?.catch?.(() => { noLock += .5; }); } catch { noLock++; } }; g.unlock = () => { if (locked) { locked = false; document.exitPointerLock?.(); } }; g.locked = () => locked || noLock > 1 || g.touch.on;
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === cv; if (locked) { lastLock = performance.now(); noLock = 0; } else if (was && playing() && !g.open && !g.busy) g.ui.pause(); }); document.addEventListener('pointerlockerror', () => noLock++);
const playing = () => g.view === 'surface' || g.view === 'space';
cv.addEventListener('mousedown', e => { if (!playing() || g.open) return; if (!g.locked()) { g.lock(); return; } if (e.button === 0) g.mouse.l = 1; if (e.button === 2) g.mouse.r = 1; }); addEventListener('mouseup', e => { if (e.button === 0) g.mouse.l = 0; if (e.button === 2) g.mouse.r = 0; }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if (!g.locked() || g.open || g.touch.on) return; if (Math.abs(e.movementX) > 400 || performance.now() - lastLock < 60) return; g.mouse.dx += e.movementX; g.mouse.dy += e.movementY; }); addEventListener('wheel', e => { if (playing() && !g.open) g.ground.swap?.(Math.sign(e.deltaY)); }, { passive: true });
addEventListener('keydown', e => {
  if (e.target.matches?.('input,select')) return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code) && playing() && !g.open) e.preventDefault(); if (e.repeat) return; const k = e.code;
  if (g.open) { if (k === 'Escape' || (k === 'KeyM' && g.open === 'map') || (k === 'KeyJ' && g.open === 'log') || ((k === 'KeyI' || k === 'Tab') && g.open === 'arsenal')) g.ui.back(); const n = /^Digit([1-9])$/.exec(k); if (n && g.open === 'dlg') $('dlg').querySelectorAll('button')[n[1] - 1]?.click(); return; }
  g.keys[k] = 1; if (!playing() || g.busy) return; press(k);
});
function press(k) { if (k === 'KeyE') g.active().use(); if (k === 'KeyR') g.ground.reload?.(); if (k === 'KeyH') g.heal(); if (k === 'KeyM') g.ui.map(); if (k === 'KeyJ') g.ui.log(); if (k === 'KeyI' || k === 'Tab') g.ui.arsenal(); if (g.view === 'surface') { if (k === 'KeyG') g.ground.throwBomb(); if (k === 'KeyX') g.ground.nextBomb(); if (k === 'KeyV') g.ground.drawSaber(); } if (k === 'KeyB') g.ui.hangarOpen(); if (k === 'Escape' || k === 'KeyP') g.ui.pause(); if (k === 'KeyQ') g.ground.swap?.(1); const n = /^Digit([1-9])$/.exec(k); if (n && g.view === 'surface') g.ground.select(n[1] - 1); }
addEventListener('keyup', e => { g.keys[e.code] = 0; }); addEventListener('blur', () => { g.keys = {}; g.mouse.l = g.mouse.r = 0; });
g.heal = () => { const S = g.S; if (S.med < 1) return g.ui.toast('No medkits left. Traders sell them.'); if (g.view === 'space') { const f = g.flight; if (f.hp >= f.st.hp) return; S.med--; f.hp = Math.min(f.st.hp, f.hp + f.st.hp * .5); } else { if (S.hp >= g.maxHp()) return; S.med--; S.hp = Math.min(g.maxHp(), S.hp + g.maxHp() * .55); } sfx('heal'); };
// Touch
addEventListener('touchstart', () => { if (!g.touch.on) { g.touch.on = true; if (g.S) $('touch').classList.remove('hide'); } }, { passive: true, once: true });
{ const T = $('touch'), joy = $('joy'); let jid = null, lid = null, lx = 0, ly = 0;
  T.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { const k = b.dataset.k; if (k === 'fire') { g.mouse.l = 1; lid = e.pointerId; lx = e.clientX; ly = e.clientY; } if (k === 'jump') g.keys.Space = 1; if (k === 'boost') g.keys.ShiftLeft = g.keys.ShiftLeft ? 0 : 1; if (k === 'use') press('KeyE'); if (k === 'next') press('KeyQ'); if (k === 'heal') press('KeyH'); if (k === 'map') press('KeyM'); if (k === 'menu') press('Escape'); if (k === 'bomb') { if (g.view === 'space') g.keys.KeyG = 1; else press('KeyG'); } if (k === 'block') g.mouse.r = 1; b.dataset.p = e.pointerId; return; } if (e.clientX < innerWidth * .42) { jid = e.pointerId; } else { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  addEventListener('pointermove', e => { if (e.pointerId === jid) { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.x - 64) / 52, y = (e.clientY - r.y - 64) / 52; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } g.touch.x = x; g.touch.y = y; joy.firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else if (e.pointerId === lid && g.touch.on) { g.mouse.dx += (e.clientX - lx) * 2.6; g.mouse.dy += (e.clientY - ly) * 2.6; lx = e.clientX; ly = e.clientY; } });
  const up = e => { if (e.pointerId === jid) { jid = null; g.touch.x = g.touch.y = 0; joy.firstElementChild.style.transform = ''; } if (e.pointerId === lid) lid = null; if (g.touch.on) for (const b of T.querySelectorAll('button')) if (b.dataset.p === String(e.pointerId)) { b.dataset.p = ''; if (b.dataset.k === 'fire') g.mouse.l = 0; if (b.dataset.k === 'jump') g.keys.Space = 0; if (b.dataset.k === 'bomb') g.keys.KeyG = 0; if (b.dataset.k === 'block') g.mouse.r = 0; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up); }

// ---------- Boot ----------
g.gfx = new Gfx(cv); g.fx = new FX(); g.ground = new Ground(g); g.flight = new Flight(g); g.ui = new UI(g); g.gfx.quality(g.opt.quality); setVol(g.opt.vol); audio.mvol = g.opt.mvol; audio.music = g.opt.music; addEventListener('resize', () => g.gfx.resize()); addEventListener('pagehide', () => g.save()); setInterval(() => playing() && !g.busy && g.save(), 20000);
let last = 0, acc = 0, cnt = 0;
g.frame = (dt, draw = true) => {
  g.t += dt; U.time.value = g.t; const paused = g.open && g.open !== 'hangar', a = g.view === 'title' ? g.ground : g.active(); if (!a?.world && g.view !== 'hangar') return;
  if (g.ground.stop > 0 && g.view === 'surface') { g.ground.stop -= dt; }
  a.update(paused || g.busy ? 0 : g.view === 'surface' && g.ground.stop > 0 ? dt * .25 : dt, g.t, dt); g.fx.pm.uniforms.h.value = g.gfx.h * .9; if (g.view !== 'hangar') g.fx.update(paused ? 0 : dt, a.cam); if (g.S && g.view !== 'hangar') g.ui.hud(dt); g.mouse.dx = g.mouse.dy = 0; if (draw) g.gfx.render(a.world.scene, a.cam, g.t);
};
g.loop = now => { if (g.stop) return; requestAnimationFrame(g.loop); const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, raw || .016); try { g.frame(dt); } catch (e) { console.error(e); } if (raw < .3 && !g.busy) { acc += raw; if (++cnt >= 70) { const m = acc / cnt; if (m > .026 && g.gfx.scale > .5) { g.gfx.scale *= .87; g.gfx.resize(); } else if (m < .0115 && g.gfx.scale < 1) { g.gfx.scale = Math.min(1, g.gfx.scale * 1.08); g.gfx.resize(); } acc = cnt = 0; } } };
await title(); requestAnimationFrame(g.loop);
