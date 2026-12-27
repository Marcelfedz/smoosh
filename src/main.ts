import '@fontsource/bowlby-one/400.css';
import '@fontsource/karla/600.css';
import '@fontsource/karla/800.css';
import './style.css';
import * as THREE from 'three';
import { BOSSES, DT, HP, N, S, PEPPER, Sim, SPRINGS, type Ent, type Input, type State } from './sim/sim.ts';
import { LEVELS } from './sim/levels.ts';
import { version } from '../package.json';
import { chores, HATS } from './render/models.ts';
import { AtlasView } from './render/atlas.ts';
import { MapView } from './render/map.ts';
import { Post } from './render/post.ts';
import { Stage } from './render/view.ts';
import * as snd from './audio.ts';

const $ = (s: string) => document.querySelector(s) as HTMLElement, ui = $('#ui'), Q = new URLSearchParams(location.search);
const COLORS = ['var(--orange)', 'var(--green)', 'var(--violet)', '#ff5f8f'], NAMES = ['Bop', 'Noodle', 'Thud', 'Tack'];
const HINTS: Record<string, string> = {
  move: '<kbd>A</kbd> <kbd>D</kbd> or the arrows to run', jump: '<kbd>Space</kbd> to jump. Hold it to jump higher', double: 'Bop can jump twice: press <kbd>Space</kbd> again in the air',
  tunnel: 'Bop fits through low gaps. The others do not', mushroom: 'Land on a mushroom to fly', noodle: 'You can be Noodle now. Press <kbd>1</kbd> <kbd>2</kbd> or <kbd>Q</kbd> to change shape',
  glide: 'Noodle floats: keep holding <kbd>Space</kbd>', swing: 'Noodle grabs pink pegs on its own. Hold <kbd>Space</kbd> to hang, let go to shoot off along the dots', swap: 'Too low for the big ones. Turn into Bop with <kbd>1</kbd>',
  thud: 'Thud is heavy. Run into cracked clay to smash it', pound: 'In the air, <kbd>S</kbd> slams down and breaks cracked floors', heavy: 'Only Thud is heavy enough for the purple button',
  shield: 'Grab the shield: it takes one hit for you',
  springs: 'Springs! For 12 seconds everyone can jump three times: keep pressing <kbd>Space</kbd>',
  pepper: 'Hot pepper! For 12 seconds, hold <kbd>F</kbd> to spit clay at your enemies',
  quick: 'Quicksand! Keep jumping. Heavy heroes sink faster', scorpion: 'Tail up means it is about to strike. Jump on it when the tail is down', wind: 'The wind carries Noodle a long way: float with it', storm: 'Too strong for the light ones. Only Thud walks through a storm',
  boulder: 'Something is rolling behind you. Run, and do not look back!', worm: 'Watch the moving sand and get away before it bursts out. Jump on it when it is dizzy', sphinx: 'Dodge the scarabs and jump the waves. When it gets dizzy, jump on its head',
  croc: 'Crocodiles make fine stepping stones, until they shiver and dive', frog: 'Frogs leap right at you. Move, then jump on them', snapper: 'Do not step near the snapper. Only Thud, a pellet or a thrown Noodle can flatten it', fish: 'Fish leap in rhythm. Watch once, then go',
  toad: 'Run under the big toad when it jumps. When it is out of breath, jump on it', totem: 'Every two hits the totem loses a head. Get on top when it is dizzy',
  monkey: 'Monkeys throw where you are. Keep moving and their bananas miss',
  ice: 'Ice! The light ones slide. Thud does not', snowball: 'Snowballs grow as they roll. Jump early, or let Thud slam them', penguin: 'A penguin that flops down is about to slide. Jump over it', wisp: 'Wisps only bite while they glow',
  avalanche: 'Avalanche! Run and do not stop',
  yeti: 'Jump the snowballs. When it is dizzy, jump on its head', walrus: 'Icicles fall where you stand: keep moving. Get on its back when it is dizzy',
  belt: 'Belts carry you along. Walk against them or let them help', press: 'When the press trembles, it is about to drop. Wait, then run', wheel: 'Hop on a seat and let the wheel lift you', drone: 'Drones drop bolts from above. Keep moving, or jump on them', mouse: 'Wind-up mice dash back and forth. Jump when they run',
  cuckoo: 'Dodge the bird and the hops. When it is dizzy, jump on the roof', robot: 'The big one! It knows every trick. Wait until it is dizzy, then jump on its head',
  tack: 'Tack sticks to walls! Jump at one, then keep pressing <kbd>Space</kbd> to bounce up between the two', tackwall: 'Two walls side by side: bounce up between them as Tack, <kbd>4</kbd>',
  keys: 'Locked. The key is somewhere else: look around, also behind you', climb: 'The way out is up there', left: 'This time the way is to the left', tide: 'It is rising! Keep climbing', down: 'The way out is down there. Look before you drop',
  later: 'Cracked clay hides an eye. Only Thud can break it, and he joins in level 4: come back later',
  steam: 'Float as Noodle inside the steam and it will lift you', chase: 'Something big is coming. Run!', gulpo: 'Let him hit the wall. Jump on him while he is dizzy', toaster: 'Dodge the toast. When he overheats, land on top', pin: 'Jump the waves. When he gets dizzy, jump on him',
};

