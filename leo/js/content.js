// All game data: guns, aliens, characters, planets, quests, ship parts. Edit here to change the game.
import { rng, pick } from './util.js';

export const GUNS = {
  blaster: { name: 'Scrap Blaster', kind: 'bolt', dmg: 16, rate: 4.5, mag: 16, reload: 1.0, spread: .006, speed: 110, color: 0xff5a3c, lvl: 1, price: 0, desc: 'Reliable laser pistol made from a toaster and spite.' },
  pulse: { name: 'Pulse Rifle', kind: 'bolt', auto: 1, dmg: 11, rate: 10, mag: 36, reload: 1.5, spread: .018, speed: 140, color: 0x4fe0ff, lvl: 2, price: 450, desc: 'Fully automatic. Holds down a trigger, holds down a hallway.' },
  scatter: { name: 'Shredder', kind: 'bolt', dmg: 11, pellets: 9, rate: 1.4, mag: 6, reload: 1.7, spread: .075, speed: 95, color: 0xffb03a, lvl: 3, price: 700, desc: 'Laser shotgun. Nine beams, one opinion.' },
  flamer: { name: 'Solar Spitter', kind: 'flame', auto: 1, dmg: 7, rate: 16, mag: 90, reload: 2.2, range: 15, color: 0xff7a1c, lvl: 5, price: 1400, desc: 'Short range star-fire. Leaves targets burning.' },
  cryo: { name: 'Cryo Ray', kind: 'beam', auto: 1, dmg: 5, rate: 14, mag: 80, reload: 1.8, range: 34, slow: 1, color: 0x9fe8ff, lvl: 7, price: 1900, desc: 'A steady freezing beam. Slows anything that breathes.' },
  rail: { name: 'Rail Lance', kind: 'rail', dmg: 130, rate: .9, mag: 5, reload: 2.1, range: 260, zoom: 1, color: 0xf4f0ff, lvl: 9, price: 2600, desc: 'Sniper beam. Goes through one alien and into the next.' },
  arc: { name: 'Arc Caster', kind: 'arc', auto: 1, dmg: 24, rate: 5, mag: 30, reload: 1.7, range: 26, color: 0xb98cff, lvl: 11, price: 3200, desc: 'Lightning that jumps between up to four targets.' },
  plasma: { name: 'Boomstick Mk IV', kind: 'bolt', dmg: 95, rate: 1.1, mag: 4, reload: 2.2, spread: 0, speed: 55, boom: 6, big: 1, color: 0x7dff5a, lvl: 5, price: 2200, desc: 'Plasma launcher. Do not fire at your own feet.' },
  void: { name: 'Void Cannon', kind: 'bolt', dmg: 60, rate: .45, mag: 2, reload: 3, spread: 0, speed: 34, hole: 1, big: 1, color: 0x8a4dff, lvl: 14, price: 9000, desc: 'Fires a small, hungry black hole.' },
};

