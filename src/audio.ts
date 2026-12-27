/** All sound is synthesised: rubbery pops for the clay, and a small toy band per world. */
let ac: AudioContext | null = null, master: GainNode, music: GainNode, fx: GainNode, noise: AudioBuffer;
export let muted = false;

export function wake() {
  if (ac) { if (ac.state === 'suspended') void ac.resume(); return; }
  ac = new AudioContext(); const c = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(c).connect(ac.destination);
  music = ac.createGain(); music.gain.value = 0.3; music.connect(master); fx = ac.createGain(); fx.gain.value = 0.55; fx.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function mute(m: boolean) { muted = m; if (ac) master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.02); }
export function pauseAudio(p: boolean) { if (ac) void (p ? ac.suspend() : ac.resume()); }

function tone(f0: number, f1: number, len: number, vol: number, type: OscillatorType = 'sine', at = 0, out: AudioNode = fx) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function hiss(f: number, q: number, len: number, vol: number, at = 0, type: BiquadFilterType = 'bandpass', out: AudioNode = fx, f1 = f) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); b.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
}
let streak = 0, last = 0;
export function sfx(k: string, v = 0) {
  if (!ac) return; const j = 1 + (Math.random() - 0.5) * 0.08, P = [1, 0.8, 0.55, 1.2];
  switch (k) {
    case 'jump': tone(240 * P[v] * j, 560 * P[v] * j, 0.16, 0.4, 'triangle'); hiss(900, 2, 0.06, 0.15); break;
    case 'djump': tone(380 * j, 900 * j, 0.15, 0.38, 'triangle'); break;
    case 'land': if (v > 6) { tone(170 * j, 70, 0.09, Math.min(0.4, v * 0.02)); hiss(500, 1, 0.06, 0.12); } break;
    case 'pound': tone(130, 36, 0.32, 0.9); hiss(300, 0.7, 0.25, 0.5, 0, 'lowpass'); break;
    case 'stick': tone(520 * j, 300, 0.07, 0.3, 'triangle'); hiss(1800, 4, 0.05, 0.2); break;
    case 'kick': tone(330 * j, 880 * j, 0.13, 0.4, 'triangle'); hiss(1200, 2, 0.06, 0.2); break;
    case 'windup': tone(200, 420, 0.12, 0.25, 'square'); break;
    case 'morph': tone(300 * P[v], 900 * P[v], 0.09, 0.35, 'sine'); tone(800 * P[v], 330 * P[v], 0.13, 0.35, 'triangle', 0.08); hiss(1400, 3, 0.16, 0.25, 0, 'bandpass', fx, 400); break;
    case 'nope': tone(180, 130, 0.12, 0.25, 'square'); break;
    case 'bead': { const now = ac.currentTime; streak = now - last < 0.7 ? Math.min(14, streak + 1) : 0; last = now; const n = [0, 2, 4, 7, 9][streak % 5] + 12 * Math.floor(streak / 5), f = 660 * 2 ** (n / 12); tone(f, f, 0.16, 0.22, 'triangle'); tone(f * 2, f * 2, 0.08, 0.08); break; }
    case 'lump': tone(520, 1040, 0.12, 0.3, 'triangle'); hiss(700, 2, 0.05, 0.3); break;
    case 'bonk': tone(150, 90, 0.08, 0.3, 'triangle'); break;
    case 'eye': [0, 4, 7, 12, 16].forEach((n, i) => tone(523 * 2 ** (n / 12), 523 * 2 ** (n / 12), 0.3, 0.25, 'triangle', i * 0.075)); break;
    case 'squash': tone(420 * j, 80, 0.16, 0.5, 'triangle'); hiss(600, 1.5, 0.12, 0.4, 0, 'bandpass', fx, 200); break;
    case 'smash': case 'crash': hiss(700, 0.6, 0.35, 0.6, 0, 'lowpass', fx, 120); tone(110, 45, 0.25, 0.6); break;
    case 'slam': tone(90, 30, 0.5, 1); hiss(260, 0.6, 0.4, 0.7, 0, 'lowpass'); break;
    case 'hurt': tone(520, 140, 0.28, 0.4, 'sawtooth'); hiss(800, 1, 0.1, 0.3); break;
    case 'fall': tone(700, 110, 0.55, 0.3, 'triangle'); break;
    case 'respawn': tone(200, 620, 0.22, 0.3, 'triangle'); break;
    case 'check': [0, 7, 12].forEach((n, i) => tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), 0.22, 0.25, 'triangle', i * 0.08)); break;
    case 'button': tone(220, 160, 0.08, 0.4, 'square'); tone(520, 780, 0.2, 0.25, 'triangle', 0.1); break;
    case 'bounce': case 'boing': tone(160, 720, 0.24, 0.45, 'sine'); tone(320, 1200, 0.2, 0.15, 'triangle', 0.02); break;
    case 'grab': tone(230, 560, 0.1, 0.32, 'triangle'); tone(560, 330, 0.12, 0.2, 'sine', 0.09); break;
    case 'hoist': tone(260, 520, 0.12, 0.3, 'triangle'); break;
    case 'sling': tone(180, 420, 0.13, 0.3, 'sawtooth'); break;
    case 'fling': tone(210, 820, 0.2, 0.42, 'triangle'); tone(420, 1300, 0.14, 0.12, 'sine', 0.03); break;
    case 'glide': hiss(500, 1, 0.3, 0.14, 0, 'bandpass', fx, 1200); break;
    case 'creak': hiss(1200, 9, 0.25, 0.4, 0, 'bandpass', fx, 600); break;
    case 'stab': tone(1300, 900, 0.16, 0.2, 'triangle'); hiss(2200, 2, 0.08, 0.3); break;
    case 'toast': tone(260, 900, 0.14, 0.35, 'square'); break;
    case 'sizzle': hiss(4000, 1, 0.4, 0.4); break;
    case 'overheat': hiss(3000, 2, 0.8, 0.35, 0, 'bandpass', fx, 900); tone(880, 440, 0.5, 0.2, 'square'); break;
    case 'crumb': hiss(1500, 1, 0.1, 0.25); break;
    case 'boss': tone(80, 55, 0.9, 0.8, 'sawtooth'); tone(84, 50, 0.9, 0.5, 'square', 0.05); break;
    case 'charge': tone(90, 260, 0.4, 0.4, 'sawtooth'); break;
    case 'leap': tone(120, 480, 0.35, 0.45, 'triangle'); break;
    case 'clang': tone(220, 90, 0.3, 0.4, 'square'); tone(1300, 1100, 0.22, 0.1, 'triangle'); hiss(600, 0.7, 0.15, 0.4, 0, 'lowpass'); break;
    case 'beep': tone(1100, 1100, 0.07, 0.18, 'square'); tone(1100, 1100, 0.07, 0.18, 'square', 0.13); break;
    case 'squeak': tone(900, 1500, 0.12, 0.2, 'triangle'); break;
    case 'poof': hiss(1200, 0.7, 0.25, 0.4, 0, 'lowpass', fx, 300); break;
    case 'roar': tone(150, 70, 0.7, 0.55, 'sawtooth'); hiss(400, 0.8, 0.6, 0.35, 0, 'lowpass'); break;
    case 'croak': tone(170, 120, 0.12, 0.3, 'sawtooth'); tone(210, 130, 0.12, 0.25, 'sawtooth', 0.13); break;
    case 'snap': tone(900, 200, 0.07, 0.35, 'square'); hiss(2500, 2, 0.05, 0.35); break;
    case 'plop': tone(260, 620, 0.1, 0.16, 'sine'); break;
    case 'gulp': tone(300, 60, 0.4, 0.45, 'sine'); hiss(500, 1, 0.3, 0.35, 0.05, 'lowpass'); break;
    case 'rattle': for (let i = 0; i < 6; i++) hiss(5200, 5, 0.03, 0.3, i * 0.055); break;
    case 'screech': tone(1500, 900, 0.28, 0.16, 'sawtooth'); break;
    case 'dig': hiss(260, 0.7, 1.1, 0.5, 0, 'lowpass'); break;
    case 'rumble': tone(70, 50, 0.55, 0.6, 'sawtooth'); hiss(180, 0.7, 0.55, 0.6, 0, 'lowpass'); break;
    case 'burst': tone(110, 380, 0.3, 0.6, 'triangle'); hiss(900, 0.6, 0.4, 0.7, 0, 'lowpass'); break;
    case 'dizzy': tone(700, 420, 0.5, 0.2, 'triangle'); break;
    case 'plunge': tone(620, 60, 1.5, 0.4, 'triangle'); break;
    case 'chase': hiss(120, 0.7, 1.6, 1, 0, 'lowpass'); tone(60, 40, 1.4, 0.7, 'sawtooth'); break;
    case 'bosshit': tone(300, 60, 0.35, 0.6, 'square'); hiss(900, 1, 0.2, 0.5); break;
    case 'bossdead': for (let i = 0; i < 7; i++) { tone(400 - i * 40, 60, 0.2, 0.4, 'square', i * 0.12); hiss(700, 0.8, 0.2, 0.5, i * 0.12, 'lowpass'); } [0, 4, 7, 12].forEach((n, i) => tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), 0.5, 0.3, 'triangle', 0.95 + i * 0.11)); break;
    case 'pick': [0, 5, 9, 12, 17].forEach((n, i) => tone(349 * 2 ** (n / 12), 349 * 2 ** (n / 12), 0.35, 0.28, 'triangle', i * 0.09)); break;
    case 'finish': { // a small brass band: run-up, three hits, long chord
      hiss(300, 0.6, 0.9, 0.5, 0, 'bandpass', fx, 2600); tone(200, 800, 0.85, 0.2, 'triangle');
      const hit = (at: number, root: number, len: number) => { for (const n of [0, 4, 7, 12]) { const f = 261.6 * 2 ** ((root + n) / 12); tone(f, f, len, 0.2, 'sawtooth', at); tone(f * 2, f * 2, len * 0.7, 0.12, 'triangle', at); } tone(110, 42, 0.3, 0.8, 'sine', at); hiss(5000, 0.7, 0.25, 0.3, at, 'highpass'); };
      hit(0.95, 0, 0.16); hit(1.17, 0, 0.16); hit(1.39, 5, 0.22); hit(1.72, 7, 0.3); hit(2.1, 12, 1.5); [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => { const f = 1046 * 2 ** (n / 12); tone(f, f, 0.35, 0.13, 'triangle', 2.1 + i * 0.07); }); break;
    }
    case 'key': [0, 7, 4, 12, 16].forEach((n, i) => tone(784 * 2 ** (n / 12), 784 * 2 ** (n / 12), 0.22, 0.24, 'triangle', i * 0.07)); break;
    case 'power': [0, 7, 12, 19].forEach((n, i) => tone(440 * 2 ** (n / 12), 440 * 2 ** ((n + 1) / 12), 0.2, 0.26, 'triangle', i * 0.055)); hiss(2400, 2, 0.3, 0.16, 0, 'bandpass', fx, 6000); break;
    case 'spit': tone(520, 190, 0.11, 0.34, 'square'); hiss(1600, 1.2, 0.08, 0.3, 0, 'bandpass', fx, 500); break;
    case 'splat': tone(240, 80, 0.09, 0.3, 'triangle'); hiss(700, 1.5, 0.08, 0.3); break;
    case 'powerout': tone(620, 300, 0.25, 0.25, 'triangle'); break;
    case 'shieldpop': tone(1200, 260, 0.2, 0.4, 'sine'); hiss(3200, 0.8, 0.22, 0.45, 0, 'highpass'); break;
    case 'stat': tone(700 + v * 90, 760 + v * 90, 0.06, 0.18, 'triangle'); break;
    case 'stamp': tone(300, 90, 0.14, 0.5, 'triangle'); hiss(900, 1, 0.08, 0.3); break;
    case 'goal': [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => { const f = 392 * 2 ** (n / 12); tone(f, f, 0.32, 0.3, 'triangle', i * 0.12); tone(f / 2, f / 2, 0.3, 0.18, 'square', i * 0.12); }); break;
    case 'ui': tone(420 * j, 640 * j, 0.07, 0.25, 'triangle'); break;
    case 'buy': [0, 4, 7].forEach((n, i) => tone(660 * 2 ** (n / 12), 660 * 2 ** (n / 12), 0.15, 0.25, 'triangle', i * 0.06)); break;
  }
}