// ---- save
interface Save { done: Record<number, { eyes: number; time: number }>; beads: number; hats: number[]; hat: number; heroes: number; mute: boolean }
const KEY = 'smoosh.v1', save: Save = { done: {}, beads: 0, hats: [0], hat: 0, heroes: 1, mute: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* a broken save starts over */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ } };
if (Q.has('mute')) save.mute = true; snd.mute(save.mute);
const open = (i: number) => Q.has('unlock') || i === 0 || !!save.done[i - 1];

// ---- engine
const renderer = new THREE.WebGLRenderer({ canvas: $('#c') as HTMLCanvasElement, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false;
const post = new Post(renderer), stage = new Stage(renderer);
let quality = 1;
const resize = () => { const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio, 1.5, 1920 / w) * quality; renderer.setPixelRatio(k); renderer.setSize(w, h, false); post.size(Math.round(w * k), Math.round(h * k)); stage.aspect = stage.cam.aspect = w / h; stage.cam.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

let mode: 'front' | 'atlas' | 'map' | 'play' | 'pause' | 'end' = 'front', level = 0, sim: Sim, st: State, prev = { x: 0, y: 0 }, acc = 0, clock = 0, frontT = 0, slow = 0;

// ---- input
const held = new Set<string>(); let pick = -1; const touch = { l: false, r: false, j: false, d: false, f: false };
const K = { l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], j: ['Space', 'KeyW', 'ArrowUp', 'KeyZ'], d: ['KeyS', 'ArrowDown', 'KeyX'], f: ['KeyF', 'KeyJ', 'KeyC'] }, any = (k: string[]) => k.some((q) => held.has(q));
const cycle = (d: number) => { if (!st) return; for (let i = 1; i < 4; i++) { const h = (st.p.hero + d * i + 4) % 4; if (st.heroes & (1 << h)) { pick = h; return; } } };
addEventListener('keydown', (e) => {
  snd.wake(); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && mode === 'play') e.preventDefault(); if (e.repeat) return; held.add(e.code);
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); }
  if (mode === 'map') { if (K.l.includes(e.code)) choose(chosen - 1); if (K.r.includes(e.code)) choose(chosen + 1); if (e.code === 'Escape') front(); if (e.code === 'KeyM') fade(() => openAtlas()); }
  if (mode === 'atlas') { if (K.l.includes(e.code)) visit(atlas!.at - 1); if (K.r.includes(e.code)) visit(atlas!.at + 1); if (e.code === 'Escape' || e.code === 'KeyM') turn(atlas!.at); }
  if (mode === 'front' && trying >= 0) { const list = [...ui.querySelectorAll<HTMLElement>('.hats button:not([disabled])')], i = list.indexOf(document.activeElement as HTMLElement); if (i >= 0 && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) list[Math.max(0, Math.min(list.length - 1, i + (e.code === 'ArrowRight' ? 1 : -1)))].click(); if (e.code === 'Escape') (ui.querySelector('#no') ?? ui.querySelector('#back') as HTMLElement | null)?.dispatchEvent(new MouseEvent('click')); }
  if (mode !== 'play') return;
  if (/^Digit[1234]$/.test(e.code)) pick = Number(e.code[5]) - 1; if (e.code === 'KeyE' || e.code === 'Tab') { e.preventDefault(); cycle(1); } if (e.code === 'KeyQ') cycle(-1);
});
addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', () => { held.clear(); if (mode === 'play' && !Q.has('bot')) pause(); }); addEventListener('pointerdown', () => snd.wake());
let mx = 0, my = 0; addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = 1 - (e.clientY / innerHeight) * 2; });
const pad = { x: 0, j: false, d: false, f: false, was: 0 };
function readPad() {
  const g = navigator.getGamepads?.().find((q) => q?.connected); if (!g) { pad.x = 0; pad.j = pad.d = pad.f = false; return; }
  const b = (i: number) => !!g.buttons[i]?.pressed; pad.x = b(14) ? -1 : b(15) ? 1 : Math.abs(g.axes[0]) > 0.3 ? Math.sign(g.axes[0]) : 0; pad.j = b(0); pad.f = b(1); pad.d = b(13) || b(2) || g.axes[1] > 0.6;
  const now = (b(5) || b(3) ? 1 : 0) | (b(4) ? 2 : 0) | (b(9) ? 4 : 0) | (b(0) ? 8 : 0) | (pad.x < 0 ? 16 : 0) | (pad.x > 0 ? 32 : 0), edge = now & ~pad.was; pad.was = now;
  if (mode === 'atlas' && edge & 48) visit(atlas!.at + (edge & 16 ? -1 : 1));
  if (mode === 'map' && edge & 48) choose(chosen + (edge & 16 ? -1 : 1));
  if (edge & 1) cycle(1); if (edge & 2) cycle(-1); if (edge & 4) { if (mode === 'play') pause(); else if (mode === 'pause') resume(); } if (edge & 8 && mode !== 'play') (document.activeElement as HTMLElement)?.click?.();
}
const inp: Input = { x: 0, jump: false, down: false, pick: -1 };
let route: number[][] | null = null, rk = 0, rf = 0;
function read() {
  inp.fire = false;
  if (route) { const a = route[rk]; if (!a) { inp.x = 0; inp.jump = inp.down = false; inp.pick = -1; return; } inp.x = a[0]; inp.jump = !!a[1]; inp.down = !!a[2]; inp.pick = rf === 0 ? a[3] : -1; if (++rf >= a[4]) { rf = 0; rk++; } return; }
  inp.fire = any(K.f) || touch.f || pad.f;
  inp.x = (any(K.r) || touch.r ? 1 : 0) - (any(K.l) || touch.l ? 1 : 0) || pad.x; inp.jump = any(K.j) || touch.j || pad.j; inp.down = any(K.d) || touch.d || pad.d; inp.pick = pick; pick = -1;
}