export const ENEMIES = {
  tick: { name: 'Scrap Tick', model: 'crawler', color: 0x8a5a3a, accent: 0xff7a3a, size: .62, hp: 26, dmg: 7, speed: 6.2, ai: 'melee', reach: 1.7, xp: 8, cr: 6, barks: ['Skrrt!', 'Chk-chk-chk!'] },
  gutter: { name: 'Gutter Raider', model: 'biped', color: 0x6d7a4a, accent: 0xff4a3a, gun: 1, size: 1, hp: 48, dmg: 8, speed: 4, ai: 'ranged', range: 18, xp: 16, cr: 16, barks: ['That liver is worth forty credits!', 'Keep the kidneys fresh, boys!', 'Nothing personal. Just lunch.'] },
  gorger: { name: 'Gorger', model: 'maw', color: 0xa0405a, accent: 0xffe070, size: 1.15, hp: 85, dmg: 16, speed: 5, ai: 'melee', reach: 2.5, xp: 24, cr: 18, barks: ['DIBS ON THE LIVER!', 'I can hear your spleen!', 'Fresh! Fresh! FRESH!', 'Hold still, dinner!'] },
  stalker: { name: 'Spore Stalker', model: 'crawler', color: 0x3a7a5a, accent: 0xb0ff5a, size: 1.05, hp: 60, dmg: 14, speed: 6.5, ai: 'leap', reach: 2.2, xp: 22, cr: 14, barks: ['Ssspleen...', 'Sssoft one...'] },
  brute: { name: 'Magma Brute', model: 'brute', color: 0x3a2a2a, accent: 0xff6a1c, size: 1.75, hp: 210, dmg: 24, speed: 3, ai: 'ranged', lob: 1, range: 20, reach: 3.6, xp: 48, cr: 40, barks: ['COOK YOU. THEN EAT YOU.', 'MEDIUM RARE!'] },
  wraith: { name: 'Frost Wraith', model: 'floater', color: 0x9fc4dd, accent: 0x5ad0ff, size: 1.15, hp: 95, dmg: 13, speed: 5, ai: 'blink', range: 16, fly: 1.4, xp: 36, cr: 28, barks: ['Your heart is so... warm.', 'We only want the warm parts.'] },
  burrower: { name: 'Dune Burrower', model: 'worm', color: 0xb58450, accent: 0xff9a5a, size: 1.6, hp: 170, dmg: 26, speed: 9, ai: 'burrow', reach: 4, xp: 55, cr: 40, barks: ['GRRRMMMBLE', 'HNNNGRY SAND'] },
  sentinel: { name: 'Shard Sentinel', model: 'crystal', color: 0x7a5ac0, accent: 0xff6ae0, size: 1.2, hp: 130, dmg: 12, speed: 4, ai: 'ranged', burst: 3, range: 22, fly: 1.3, xp: 48, cr: 36, barks: ['ORGANIC TISSUE DETECTED.', 'HARVEST PROTOCOL.'] },
  harvester: { name: 'Harvester', model: 'biped', color: 0xd8d0c0, accent: 0x9aff5a, gun: 1, blades: 1, size: 1.3, hp: 190, dmg: 20, speed: 5.8, ai: 'hunter', range: 15, reach: 2.6, xp: 70, cr: 60, barks: ['This will only hurt until it stops.', 'Two lungs? How greedy.', 'Label the jar. Quickly.'] },
  // bosses
  bigappetite: { name: 'Big Appetite', model: 'maw', color: 0xc03a4a, accent: 0xffe070, size: 3.1, hp: 620, dmg: 26, speed: 5, ai: 'boss', reach: 5, pat: ['slam', 'summon', 'charge'], minion: 'gorger', boss: 1, xp: 220, cr: 260, barks: ['I SKIPPED BREAKFAST FOR THIS!', 'SOMEBODY BRING ME A FORK!'] },
  slagjaw: { name: 'Slagjaw', model: 'brute', color: 0x2a1a1c, accent: 0xff5a10, size: 3.4, hp: 900, dmg: 30, speed: 3.6, ai: 'boss', reach: 6, pat: ['volley', 'slam', 'volley'], minion: 'brute', boss: 1, xp: 320, cr: 380, barks: ['THE FORGE IS MY STOVE!', 'YOU WILL SIZZLE!'] },
  hush: { name: 'The Hush', model: 'floater', color: 0xdde8ff, accent: 0x3ab0ff, size: 3, hp: 1000, dmg: 24, speed: 5.5, ai: 'boss', fly: 2, reach: 4, pat: ['volley', 'blink', 'summon', 'volley'], minion: 'wraith', boss: 1, xp: 420, cr: 480, barks: ['...be quiet...', '...even your heartbeat is loud...'] },
  thousandteeth: { name: 'Old Thousandteeth', model: 'worm', color: 0x8a5a34, accent: 0xffd05a, size: 3.6, hp: 1250, dmg: 34, speed: 11, ai: 'burrow', reach: 7, boss: 1, xp: 520, cr: 600, barks: ['A THOUSAND TEETH. ONE OF YOU.', 'I ATE A MOON ONCE.'] },
  discord: { name: 'Discord', model: 'crystal', color: 0x4a2a80, accent: 0xff3ac0, size: 3.2, hp: 1300, dmg: 26, speed: 5, ai: 'boss', fly: 2.2, reach: 4, pat: ['volley', 'volley', 'blink', 'summon'], minion: 'sentinel', boss: 1, xp: 640, cr: 750, barks: ['WRONG NOTE. REMOVE THE ORGAN.', 'SCREAM IN TUNE.'] },
  queen: { name: 'The Larder Queen', model: 'queen', color: 0x8a1f3a, accent: 0xc8ff4a, size: 3.6, hp: 2600, dmg: 34, speed: 4.6, ai: 'boss', reach: 7, pat: ['slam', 'volley', 'summon', 'charge', 'volley'], minion: 'harvester', boss: 1, xp: 1500, cr: 3000, barks: ['COME IN, LITTLE SNACK. WIPE YOUR FEET.', 'I KEPT A JAR JUST FOR YOU!', 'EVERY GALAXY NEEDS A DINNER TABLE!'] },
};