// Songs: chords by semitone from the root, a pentatonic hook in eighths (. = rest), bass and percussion follow.
interface Song { bpm: number; root: number; chords: number[][]; hook: string[]; swing: number; lead: OscillatorType; soft: number }
const SONGS: Song[] = [
  { bpm: 126, root: 60, chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], hook: ['4.79..7.', 'c.97..4.', '5.9c..9.', 'b.9.7...', '4.79..c.', 'e.c9..7.', '9.7.5.4.', '2.4.0...'], swing: 0.12, lead: 'triangle', soft: 1 },
  { bpm: 112, root: 57, chords: [[0, 3, 7], [5, 8, 12], [7, 10, 14], [0, 3, 7]], hook: ['7..7a.7.', 'c..ca.8.', 'a.7.5.7.', '3...0...', '7..7a.c.', 'f..c8.c.', 'e.c.a.7.', '0.3.7...'], swing: 0.2, lead: 'square', soft: 0.45 },
  { bpm: 96, root: 62, chords: [[0, 7, 11], [9, 12, 16], [5, 9, 16], [7, 14, 17]], hook: ['b...7...', '4.7.9...', 'c...9.7.', '9.......', 'b...e...', 'c.9.7...', '9.7.5...', '7.......'], swing: 0, lead: 'sine', soft: 1.3 },
  { bpm: 144, root: 55, chords: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [7, 11, 14]], hook: ['0.373.0.', '8.c8f.c.', '7.a7f.a.', 'b.7.e.b.', 'c.7.3.7.', 'f.c.8.c.', 'a.7.3.7.', 'e.b.7.b.'], swing: 0, lead: 'square', soft: 0.5 },
  { bpm: 118, root: 62, chords: [[0, 4, 7], [1, 5, 8], [0, 4, 7], [10, 13, 17]], hook: ['0.145.4.', '7.875.4.', '5.4.1.0.', '1.......', '7.8a8.7.', 'c.a87.5.', '4.5.4.1.', '0.......'], swing: 0, lead: 'square', soft: 0.45 },
  { bpm: 92, root: 57, chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [8, 12, 15]], hook: ['0...3.1.', '0.......', '7...8.7.', '3.......', 'c...8.7.', '5.3.1...', '3.1.0...', '........'], swing: 0.1, lead: 'triangle', soft: 1 },
  { bpm: 122, root: 60, chords: [[0, 4, 7], [0, 5, 9], [2, 5, 9], [7, 11, 14]], hook: ['0.4.7.9.', '7.4.....', '9.7.5.4.', '2.5.....', '4.7.c.9.', '7.9.5...', '4.2.5.b.', '7.......'], swing: 0.24, lead: 'sine', soft: 1.35 },
  { bpm: 100, root: 55, chords: [[0, 3, 10], [5, 8, 12], [3, 7, 10], [7, 10, 14]], hook: ['0..3..7.', 'a...7...', '8..7..5.', '3.......', '7..a..c.', 'f...c...', 'a..7..5.', '7.......'], swing: 0, lead: 'triangle', soft: 1.1 },
  { bpm: 116, root: 65, chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], hook: ['c.7.4.7.', 'b.7.2...', 'c.9.4.9.', '9.5.0...', 'c.e.c.7.', 'b.7.b.e.', 'g.e.c.9.', 'c.......'], swing: 0.16, lead: 'triangle', soft: 1 },
  { bpm: 88, root: 58, chords: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], hook: ['7...c...', 'f...c...', 'a..7..3.', '2.......', '7...a.c.', 'f..c..8.', 'a...7...', '5.......'], swing: 0, lead: 'sine', soft: 1.45 },
  { bpm: 132, root: 60, chords: [[0, 4, 7], [5, 9, 12], [2, 7, 11], [0, 4, 7]], hook: ['0.0.7.4.', '5.5.c.9.', 'b.7.b.e.', 'c...7...', '0.4.7.4.', '5.9.c.9.', '7.b.2.b.', '0...0...'], swing: 0, lead: 'square', soft: 0.42 },
  { bpm: 124, root: 52, chords: [[0, 3, 7], [0, 3, 8], [5, 8, 12], [7, 10, 14]], hook: ['0.0.3.0.', '7.8.7...', 'c.a.8.7.', '7.a.5...', '0.0.3.0.', 'c.f.c...', '8.7.5.3.', '7...7...'], swing: 0, lead: 'sawtooth', soft: 0.4 },
];
let song = -1, step = 0, next = 0, timer = 0, tense = false;
/** -1 stops the band. */
export function play(i: number) { if (i === song) return; song = i; step = 0; if (ac) next = ac.currentTime + 0.1; if (!timer) timer = window.setInterval(schedule, 60); }
export function tension(on: boolean) { tense = on; }
function schedule() {
  if (!ac || song < 0 || ac.state !== 'running') return;
  if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.18) {
    const S = SONGS[song], e8 = 30 / (S.bpm * (tense ? 1.14 : 1)), bar = Math.floor(step / 8), b = step % 8, ch = S.chords[bar % 4], at = next - ac.currentTime + (b % 2 ? e8 * S.swing : 0), hz = (n: number) => 440 * 2 ** ((S.root + n - 69) / 12);
    const c = S.hook[bar % 8][b]; if (c !== '.' && bar % 16 >= 2) { const n = parseInt(c, 36), f = hz(n + 12); tone(f, f, 0.3, 0.3 * S.soft, S.lead, at, music); if (S.lead !== 'square') tone(f * 4, f * 4, 0.05, 0.07, 'sine', at, music); }
    if (b === 0 || b === 3 || b === 6) { const f = hz(ch[b === 6 ? 2 : 0] - 24); tone(f * 1.02, f, 0.26, 0.55, 'triangle', at, music); }
    if (b % 2) for (const n of ch) tone(hz(n), hz(n), 0.14, 0.09, 'triangle', at, music);
    if (b % 4 === 0) tone(120, 45, 0.12, 0.5, 'sine', at, music); if (b % 4 === 2) hiss(1800, 1.2, 0.08, 0.22, at, 'bandpass', music); hiss(7000, 1, 0.03, b % 2 ? 0.1 : 0.05, at, 'highpass', music);
    if (tense) tone(hz(ch[0] - 12), hz(ch[0] - 12), 0.1, 0.18, 'sawtooth', at, music);
    next += e8; step++;
  }
}