// The road takes a moment to model: do it in small pieces on the front page, so nobody waits for it later.
const todo = chores();
setInterval(() => { if (mode === 'front' && todo.length) todo.shift()!(); }, 90);

// ---- screens
const eyes = (m: number) => `<span class="ey">${[0, 1, 2].map((i) => `<i class="${m & (1 << i) ? 'on' : ''}"></i>`).join('')}</span>`, mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const on = (sel: string, f: (e: HTMLElement) => void) => ui.querySelectorAll<HTMLElement>(sel).forEach((b) => b.addEventListener('click', () => { snd.wake(); snd.sfx('ui'); f(b); }));
function sheet(html: string) { ui.querySelector('.sheet')?.remove(); const d = document.createElement('div'); d.className = 'sheet'; d.innerHTML = html; ui.append(d); (d.querySelector('[data-f]') as HTMLElement | null)?.focus({ preventScroll: true }); }
const muteLabel = () => (save.mute ? 'Sound off' : 'Sound on');

function front() {
  mode = 'front'; trying = -1; ui.classList.remove('dressing'); snd.tension(false); snd.play(0); route = null; load(0); stage.front(true); stage.hat(save.hat);
  const begun = Object.keys(save.done).length > 0;
  ui.innerHTML = `<div class="front"><button class="b big" id="go" data-f>Play</button><button class="b" id="hats">Hats</button><button class="b" id="mute">${muteLabel()}</button></div><p class="keys">One lump of clay, three shapes. <kbd>A</kbd> <kbd>D</kbd> run, <kbd>Space</kbd> jump, <kbd>S</kbd> slam, <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> change shape</p><small class="ver">v${version}</small>`;
  $('#go').focus({ preventScroll: true }); on('#go', () => (begun || Q.has('unlock') ? fade(() => openMap()) : start(0))); on('#hats', hats); on('#mute', (b) => { save.mute = !save.mute; snd.mute(save.mute); keep(); b.textContent = muteLabel(); });
}
// The roads between levels: one board for every ten.
const PER = 10, MAPS = ['Crumb Valley', 'Sunbaked Sands', 'Tangle Jungle', 'Frostbite Peaks', 'Cogwheel Works'].slice(0, Math.ceil(LEVELS.length / PER)), boards: MapView[] = [];
let map: MapView | null = null, page = 0, chosen = 0;
const count = (m: number) => { let done = 0, eye = 0; for (let i = m * PER; i < Math.min(LEVELS.length, (m + 1) * PER); i++) { const d = save.done[i]; if (d) done++; for (const k of [0, 1, 2]) if ((d?.eyes ?? 0) & (1 << k)) eye++; } return { done, eye }; };
const size = (m: number) => Math.min(PER, LEVELS.length - m * PER);
const progress = (m: number) => { const c = count(m), all = size(m); return `<span class="bar"><i style="width:${(c.done / all) * 100}%"></i></span><small>${open(m * PER) ? `${c.done}/${all} levels · ${c.eye}/${all * 3} eyes` : `Finish level ${m * PER}`}</small>`; };
/** The levels of a map as numbers to click: green when finished, with a gold rim when its three eyes are found. */
const numbers = (m: number, at: number) => `<nav class="lv" aria-label="${MAPS[m]}">${Array.from({ length: size(m) }, (_, k) => { const i = m * PER + k, d = save.done[i]; return `<button data-l="${i}" class="${d ? 'done' : ''}${d?.eyes === 7 ? ' all' : ''}${i === at ? ' on' : ''}" ${open(i) ? '' : 'disabled'} title="${LEVELS[i].name}" aria-label="Level ${i + 1}, ${LEVELS[i].name}">${i + 1}</button>`; }).join('')}</nav>`;
/** at: where the hero stands. to: the level to walk to next; unlock: show its padlock break, on the next board if that is where it is. */
function openMap(o: { at?: number; to?: number; unlock?: boolean; arrive?: boolean } = {}) {
  const ready = LEVELS.findIndex((_, i) => open(i) && !save.done[i]), at = o.at ?? (ready < 0 ? LEVELS.length - 1 : ready), over = o.to !== undefined && Math.floor(o.to / PER) !== Math.floor(at / PER);
  page = Math.floor(at / PER); const first = page * PER; boards.forEach((b, i) => { if (b && i !== page) { b.dispose(); delete boards[i]; } }); // one board at a time is plenty
  map = boards[page] ??= new MapView(LEVELS.slice(first, first + PER), first, stage.scene.environment); mode = 'map'; route = null; stage.hideMenu(); snd.tension(false); snd.play([0, 4, 6, 8, 10][page] ?? 0); chosen = at;
  map.set({ open: (i) => open(first + i), done: (i) => !!save.done[first + i], eyes: (i) => save.done[first + i]?.eyes ?? 0, at: at - first, hero: st?.p.hero ?? 0, hat: save.hat, closed: o.arrive ? 0 : o.unlock && !over ? o.to! - first : undefined });
  ui.innerHTML = `<div class="hud"><div class="tl"><button class="b" id="home" style="font-size:.95rem">Home</button></div><div class="tr"><span class="bead d">${save.beads}</span></div></div><div class="maps"><button id="atlas" ${o.arrive || o.to !== undefined ? 'disabled' : ''}><b>${MAPS[page]}</b>${progress(page)}<em>All maps</em></button></div><div class="card" hidden></div>`;
  on('#home', () => fade(front)); on('#atlas', () => { if (!map!.busy) fade(() => openAtlas()); });
  map.on = (e, i) => {
    if (e === 'dot') snd.sfx('stat', i * 1.4); if (e === 'shake') snd.sfx('creak'); if (e === 'hop') snd.sfx('jump', 0); if (e === 'land') snd.sfx('land', 14);
    if (e === 'unlock') { snd.sfx('smash'); snd.sfx('pick'); toastMsg(`Level ${first + i + 1} unlocked!`); }
    if (e === 'ready') { chosen = first + i; card(); ui.querySelector<HTMLButtonElement>('#atlas')!.disabled = false; }
  };
  if (o.arrive) { map.arrive(); toastMsg(MAPS[page]); }
  else if (over) { if (o.unlock) openAtlas(Math.floor(o.to! / PER)); else openMap({ at: o.to }); }
  else if (o.to !== undefined) map.advance(o.to - first, !!o.unlock); else { card(); if (Object.keys(save.done).length === LEVELS.length && o.at === LEVELS.length - 1) toastMsg('Every level flattened!'); }
}
// All the maps on one table.
let atlas: AtlasView | null = null;
/** unlock: a map that has just been earned; its padlock breaks and the hero goes there. */
function openAtlas(unlock?: number) {
  atlas ??= new AtlasView(MAPS.map((_, m) => LEVELS.slice(m * PER, (m + 1) * PER)), stage.scene.environment); mode = 'atlas'; route = null; stage.hideMenu(); snd.tension(false); snd.play(0); const at = unlock !== undefined ? unlock - 1 : page;
  atlas.set({ open: (m) => open(m * PER), done: (m, k) => !!save.done[m * PER + k], at, hero: st?.p.hero ?? 0, hat: save.hat, closed: unlock }); let done = 0, eye = 0; MAPS.forEach((_, m) => { const c = count(m); done += c.done; eye += c.eye; });
  ui.innerHTML = `<div class="hud"><div class="tl"><button class="b" id="home" style="font-size:.95rem">Home</button></div><div class="tr"><span class="bead d">${save.beads}</span></div></div><div class="total"><h1>All maps</h1><p>${done}/${LEVELS.length} levels · ${eye}/${LEVELS.length * 3} hidden eyes</p></div>${MAPS.map((n, m) => `<div class="spot"><button class="tag" data-m="${m}" ${unlock === undefined && open(m * PER) ? '' : 'disabled'}><b>${n}</b>${progress(m)}</button>${unlock === undefined && open(m * PER) ? numbers(m, -1) : ''}</div>`).join('')}<div class="card" hidden></div>`; picked = -1;
  on('#home', () => fade(front)); on('.tag', (b) => visit(Number(b.dataset.m), true)); on('.lv button', (b) => point(Number(b.dataset.l)));
  atlas.on = (e, i) => {
    if (e === 'hop') snd.sfx('jump', 0); if (e === 'land') snd.sfx('land', 14); if (e === 'shake') snd.sfx('creak'); if (e === 'unlock') { snd.sfx('smash'); snd.sfx('pick'); toastMsg(`${MAPS[i]} is open!`); }
    if (e === 'ready') { if (unlock !== undefined) { setTimeout(() => { if (mode === 'atlas') fade(() => openMap({ at: i * PER, arrive: true })); }, 700); return; } if (entering) { entering = false; turn(i); } else if (picked < 0) tag(i); }
  };
  if (unlock !== undefined) atlas.unlock(unlock); else tag(at);
}
let entering = false, picked = -1;
/** A number on the table: shows that level, ready to play. Clicking it again plays it. */
function point(i: number) {
  if (mode !== 'atlas' || entering || !open(i)) return; if (i === picked) { start(i); return; }
  picked = i; snd.sfx('stat', (i % PER) * 1.4); ui.querySelectorAll<HTMLElement>('.lv button').forEach((b) => b.classList.toggle('on', Number(b.dataset.l) === i)); const m = Math.floor(i / PER); if (m !== atlas!.at) visit(m);
  const l = LEVELS[i], d = save.done[i], e = ui.querySelector<HTMLElement>('.card')!; e.hidden = false;
  e.innerHTML = `<div><small>Level ${i + 1}</small><h2>${l.name}</h2><span>${eyes(d?.eyes ?? 0)}${d ? ` best ${mmss(d.time)}` : ' not finished yet'}</span></div><button class="b big" id="pl" data-f>Play</button>`; on('#pl', () => start(i));
}
const tag = (i: number) => ui.querySelector<HTMLElement>(`.tag[data-m="${i}"]`)?.focus({ preventScroll: true });
/** Hops to a map; go: and straight into it. */
function visit(i: number, go = false) {
  if (!atlas || mode !== 'atlas' || atlas.busy || i < 0 || i >= MAPS.length) return;
  if (!open(i * PER)) { atlas.refuse(i); snd.sfx('nope'); return; }
  entering = go; atlas.walk(i);
}
$('#c').addEventListener('click', (e) => { if (mode !== 'atlas' || !atlas) return; const i = atlas.pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); if (i >= 0) visit(i, true); });
function atlasFrame(dt: number) { atlas!.frame(dt, innerWidth / innerHeight); ui.querySelectorAll<HTMLElement>('.spot').forEach((e, i) => { const [x, y] = atlas!.label(i); e.style.left = `${x * 100}%`; e.style.top = `${y * 100}%`; e.firstElementChild!.classList.toggle('on', i === atlas!.at); }); }
/** Opens another board where there is something to do on it. */
function turn(m: number) { const from = m * PER, to = Math.min(LEVELS.length, from + PER); let at = from; for (let i = from; i < to; i++) if (open(i)) { at = i; if (!save.done[i]) break; } fade(() => openMap({ at })); }
function card() {
  const e = ui.querySelector<HTMLElement>('.card'); if (!e) return; const l = LEVELS[chosen], d = save.done[chosen]; e.hidden = false;
  e.innerHTML = `${numbers(page, chosen)}<button class="b" id="pv" aria-label="Previous level" ${chosen > 0 ? '' : 'disabled'}>◀</button><div><small>Level ${chosen + 1}</small><h2>${l.name}</h2><span>${eyes(d?.eyes ?? 0)}${d ? ` best ${mmss(d.time)}` : ' not finished yet'}</span></div><button class="b big" id="pl" data-f>Play</button><button class="b" id="nv" aria-label="Next level" ${chosen < LEVELS.length - 1 && open(chosen + 1) ? '' : 'disabled'}>▶</button>`;
  on('#pl', () => start(chosen)); on('#pv', () => choose(chosen - 1)); on('#nv', () => choose(chosen + 1)); on('.lv button', (b) => { const i = Number(b.dataset.l); if (i === chosen) start(i); else choose(i); }); $('#pl').focus({ preventScroll: true });
}
function choose(i: number) {
  if (!map || map.busy || i < 0 || i >= LEVELS.length) return; const first = page * PER;
  if (!open(i)) { if (Math.floor(i / PER) === page) map.refuse(i - first); snd.sfx('nope'); return; }
  if (i === chosen) return; if (Math.floor(i / PER) !== page) { fade(() => openMap({ at: i })); return; }
  const from = chosen; chosen = i; ui.querySelector<HTMLElement>('.card')!.hidden = true; map.walk(from - first, i - first);
}
$('#c').addEventListener('click', (e) => { if (mode !== 'map' || !map) return; const k = map.pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); if (k < 0) return; const i = page * PER + k; if (i === chosen && !map.busy) start(i); else choose(i); });
// The fitting room: picking a hat only tries it on. It is yours after buying it and saying yes.
let trying = -1;
function hats() {
  if (mode !== 'front') return; trying = save.hat; ui.querySelector('.sheet')?.remove();
  const d = document.createElement('div'); d.className = 'sheet low'; ui.append(d); ui.classList.add('dressing');
  const close = () => { trying = -1; d.remove(); ui.classList.remove('dressing'); $('#hats').focus({ preventScroll: true }); };
  const draw = (asking = false) => {
    const h = HATS[trying], own = save.hats.includes(trying), short = h.cost - save.beads, worn = trying === save.hat;
    const say = asking ? `Buy it for ${h.cost} beads? You will have ${save.beads - h.cost} left.` : worn ? 'You are wearing it.' : own ? 'Already yours.' : short > 0 ? `${h.cost} beads. You need ${short} more.` : `${h.cost} beads. Just trying it on.`;
    const act = asking ? '<button class="b" id="no">No</button><button class="b big" id="yes">Yes, buy it</button>' : `<button class="b" id="back">Back</button>${worn ? '' : own ? '<button class="b big" id="wear">Wear it</button>' : `<button class="b big" id="buy" ${short > 0 ? 'disabled' : ''}>Buy</button>`}`;
    d.innerHTML = `<div class="panel room"><div class="hats">${HATS.map((q, i) => `<button data-h="${i}" class="${i === trying ? 'on' : ''}" ${asking ? 'disabled' : ''}><b>${q.name}</b>${i === save.hat ? 'Wearing' : save.hats.includes(i) ? 'Yours' : `<span class="bead">${q.cost}</span>`}</button>`).join('')}</div><div class="row"><p><b class="d">${h.name}</b>${say}</p><span class="bead d">${save.beads}</span><div class="acts">${act}</div></div></div>`;
    on('.hats button', (e) => { trying = Number(e.dataset.h); draw(); ui.querySelector<HTMLElement>('.hats .on')?.focus({ preventScroll: true }); });
    const click = (id: string, f: () => void) => { if (d.querySelector(id)) on(id, f); };
    click('#back', close); click('#no', () => { draw(); $('#buy').focus(); }); click('#buy', () => { draw(true); $('#no').focus(); });
    click('#wear', () => { save.hat = trying; keep(); stage.hat(trying); stage.hooray(); draw(); $('#back').focus(); });
    click('#yes', () => { if (save.hats.includes(trying) || save.beads < HATS[trying].cost) return; save.beads -= HATS[trying].cost; save.hats.push(trying); save.hat = trying; keep(); stage.hat(trying); stage.hooray(); snd.sfx('buy'); draw(); $('#back').focus(); });
  };
  draw(); setTimeout(() => d.classList.add('calm'), 600); ui.querySelector<HTMLElement>('.hats .on')?.focus({ preventScroll: true });
}
function load(i: number) { const t0 = performance.now(); sim = new Sim(LEVELS[i]); st = sim.init(LEVELS[i].heroes.reduce((m, h) => m | (1 << h), 0) | (route ? 0 : save.heroes)); if (route && Q.has('eyes')) st.heroes = 7; prev = { x: st.p.x, y: st.p.y }; stage.load(sim, st); stage.hat(save.hat); if (Q.has("bot")) console.log(`build level ${i + 1}: ${Math.round(performance.now() - t0)} ms`); }
/** Runs f behind a quick blackout. */
let fading = false;
function fade(f: () => void) {
  if (fading) return; fading = true; const d = document.createElement('div'); d.className = 'fade'; document.body.append(d); void d.offsetWidth; d.classList.add('on');
  setTimeout(() => { fading = false; f(); requestAnimationFrame(() => { d.classList.remove('on'); setTimeout(() => d.remove(), 260); }); }, 230);
}
function start(i: number) {
  fade(() => { level = i; load(i); stage.hideMenu(); mode = 'play'; acc = 0; slow = 0; rk = rf = 0; hud(); toastMsg(`${i + 1}. ${LEVELS[i].name}`); snd.tension(false); snd.play(LEVELS[i].world); });
}
function hud() {
  ui.innerHTML = `<div class="hud"><div class="tl"><span class="hp"><i></i><i></i><i></i><i class="sh"></i></span><span class="bead d" id="bd">0</span><span id="ey"></span><span class="pw" data-p="springs" hidden></span><span class="pw" data-p="pepper" style="--c:var(--orange)" hidden></span><kbd id="fk" hidden>F</kbd></div><div class="tr"><span class="d" id="tm">0:00</span><button class="b" id="ps" style="font-size:.95rem">Pause</button></div><div class="who">${NAMES.map((n, i) => `<button data-w="${i}" style="--c:${COLORS[i]}">${i + 1}<br>${n}</button>`).join('')}</div><div class="boss" hidden><span class="d"></span><div></div></div><div class="sense" hidden><i></i><b></b></div><div class="hint" style="opacity:0"></div></div><div class="touch"><button data-t="l" style="left:20px">◀</button><button data-t="r" style="left:108px">▶</button><button data-t="d" style="right:108px">▼</button><button data-t="f" style="right:64px;bottom:108px" hidden>●</button><button data-t="j" style="right:20px">▲</button></div>`;
  on('#ps', pause); ui.querySelectorAll<HTMLElement>('.who button').forEach((b) => b.addEventListener('pointerdown', () => (pick = Number(b.dataset.w))));
  ui.querySelectorAll<HTMLElement>('.touch button').forEach((b) => { const k = b.dataset.t as keyof typeof touch; b.addEventListener('pointerdown', (e) => { touch[k] = true; b.setPointerCapture(e.pointerId); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => (touch[k] = false)); });
  shown = {}; (document.activeElement as HTMLElement)?.blur();
}
let shown: Record<string, unknown> = {}; const put = (k: string, v: unknown, f: () => void) => { if (shown[k] !== v) { shown[k] = v; f(); } };
/** A round clock for a power that runs out. */
function timer(k: string, left: number, full: number) { put(k, Math.ceil(left * 10), () => { const e = ui.querySelector<HTMLElement>(`[data-p=${k}]`)!; e.hidden = left <= 0; e.style.setProperty('--u', String(left / full)); e.classList.toggle('last', left < 3); e.textContent = String(Math.ceil(left)); }); }
function hudFrame() {
  const p = st.p, L = sim.L;
  put('hp', p.hp, () => ui.querySelectorAll('.hp i:not(.sh)').forEach((e, i) => e.classList.toggle('off', i >= p.hp))); put('sh', p.shield, () => ui.querySelector('.hp .sh')!.classList.toggle('on', !!p.shield)); timer('springs', p.springs, SPRINGS); timer('pepper', p.pepper, PEPPER); put('fk', p.pepper > 0, () => { $('#fk').hidden = p.pepper <= 0; ui.querySelector<HTMLElement>('[data-t=f]')!.hidden = p.pepper <= 0; }); put('bd', st.beads, () => ($('#bd').textContent = String(st.beads))); put('ey', st.eyes, () => { $('#ey').innerHTML = eyes(st.eyes); delete shown.near; }); const t = mmss(st.t); put('tm', t, () => ($('#tm').textContent = t));
  put('who', p.hero * 10 + st.heroes, () => ui.querySelectorAll<HTMLElement>('.who button').forEach((b, i) => { b.hidden = !(st.heroes & (1 << i)); b.classList.toggle('on', i === p.hero); }));
  let h = '', near = 4.2; for (const d of L.ents) if (d.k === 'hint' && Math.abs(d.x - p.x) < near && Math.abs(d.y - p.y) < 5) { h = d.text!; near = Math.abs(d.x - p.x); }
  put('hint', h, () => { const e = ui.querySelector<HTMLElement>('.hint')!; if (h) e.innerHTML = HINTS[h === 'later' && st.heroes & 4 ? 'thud' : h]; e.style.opacity = h ? '1' : '0'; });
  const bi = L.ents.findIndex((d) => d.k in BOSSES), bs = bi >= 0 ? st.e[bi * N + S] : 0, bh = bs > 0 && bs !== 5 ? st.e[bi * N + HP] : -1;
  put('boss', bh, () => { const e = ui.querySelector<HTMLElement>('.boss')!; e.hidden = bh < 0; if (bh >= 0) { const m = BOSSES[L.ents[bi].k]!.hp; e.innerHTML = `<span class="d">${L.name}</span><div>${Array.from({ length: m }, (_, i) => `<i class="${i < bh ? '' : 'off'}"></i>`).join('')}</div>`; } snd.tension(bh >= 0); });
}
/** An eye never found before is close: its place in the corner wiggles, and if it is out of view a small eye at the edge looks its way. */
function sense() {
  const p = st.p, had = save.done[level]?.eyes ?? 0, el = ui.querySelector<HTMLElement>('.sense')!; let best: Ent | null = null, bd = 13;
  if (!st.done) for (const d of sim.L.ents) if (d.k === 'eye' && !((st.eyes | had) & (1 << d.id!))) { const q = Math.hypot(d.x - p.x, (d.y - p.y) * 1.1); if (q < bd) { bd = q; best = d; } }
  const id = best ? best.id! : -1; put('near', id, () => ui.querySelectorAll('#ey i').forEach((e, i) => e.classList.toggle('near', i === id)));
  const [sx, sy] = best ? stage.toScreen(best.x, best.y) : [0.5, 0.5], out = !!best && (sx < 0.02 || sx > 0.98 || sy < 0.03 || sy > 0.97); put('sense', out, () => (el.hidden = !out));
  if (out) { const x = Math.min(0.94, Math.max(0.06, sx)), y = Math.min(0.8, Math.max(0.16, sy)); el.style.left = `${x * 100}%`; el.style.top = `${y * 100}%`; el.style.setProperty('--a', `${Math.atan2((sy - y) * innerHeight, (sx - x) * innerWidth)}rad`); }
}
function toastMsg(t: string) { ui.querySelector('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast d hud'; d.style.inset = '17% 0 auto'; d.textContent = t; ui.append(d); setTimeout(() => d.remove(), 2200); }
function pause() { if (mode !== 'play') return; mode = 'pause'; snd.pauseAudio(true); sheet(`<div class="panel s"><h2>Paused</h2><div class="row"><button class="b big" id="re" data-f>Keep going</button></div><div class="row"><button class="b" id="cp">Last flag</button><button class="b" id="ag">Restart</button><button class="b" id="qt">Quit</button></div></div>`); on('#re', resume); on('#cp', () => { resume(); sim.respawn(st); }); on('#ag', () => { resume(); start(level); }); on('#qt', () => { resume(); fade(() => openMap({ at: level })); }); }
function resume() { ui.querySelector('.sheet')?.remove(); mode = 'play'; held.clear(); snd.pauseAudio(false); }
function finish() {
  mode = 'end'; stage.results = true; const was = save.done[level], best = was && st.t < was.time; if (!route) { save.done[level] = { eyes: (was?.eyes ?? 0) | st.eyes, time: Math.min(was?.time ?? 1e9, st.t) }; save.beads += st.beads; save.heroes |= st.heroes; keep(); }
  const last = level === LEVELS.length - 1, n = [0, 1, 2].filter((i) => st.eyes & (1 << i)).length;
  sheet(`<div class="panel tally"><h2>${(level + 1) % PER === 0 ? `${MAPS[Math.floor(level / PER)]} complete!` : `Level ${level + 1} done!`}</h2><div class="stats"><span><b id="r-t">0:00</b>${best ? 'new best!' : 'time'}</span><span><b id="r-b">+0</b>beads</span><span><b class="ey big">${'<i></i>'.repeat(3)}</b>${n === 3 ? 'all eyes!' : 'hidden eyes'}</span></div><div class="row"><button class="b" id="ag">Again</button><button class="b big" id="nx" data-f>Continue</button></div></div>`);
  ui.querySelector('.sheet')!.classList.add('low'); on('#nx', () => fade(() => openMap({ at: level, to: last ? undefined : level + 1, unlock: !was && !last }))); on('#ag', () => start(level));
  // Count up, then stamp the eyes one by one.
  const t0 = performance.now(), time = st.t, beads = st.beads, got = st.eyes, el = $('#r-t'), be = $('#r-b'), dots = [...ui.querySelectorAll('.ey.big i')]; let tick = -1, stamped = 0;
  const count = () => {
    if (!el.isConnected) return; const u = Math.min(1, (performance.now() - t0) / 900), k = 1 - (1 - u) ** 2; el.textContent = mmss(time * k); be.textContent = `+${Math.round(beads * k)}`;
    const q = Math.floor(u * 9); if (q !== tick) { tick = q; if (u < 1) snd.sfx('stat', q); }
    while (stamped < 3 && performance.now() - t0 > 1050 + stamped * 260) { if (got & (1 << stamped)) { dots[stamped].classList.add('on'); snd.sfx('stamp'); } stamped++; }
    if (stamped < 3) requestAnimationFrame(count);
  }; count();
}

// ---- loop
function step() {
  read(); prev = { x: st.p.x, y: st.p.y }; sim.step(st, inp);
  if (!sim.ev.length) return;
  for (const e of sim.ev) {
    if (e.k !== 'goal') snd.sfx(e.k, e.v); if (e.k === 'squash' || e.k === 'smash') slow = Math.max(slow, 0.05); if (e.k === 'pound') slow = 0.06; if (e.k === 'fling') slow = Math.max(slow, 0.03); if (e.k === 'hurt') slow = 0.1; if (e.k === 'bosshit') slow = 0.16; if (e.k === 'bossdead') slow = 0.35;
    if (e.k === 'shieldpop') slow = 0.08; if (e.k === 'eye') toastMsg('Hidden eye!'); if (e.k === 'key') toastMsg('A key! Find its door'); if (e.k === 'pick' && e.v < 10) toastMsg(`${NAMES[e.v]} joins in!`); if (e.k === 'chase') snd.tension(true); if (e.k === 'plunge') { snd.tension(false); toastMsg('It fell in!'); } if (e.k === 'goal') { slow = 0.28; snd.tension(false); snd.play(-1); snd.sfx('finish'); ui.querySelector('.hud')?.classList.add('gone'); }
    if (e.k === 'respawn' && sim.L.ents.some((d) => d.k === 'chaser')) snd.tension(false);
  }
  stage.events(sim.ev, st); sim.ev.length = 0;
}
const times: number[] = []; let good = 0;
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, Math.max(0.001, (now - clock) / 1000)); clock = now; readPad();
  if (mode === 'play' || mode === 'end') {
    if (slow > 0) slow -= dt; else if (!manual) { acc = Math.min(acc + dt, 0.1); while (acc >= DT) { acc -= DT; step(); } }
    if (mode === 'play') { hudFrame(); sense(); if (st.done > (inp.jump && st.done > 1.2 && !route ? 1.2 : 3.4)) finish(); }
    stage.frame(st, prev, manual ? 1 : acc / DT, dt);
  } else if (mode === 'atlas') atlasFrame(dt);
  else if (mode === 'map') map!.frame(dt, innerWidth / innerHeight);
  else if (mode === 'front') { frontT += dt; stage.frontFrame(frontT, dt, mx, my, 9, trying < 0 ? save.hat : trying, trying >= 0); }
  if (mode !== 'pause') draw();
  // Give up resolution before giving up smoothness.
  times.push(dt); if (times.length >= 90) { const m = [...times].sort((a, b) => a - b)[45]; times.length = 0; if (!manual && !document.hidden) { if (m > 1 / 45 && quality > 0.55) { quality *= 0.85; good = 0; resize(); } else if (m < 1 / 57 && quality < 1 && ++good > 8) { quality = Math.min(1, quality / 0.92); good = 0; resize(); } } }
}
function draw() { renderer.info.reset(); if (mode === 'atlas') { post.render(atlas!.scene, atlas!.cam, atlas!.focus, 5.5, 1, Math.floor(clock / 83)); return; } if (mode === 'map') { post.render(map!.scene, map!.cam, map!.focus, 4.2, map!.exposure, Math.floor(clock / 83)); return; } post.render(stage.scene, stage.cam, stage.focus, 3.2, stage.world.look.exposure, Math.floor(clock / 83)); }
let manual = false;