// Characters who would rather talk. look: model settings.
export const NPCS = {
  mags: { name: 'Mags Oddwrench', role: 'Four-armed mechanic', planet: 'rustheap', look: { model: 'biped', color: 0xd08a4a, accent: 0x4fe0d0, arms: 4, size: 1.08, hat: 'goggles' }, shop: 1,
    hello: ['Mind the sharp bits. It is all sharp bits.', 'You break it, you bought it. You fix it, also you bought it.'],
    chat: [['How did I end up in a junkyard?', 'Escape pod, dropped out of the sky at breakfast. I sold the pod. You are welcome to the crater.'], ['Who are these organ thieves?', 'The Larder. They fly around in clean white ships stealing insides. Somebody at the top has a very big appetite and a very small conscience.'], ['Any tips for a new pilot?', 'Big engine, small regrets. And land with the pointy end forward.']] },
  gizmo: { name: 'Gizmo-7', role: 'Salvage robot', planet: 'rustheap', look: { model: 'robot', color: 0xe0c050, accent: 0x5affc0, size: .72 },
    hello: ['BEEP. That was sarcasm. I am learning.', 'I contain no organs. I sleep wonderfully.'],
    chat: [['Are you really a robot?', 'I am 94 percent robot. The rest is a sandwich someone dropped in me.'], ['What happened to this planet?', 'It was a parking lot. Then people forgot where they parked. For nine hundred years.']] },
  thrum: { name: 'Elder Thrum', role: 'Mushroom-folk elder', planet: 'verdara', look: { model: 'shroom', color: 0xe8d8b8, accent: 0x58e0b0, cap: 0xc0485a, size: 1.35 },
    hello: ['Sit. The moss is listening, and it likes gossip.', 'Your footsteps are loud. Your heart is louder. They can hear it too.'],
    chat: [['What is a Star Key?', 'Five shards. Long ago we broke the key and hid the pieces, so that nobody could open the road to the Pantry. Now somebody must.'], ['Can you talk to the trees?', 'Yes. They mostly complain about birds.']] },
  pip: { name: 'Pip', role: 'Very small, very excited', planet: 'verdara', look: { model: 'shroom', color: 0xf0e0a0, accent: 0xffe05a, cap: 0x4a90e0, size: .62 },
    hello: ['HI! HI! You are SO TALL! Do you know any other tall people?', 'I saw a bug today. It was a GOOD bug.'],
    chat: [['What do you do for fun?', 'I yell into holes! Sometimes a hole yells back and then we RUN!'], ['Are you scared of the Gorgers?', 'No! Yes. A medium amount.']] },
  vessa: { name: 'Forgemother Vessa', role: 'Keeper of the great forge', planet: 'cindermaw', look: { model: 'brute', color: 0x5a3a34, accent: 0xffb040, size: 1.25 },
    hello: ['Careful. The floor is lava. I do not mean that as a game.', 'Everything worth having has been on fire at least once.'],
    chat: [['How do you live here?', 'We drink a great deal of water and we do not wear socks.'], ['Is Slagjaw one of your people?', 'He was my apprentice. Then he started grilling the customers.']] },
  korr: { name: 'Korr the Unburnt', role: 'Arms dealer', planet: 'cindermaw', look: { model: 'biped', color: 0x7a4ab0, accent: 0xffd040, size: 1.2, hat: 'horns' }, shop: 1,
    hello: ['Welcome! Everything here is legal somewhere.', 'Touch nothing. Unless you are buying it. Then touch it.'],
    chat: [['Why "the Unburnt"?', 'Because my brother is Korr the Burnt. Family dinners are awkward.']] },
  ilu: { name: 'Ilu of the Long Quiet', role: 'Aurora singer', planet: 'hushfall', look: { model: 'floater', color: 0xc8e0f0, accent: 0xa0ffd8, size: 1.3, friendly: 1 },
    hello: ['Speak softly. The ice remembers everything.', 'You carry a great deal of noise for one person.'],
    chat: [['What are the lights in the sky?', 'Songs that froze on the way up. In summer they fall, and we have a concert.']] },
  brine: { name: 'Captain Brine', role: 'Stranded star-pilot', planet: 'hushfall', look: { model: 'biped', color: 0x4a90a0, accent: 0xffa03a, size: 1.05, hat: 'fin' }, shop: 1,
    hello: ['I parked here for ten minutes in the year 2290.', 'Do not lick anything on this planet. Trust me on it.'],
    chat: [['Any flying advice?', 'If they are behind you, hit the boost, roll, and come round. If they are in front of you, congratulations.']] },
  oraya: { name: 'Oraya Sandreader', role: 'Keeper of the ruins', planet: 'duneveil', look: { model: 'biped', color: 0xc07a50, accent: 0x50e0ff, size: 1.15, hat: 'hood', arms: 2 },
    hello: ['The sand says you would come. The sand also says you owe it money.', 'Step where I step. Nothing under here is asleep.'],
    chat: [['Who built these ruins?', 'People who dug too deep, found teeth, and moved.']] },
  sweetmeat: { name: 'Dr. Sweetmeat', role: 'Definitely a doctor', planet: 'duneveil', look: { model: 'maw', color: 0xe8b0b8, accent: 0xffffff, size: 1, hat: 'top' }, liar: 1,
    hello: ['Ah! A patient! And so... complete.', 'Free checkup today. I only need to look inside.'],
    chat: [['Where did you study medicine?', 'In a kitchen! I mean a hospital. A hospital with a very large oven.']] },
  chime: { name: 'Chime', role: 'Living crystal', planet: 'prismere', look: { model: 'crystal', color: 0x60c8e0, accent: 0x9affff, size: 1, friendly: 1 },
    hello: ['*ting* You are a soft shape. We like soft shapes.', '*ting-ting* We rang. You came. How musical.'],
    chat: [['Do crystals eat?', 'Sunlight, mostly. Sometimes a compliment.']] },
  quill: { name: 'Quartermaster Null', role: 'Robot shopkeeper', planet: 'prismere', look: { model: 'robot', color: 0x5a6a80, accent: 0xff5a8a, size: 1.1 }, shop: 1,
    hello: ['Greetings, valued wallet.', 'All sales are final. So are most customers.'],
    chat: [['Got anything really dangerous?', 'Third shelf. The one that is bending slightly towards itself.']] },
  nib: { name: 'Nib', role: 'Vegetarian Gorger', planet: 'carrion', look: { model: 'maw', color: 0x8aa060, accent: 0xffe070, size: .8, hat: 'leaf' },
    hello: ['Please do not shoot! I only eat turnips!', 'Shh. They think I am in the freezer.'],
    chat: [['You really do not eat people?', 'I tried a toe once. By accident. It was my own.'], ['What is the Queen like?', 'Picture your worst aunt. Now she has eight legs and a menu.']] },
};

export const BIOMES = {
  junk: { label: 'Junkyard', top: 0x2f7480, hor: 0xd8ab84, bot: 0x5a3a2a, g1: 0x7c6656, g2: 0x5a5049, cliff: 0x6a4636, sun: 0xffd9ae, sunI: 3.4, sunDir: [-.6, .42, -.5], fog: .0062, cloud: .55, amp: 7, freq: .013, liquid: null, grav: 18, amb: .9 },
  jungle: { label: 'Fungal jungle', top: 0x0e4c5c, hor: 0x9fd8a4, bot: 0x18402a, g1: 0x4c6838, g2: 0x5e5838, cliff: 0x4a5440, sun: 0xfff0b8, sunI: 3, sunDir: [.5, .62, .4], fog: .0085, cloud: .5, amp: 10, freq: .012, liquid: { c: 0x1f8f86, e: .15, y: -4.5 }, grav: 17, amb: .9 },
  lava: { label: 'Volcanic', top: 0x1a0e18, hor: 0xb8401c, bot: 0x300c08, g1: 0x52444a, g2: 0x382e34, cliff: 0x5e3a32, sun: 0xff9a60, sunI: 2.6, sunDir: [.3, .38, -.7], fog: .0085, cloud: .9, amp: 11, freq: .014, liquid: { c: 0xff4a0a, e: 2.4, y: -3.2, hurt: 14 }, grav: 21, amb: 1.7 },
  ice: { label: 'Frozen', top: 0x0c2c5c, hor: 0xa8cce4, bot: 0x8aa8c0, g1: 0xe4eef6, g2: 0xa8c4d8, cliff: 0x6a88a4, sun: 0xffe8d8, sunI: 2.6, sunDir: [-.7, .3, .4], fog: .0075, cloud: .3, aurora: 1, stars: .7, amp: 12, freq: .011, liquid: { c: 0x2a7fb0, e: .2, y: -5.5 }, grav: 14, amb: .85, snow: 1 },
  desert: { label: 'Desert ruins', top: 0x2f78b0, hor: 0xd8b078, bot: 0xa07840, g1: 0xc08a4c, g2: 0xa06a38, cliff: 0x94522e, sun: 0xffe8c0, sunI: 3.1, sunDir: [.6, .6, -.3], fog: .0048, cloud: .15, amp: 9, freq: .01, dunes: 1, liquid: null, grav: 18, amb: 1 },
  crystal: { label: 'Crystal reef', top: 0x140e38, hor: 0xb858a0, bot: 0x2a1c50, g1: 0x54447c, g2: 0x34305c, cliff: 0x6a4a8c, sun: 0xffc0f0, sunI: 2.2, sunDir: [-.4, .5, -.6], fog: .007, cloud: .25, stars: 1, amp: 10, freq: .015, liquid: { c: 0x30c8d8, e: .7, y: -4.5 }, grav: 10, amb: 1.6 },
  hive: { label: 'Living hive', top: 0x1e2018, hor: 0x9a8a48, bot: 0x3a2018, g1: 0x74444a, g2: 0x4a2c3a, cliff: 0x92605a, sun: 0xffdca0, sunI: 2.6, sunDir: [.2, .45, -.7], fog: .0085, cloud: .8, amp: 9, freq: .016, liquid: { c: 0xa8d020, e: 1.1, y: -3.6, hurt: 9 }, grav: 18, amb: .9 },
};

export const PLANETS = {
  rustheap: { name: 'Rustheap', biome: 'junk', lvl: 1, seed: 11, enemies: ['tick', 'tick', 'gutter'], r: 420, orbit: 4200, ang: .4, blurb: 'Nine hundred years of lost luggage.' },
  verdara: { name: 'Verdara', biome: 'jungle', lvl: 3, seed: 23, enemies: ['gorger', 'gorger', 'stalker'], r: 520, orbit: 7600, ang: 1.5, blurb: 'Mushrooms taller than buildings, and politer.' },
  cindermaw: { name: 'Cindermaw', biome: 'lava', lvl: 5, seed: 37, enemies: ['brute', 'gorger', 'tick'], r: 460, orbit: 4600, ang: 2.4, blurb: 'Home of the great forge. Bring sunscreen.' },
  hushfall: { name: 'Hushfall', biome: 'ice', lvl: 7, seed: 41, enemies: ['wraith', 'wraith', 'stalker'], r: 500, orbit: 8200, ang: 4, ring: 0xbfe0ff, blurb: 'So cold that sound freezes.' },
  duneveil: { name: 'Duneveil', biome: 'desert', lvl: 9, seed: 53, enemies: ['burrower', 'gutter', 'harvester'], r: 560, orbit: 5000, ang: .9, blurb: 'Lovely ruins. Hungry sand.' },
  prismere: { name: 'Prismere', biome: 'crystal', lvl: 11, seed: 67, enemies: ['sentinel', 'sentinel', 'wraith'], r: 440, orbit: 8800, ang: 3.2, ring: 0xff90e0, blurb: 'A reef of singing glass.' },
  carrion: { name: 'Carrion', biome: 'hive', lvl: 14, seed: 79, enemies: ['harvester', 'gorger', 'gorger', 'sentinel'], r: 620, orbit: 5200, ang: 5, blurb: 'The Pantry. Everything here is a mouth.' },
};

export const SYSTEMS = [
  { id: 'rustbelt', name: 'Rustbelt', x: .30, y: .62, planets: ['rustheap', 'verdara'], star: 0xffd8a0, neb: [0x1c5a60, 0x7a3a28] },
  { id: 'emberline', name: 'Emberline', x: .42, y: .43, planets: ['cindermaw', 'hushfall'], star: 0xff8a5a, neb: [0x7a2418, 0x1c3a70] },
  { id: 'glasswake', name: 'Glasswake', x: .58, y: .58, planets: ['duneveil', 'prismere'], star: 0xe8e8ff, neb: [0x5a2880, 0x1a7080] },
  { id: 'pantry', name: 'The Pantry', x: .74, y: .33, planets: ['carrion'], star: 0xff4a5a, neb: [0x801c2c, 0x405a10], locked: 1 },
];