const boot = performance.now(); if (Q.has('bot')) console.log(`build engine: ${Math.round(boot)} ms after navigation`);
front(); if (Q.has('bot')) { console.log(`build front: ${Math.round(performance.now() - boot)} ms`); stage.frontFrame(0, 0.1, 0, 0, 9, 0); draw(); renderer.getContext().finish(); console.log(`build first frame at ${Math.round(performance.now())} ms`); }
requestAnimationFrame((t) => { clock = t; frame(t); });
// For scripts/play.mjs: load a level, replay a route the solver found, jump to a moment.
Object.assign(window, { __smoosh: {
  start: (i: number, r?: number[][]) => { route = r ?? null; rk = rf = 0; start(i); }, state: () => ({ mode, level, t: st.t, x: st.p.x, y: st.p.y, hero: st.p.hero, hp: st.p.hp, eyes: st.eyes, beads: st.beads, falls: st.falls, done: st.done, chosen, busy: map?.busy ?? false, quality, info: { ...renderer.info.render } }),
  manual: (m: boolean) => (manual = m), stage, one: (i: Input) => { prev = { x: st.p.x, y: st.p.y }; sim.step(st, i); sim.ev.length = 0; stage.frame(st, prev, 1, DT); }, run: (sec: number) => { for (let i = 0; i < sec * 60; i++) step(); for (let i = 0; i < 40; i++) stage.frame(st, st.p, 1, 0.05); }, poke: (f: (s: State, m: Sim) => void) => f(st, sim), paint: () => draw(), board: (m: number) => openMap({ at: m * PER }), memory: () => ({ geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length }), snap: () => stage.snap(st), levels: LEVELS.length, maps: () => openMap(), atlas: (u?: number) => openAtlas(u), pick: (x: number, y: number) => map?.pick(x, y) ?? -1, page: () => page, advance: (at: number) => openMap({ at, to: at + 1, unlock: true }), hats, save,
} });