// Uncharted space: 22 generated star systems, different planets in each.
const A = ['Kel', 'Vor', 'Ash', 'Ny', 'Tor', 'Quo', 'Mir', 'Zan', 'Ob', 'Lua', 'Dre', 'Hex', 'Ith', 'Pol', 'Sar', 'Gru'];
const B = ['ara', 'ion', 'eth', 'os', 'umbra', 'ix', 'ade', 'oon', 'ulon', 'ys', 'andor', 'emi', 'ax', 'orra'];
const EN = { junk: ['tick', 'gutter', 'gutter'], jungle: ['stalker', 'gorger', 'stalker'], lava: ['brute', 'tick', 'gorger'], ice: ['wraith', 'stalker', 'gutter'], desert: ['burrower', 'gutter', 'tick'], crystal: ['sentinel', 'wraith', 'sentinel'], hive: ['harvester', 'gorger', 'stalker'] };
const LOOKS = ['biped', 'robot', 'shroom', 'floater', 'crystal', 'maw', 'brute'];
const HELLOS = ['A visitor! With all your parts still in!', 'You are not from here. Neither am I. Do not tell anyone.', 'We had rain last year. It was the exciting year.', 'If you see my cousin, tell him he still owes me a leg.', 'Buy something or say something nice.', 'I like your ship. I would like it more if it were mine.'];
const LORE = [['What is it like out here?', 'Quiet. Then loud. Then quiet, but with fewer neighbours.'], ['Seen the Larder around?', 'They come through with clean gloves and dirty intentions.'], ['Heard any good rumours?', 'They say there is a black hole that gives refunds. I have not tried it.'], ['What do you eat?', 'Soup. Only soup. Please stop asking what is in the soup.'], ['How do I get stronger?', 'Take bounties off the board. Buy better guns. Do not get eaten. In that order.']];
{
  const r = rng(9042), bio = Object.keys(EN);
  for (let i = 0; i < 22; i++) {
    let x, y, tries = 0;
    do { x = .07 + r() * .86; y = .09 + r() * .82; tries++; } while (tries < 80 && SYSTEMS.some(s => Math.hypot(s.x - x, (s.y - y) * .6) < .075));
    const id = 'x' + i, name = pick(A, r) + pick(B, r), n = 1 + Math.floor(r() * 3), ps = [];
    const base = Math.max(2, Math.round(Math.hypot(x - .3, y - .62) * 26));
    for (let k = 0; k < n; k++) {
      const b = pick(bio, r), pid = id + 'p' + k, lvl = Math.min(22, base + Math.floor(r() * 3));
      PLANETS[pid] = { name: name + ' ' + ['I', 'II', 'III'][k], biome: b, lvl, seed: 1000 + i * 17 + k * 5, hue: (r() - .5) * .34, enemies: EN[b], r: 340 + r() * 300, orbit: 4300 + k * 3600, ang: r() * 6.28, ring: r() < .3 ? 0xe0d0c0 : 0, wild: 1, blurb: 'Uncharted world.' };
      ps.push(pid);
      for (let q = 0; q < 2; q++) {
        const hue = Math.floor(r() * 0xffffff);
        NPCS[pid + 'n' + q] = { name: pick(A, r) + pick(['bo', 'ma', 'zik', 'lo', 'dun', 'wee', 'po'], r), role: q ? 'Trader' : 'Local', planet: pid, shop: q ? 1 : 0, liar: !q && r() < .3 ? 1 : 0, look: { model: pick(LOOKS, r), color: hue | 0x404040, accent: 0x5affc0, size: .8 + r() * .5, friendly: 1 }, hello: [pick(HELLOS, r), pick(HELLOS, r)], chat: [pick(LORE.slice(0, 2), r), pick(LORE.slice(2), r)] };
      }
    }
    SYSTEMS.push({ id, name, x, y, planets: ps, star: pick([0xffd8a0, 0xff8a5a, 0xcfe0ff, 0xfff4d8], r), neb: [pick([0x1c5a60, 0x5a2880, 0x7a2418, 0x1c3a70], r), pick([0x7a3a28, 0x1a7080, 0x5a1c50, 0x405a10], r)], wild: 1 });
  }
}
for (const s of SYSTEMS) for (const p of s.planets) { PLANETS[p].sys = s.id; PLANETS[p].id = p; }

// Story missions run one after another. Side missions are offered by the character named in `giver`.
const T = (npc, say) => ({ type: 'talk', npc, say, text: 'Talk to ' + NPCS[npc].name });
export const QUESTS = {
  m1: { name: 'Woken by a wrench', main: 1, steps: [T('mags', ['You are awake! Good. I was about to sell your boots.', 'This is Rustheap. Everything the galaxy throws away lands here, and this morning that was you.', 'Take this blaster. If anything asks about your kidneys, the answer is pew.'])], reward: { gun: 'blaster', xp: 20 } },
  m2: { name: 'Tick season', main: 1, req: 'm1', steps: [{ type: 'kill', key: 'tick', n: 5, planet: 'rustheap', text: 'Zap Scrap Ticks' }, T('mags', ['Nice shooting. Only two of those shots nearly hit me.', 'You want off this rock? Then you need a ship, and nobody here sells one that works. So we build one.'])], reward: { cr: 80, xp: 60, med: 1 } },
  m3: { name: 'A ship of your own', main: 1, req: 'm2', steps: [{ type: 'collect', key: 'shippart', n: 3, planet: 'rustheap', text: 'Find ship parts in the scrap' }, { type: 'build', n: 1, text: 'Build your ship at the landing pad' }], reward: { cr: 150, xp: 80 }, end: 'She flies! Probably! Get in the ship and take off.' },
  m4: { name: 'First light', main: 1, req: 'm3', steps: [{ type: 'launch', n: 1, text: 'Board your ship and take off' }, { type: 'space', n: 3, text: 'Shoot down Larder raiders' }], reward: { cr: 250, xp: 120, part: 'swept' }, end: 'Clean shooting. A voice on the radio says: "Come to Verdara. Bring the noisy gun."' },
  m5: { name: 'Something with teeth', main: 1, req: 'm4', steps: [{ type: 'land', planet: 'verdara', n: 1, text: 'Fly to Verdara and land' }, T('thrum', ['You hear chewing? That is the Gorgers. They came for our insides, and mushrooms barely have insides.', 'Drive them off and I will tell you how to stop the ones who sent them.']), { type: 'kill', key: 'gorger', n: 6, planet: 'verdara', text: 'Drive off the Gorgers' }, T('thrum', ['The moss is calmer. Take this. We found it in a Gorger. It is mostly clean.'])], reward: { gun: 'scatter', cr: 300, xp: 160 } },
  m6: { name: 'Big Appetite', main: 1, req: 'm5', steps: [{ type: 'boss', key: 'bigappetite', n: 1, planet: 'verdara', text: 'Defeat Big Appetite' }, T('thrum', ['He is gone, and the forest is already growing over his chair.', 'This is a shard of the Star Key. Four more, and the road to the Pantry opens. Go to Cindermaw, in the Emberline system. Ask for the Forgemother.'])], reward: { shard: 1, cr: 400, xp: 200 } },
  m7: { name: 'The forge goes cold', main: 1, req: 'm6', steps: [T('vessa', ['A shard-carrier! Ha! And I dressed for work.', 'My forge is dying. Slagjaw stole its ember cores to heat his dinner. Bring me four.']), { type: 'collect', key: 'ember', n: 4, planet: 'cindermaw', text: 'Recover ember cores' }, { type: 'boss', key: 'slagjaw', n: 1, planet: 'cindermaw', text: 'Put out Slagjaw' }, T('vessa', ['The forge breathes again. I made you something. Point it away from your face.', 'Hushfall is next, in this same system. Dress warmly.'])], reward: { gun: 'flamer', shard: 1, cr: 600, xp: 320 } },
  m8: { name: 'The long quiet', main: 1, req: 'm7', steps: [T('ilu', ['Something is eating the songs, and then it eats the singers.', 'Light the old beacon and guard it. The Hush cannot bear a loud light.']), { type: 'hold', n: 40, planet: 'hushfall', text: 'Guard the beacon (seconds)' }, { type: 'boss', key: 'hush', n: 1, planet: 'hushfall', text: 'Silence The Hush' }, T('ilu', ['Listen. That is music. You did that.', 'The Glasswake system holds the last two shards. Begin in the sand.'])], reward: { gun: 'cryo', shard: 1, cr: 800, xp: 420 } },
  m9: { name: 'Under the sand', main: 1, req: 'm8', steps: [T('oraya', ['The shard is inside something large that is inside the desert.', 'Collect the three story-tablets. They will tell us how to wake him up angry.']), { type: 'collect', key: 'tablet', n: 3, planet: 'duneveil', text: 'Collect story-tablets' }, { type: 'boss', key: 'thousandteeth', n: 1, planet: 'duneveil', text: 'Beat Old Thousandteeth' }, T('oraya', ['A thousand teeth, and you still have all your fingers. Good.', 'Take my grandmother\'s rail lance. She was a very quiet woman, from very far away.'])], reward: { gun: 'rail', shard: 1, cr: 1000, xp: 520 } },
  m10: { name: 'The choir out of tune', main: 1, req: 'm9', steps: [T('chime', ['*ting* The Sentinels were our choir. Now they sing the Larder\'s song.', 'Break six of them gently, or as gently as you do things.']), { type: 'kill', key: 'sentinel', n: 6, planet: 'prismere', text: 'Break corrupted Sentinels' }, { type: 'boss', key: 'discord', n: 1, planet: 'prismere', text: 'Shatter Discord' }, T('chime', ['*ting* In tune. The fifth shard is yours. So is this lightning.', 'The Star Key is whole. The road to the Pantry is open.'])], reward: { gun: 'arc', shard: 1, cr: 1300, xp: 650 } },
  m11: { name: 'Open the Pantry', main: 1, req: 'm10', steps: [{ type: 'land', planet: 'carrion', n: 1, text: 'Warp to The Pantry and land on Carrion' }, T('nib', ['Do not shoot! I am Nib! I am a vegetarian!', 'The Queen keeps everyone she catches in stasis jars. They are alive. Open the jars and the kitchen falls apart.']), { type: 'collect', key: 'jar', n: 5, planet: 'carrion', text: 'Open stasis jars' }, { type: 'kill', key: 'harvester', n: 5, planet: 'carrion', text: 'Stop the Harvesters' }], reward: { cr: 1600, xp: 900, med: 5 }, end: 'The kitchen alarms are ringing. She knows you are here.' },
  m12: { name: 'The Larder Queen', main: 1, req: 'm11', steps: [{ type: 'boss', key: 'queen', n: 1, planet: 'carrion', text: 'Defeat the Larder Queen' }], reward: { gun: 'void', cr: 6000, xp: 2000 }, finale: 1 },

  s1: { name: 'A few loose screws', giver: 'gizmo', req: 'm1', ask: 'I have lost five of my shiniest bolts. Without them my left arm is more of a suggestion. Will you look?', steps: [{ type: 'collect', key: 'bolt', n: 5, planet: 'rustheap', text: 'Find Gizmo\'s bolts' }, T('gizmo', ['BEEP. That was joy. Here, I built you this ship part from things that fell on me.'])], reward: { cr: 90, xp: 60, part: 'quadpod' } },
  s2: { name: 'Bad neighbours', giver: 'gizmo', req: 'm2', ask: 'Gutter Raiders have moved in next door. They sell organs. They also play music very late. Please remove six.', steps: [{ type: 'kill', key: 'gutter', n: 6, planet: 'rustheap', text: 'Clear out Gutter Raiders' }, T('gizmo', ['Silence at last. I took this off their wall. It is a gun. It goes pew very often.'])], reward: { gun: 'pulse', cr: 120, xp: 90 } },
  s3: { name: 'Rock breaker', giver: 'mags', req: 'm4', ask: 'There is good metal in the asteroids up there. Crack eight for me and I will share.', steps: [{ type: 'mine', n: 8, text: 'Blast asteroids in space' }, T('mags', ['Look at that shine. Here is your cut, and a hull I was saving for somebody sensible.'])], reward: { cr: 350, xp: 120, part: 'brick' } },
  s4: { name: 'Pip\'s pet rock', giver: 'pip', req: 'm4', ask: 'I lost my pet rock! His name is GERALD! He is a ROCK! Can you find him PLEASE?', steps: [{ type: 'collect', key: 'gerald', n: 1, planet: 'verdara', text: 'Find Gerald' }, T('pip', ['GERALD! He says thank you! He says it very quietly!'])], reward: { cr: 200, xp: 120, med: 2 } },
  s5: { name: 'Stalkers in the spores', giver: 'thrum', req: 'm5', ask: 'The Spore Stalkers wait above the path and drop on travellers. Thin them out, five or so.', steps: [{ type: 'kill', key: 'stalker', n: 5, planet: 'verdara', text: 'Hunt Spore Stalkers' }, T('thrum', ['The path is safe. Take these wings. They fell from a braver ship.'])], reward: { cr: 300, xp: 150, part: 'xwing' } },
  s6: { name: 'Field test', giver: 'korr', req: 'm6', ask: 'I have a new launcher, and my last tester is now a stain. Take down three Magma Brutes and you may keep it.', steps: [{ type: 'kill', key: 'brute', n: 3, planet: 'cindermaw', text: 'Take down Magma Brutes' }, T('korr', ['Marvellous. No stains at all. The Boomstick is yours.'])], reward: { gun: 'plasma', cr: 300, xp: 200 } },
  s7: { name: 'Dig me out', giver: 'brine', req: 'm7', ask: 'My ship is under eleven metres of ice. Four heating coils got blown across the snow. Fetch them and I will make it worth your while.', steps: [{ type: 'collect', key: 'coil', n: 4, planet: 'hushfall', text: 'Collect heating coils' }, T('brine', ['Warm at last! Ship is ruined, mind you. Have the hull. It is round, and it is a classic.'])], reward: { cr: 500, xp: 260, part: 'saucer' } },
  s8: { name: 'An old grudge', giver: 'brine', req: 's7', ask: 'The raiders who shot me down still fly. Knock five of them out of the sky and shout my name while you do it.', steps: [{ type: 'space', n: 5, text: 'Shoot down raiders' }, T('brine', ['I felt that from here. Take the big gun off my wreck.'])], reward: { cr: 700, xp: 300, part: 'lance' } },
  s9: { name: 'The good doctor', giver: 'oraya', req: 'm8', ask: 'A doctor has set up in the camp. Nobody who books an appointment comes back. Go and ask him some questions.', steps: [T('sweetmeat', ['An appointment? For YOU? Oh, how lovely. How... juicy.', 'Nurses! Prepare the big plate!']), { type: 'kill', key: 'harvester', n: 3, planet: 'duneveil', text: 'Survive the "nurses"' }, T('oraya', ['So. Not a doctor. The sand did say.'])], reward: { cr: 800, xp: 360, med: 3 } },
  s10: { name: 'Listening post', giver: 'chime', req: 'm9', ask: '*ting* We will ring one note, very long. It will attract attention. Stand by the beacon and keep us whole.', steps: [{ type: 'hold', n: 50, planet: 'prismere', text: 'Guard the beacon (seconds)' }, T('chime', ['*ting* The note is finished. It was a good note.'])], reward: { cr: 900, xp: 400, part: 'ring' } },
  s11: { name: 'Inventory shrinkage', giver: 'quill', req: 'm9', ask: 'Six crates have left my warehouse without paying. Return them. I will pay you, which pains me.', steps: [{ type: 'collect', key: 'crate', n: 6, planet: 'prismere', text: 'Recover crates' }, T('quill', ['Six of six. My circuits experience warmth. It is probably a fault.'])], reward: { cr: 1200, xp: 400, part: 'ion' } },
  s12: { name: 'Turnips', giver: 'nib', req: 'm10', ask: 'I planted turnips. Out there. Near the acid. I was braver then. Could you fetch four?', steps: [{ type: 'collect', key: 'turnip', n: 4, planet: 'carrion', text: 'Dig up turnips' }, T('nib', ['Oh, they are beautiful. I will not cry. I am crying.'])], reward: { cr: 1000, xp: 500, med: 4, part: 'manta' } },
};
for (const k in QUESTS) QUESTS[k].id = k;

export const ITEMS = {
  shippart: { name: 'Ship part', color: 0x4fe0d0, shape: 'gear' }, bolt: { name: 'Shiny bolt', color: 0xffd860, shape: 'bolt' }, ember: { name: 'Ember core', color: 0xff6a1c, shape: 'orb' },
  gerald: { name: 'Gerald', color: 0xb0b8c0, shape: 'rock' }, coil: { name: 'Heating coil', color: 0xff8a4a, shape: 'gear' }, tablet: { name: 'Story-tablet', color: 0x50e0ff, shape: 'slab' },
  jar: { name: 'Stasis jar', color: 0xb0ff60, shape: 'jar' }, crate: { name: 'Missing crate', color: 0xff5a8a, shape: 'box' }, turnip: { name: 'Turnip', color: 0xe090ff, shape: 'turnip' }, relic: { name: 'Relic', color: 0xffe08a, shape: 'orb' },
};

// Endless jobs for the bounty board.
export function makeBounty(planet, r = Math.random) {
  const p = PLANETS[planet], k = pick(['kill', 'kill', 'collect', 'hold', 'boss', 'space', 'mine'], r), L = p.lvl, id = 'b' + Date.now().toString(36) + Math.floor(r() * 999);
  const pay = m => ({ cr: Math.round((90 + L * 55) * m), xp: Math.round((50 + L * 28) * m) });
  if (k === 'kill') { const e = pick(p.enemies, r), n = 4 + Math.floor(r() * 5); return { id, name: 'Cull: ' + ENEMIES[e].name, bounty: 1, steps: [{ type: 'kill', key: e, n, planet, text: `Take down ${ENEMIES[e].name}s` }], reward: pay(1) }; }
  if (k === 'collect') return { id, name: 'Relic hunt', bounty: 1, steps: [{ type: 'collect', key: 'relic', n: 4, planet, text: 'Recover relics' }], reward: pay(.9) };
  if (k === 'hold') return { id, name: 'Hold the beacon', bounty: 1, steps: [{ type: 'hold', n: 35, planet, text: 'Guard the beacon (seconds)' }], reward: pay(1.2) };
  if (k === 'boss') { const b = pick(Object.keys(ENEMIES).filter(x => ENEMIES[x].boss && (x !== 'queen' || L > 12)), r); return { id, name: 'Wanted: ' + ENEMIES[b].name, bounty: 1, steps: [{ type: 'boss', key: b, n: 1, planet, text: 'Defeat ' + ENEMIES[b].name }], reward: pay(2.4) }; }
  if (k === 'space') { const n = 3 + Math.floor(r() * 4); return { id, name: 'Clear the lanes', bounty: 1, steps: [{ type: 'space', n, text: 'Shoot down raiders in space' }], reward: pay(1.1) }; }
  return { id, name: 'Ore run', bounty: 1, steps: [{ type: 'mine', n: 6, text: 'Blast asteroids in space' }], reward: pay(.8) };
}

export const PARTS = {
  hull: {
    scow: { name: 'Scow', price: 0, hp: 110, shield: 40, speed: 80, turn: 1.0, d: 'Round, rusty, faithful' },
    dart: { name: 'Dart', price: 600, hp: 80, shield: 50, speed: 120, turn: 1.4, d: 'Thin and very fast' },
    brick: { name: 'Brick', price: 900, hp: 230, shield: 60, speed: 66, turn: .75, d: 'Armour with a seat in it' },
    saucer: { name: 'Saucer', price: 2000, hp: 130, shield: 150, speed: 100, turn: 1.55, d: 'Big shield, turns on a coin' },
    manta: { name: 'Manta', price: 4500, hp: 220, shield: 180, speed: 125, turn: 1.3, d: 'Best hull in the galaxy' },
  },
  wings: {
    stub: { name: 'Stubs', price: 0, turn: .1, d: 'Barely wings' },
    swept: { name: 'Swept', price: 350, turn: .3, speed: 10, d: 'Quick and sharp' },
    xwing: { name: 'Quad cross', price: 1100, turn: .35, fire: .25, d: 'Four wings, more guns' },
    ring: { name: 'Halo ring', price: 2600, turn: .5, shield: 70, d: 'Extra shield all round' },
  },
  engine: {
    twin: { name: 'Twin burners', price: 0, speed: 20, d: 'Two hairdryers' },
    bertha: { name: 'Big Bertha', price: 500, speed: 55, turn: -.1, d: 'One enormous engine' },
    quadpod: { name: 'Quad pods', price: 1200, speed: 48, turn: .15, d: 'Fast and steady' },
    ion: { name: 'Ion drive', price: 3400, speed: 85, turn: .1, d: 'Smooth blue speed' },
  },
  gun: {
    pea: { name: 'Pea lasers', price: 0, dmg: 14, rate: 6, color: 0xff5a3c, n: 2, d: 'Better than shouting' },
    twinpulse: { name: 'Pulse guns', price: 700, dmg: 13, rate: 11, color: 0x4fe0ff, n: 2, d: 'Rapid fire' },
    lance: { name: 'Plasma lance', price: 2200, dmg: 80, rate: 2.4, color: 0x7dff5a, n: 1, big: 1, d: 'Slow, heavy hits' },
    storm: { name: 'Star storm', price: 5200, dmg: 20, rate: 13, color: 0xffb0ff, n: 4, d: 'Four barrels of trouble' },
  },
};
export const PAINTS = [0xc8553d, 0xe0b040, 0x4a9c8c, 0x3a6ab0, 0x8a4ab0, 0xe8e2d4, 0x3a4048, 0x6a8a3a, 0xe07aa0, 0xff8a3a];
export const SHIP_NAMES = ['Rusty Promise', 'Second Lunch', 'Loud Neighbour', 'The Good Spoon', 'Kidney Keeper', 'Bent Halo', 'Sir Clanks', 'Moon Biscuit', 'Late Again', 'Gerald II'];
export const PART_GROUP = {}; for (const g in PARTS) for (const k in PARTS[g]) PART_GROUP[k] = g;
export function shipStats(d) {
  const h = PARTS.hull[d.hull], w = PARTS.wings[d.wings], e = PARTS.engine[d.engine], g = PARTS.gun[d.gun];
  return { hp: h.hp, shield: h.shield + (w.shield || 0), speed: h.speed + (w.speed || 0) + e.speed, turn: h.turn + w.turn + (e.turn || 0), dmg: g.dmg * (1 + (w.fire || 0)), rate: g.rate, n: g.n, color: g.color, big: g.big, home: g.home, spread: g.spread, fast: g.fast };
}
