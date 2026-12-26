#!/usr/bin/env node
/**
 * Can people cross the pegs? Plays every stretch of pegs with two habits and sloppy timing.
 *   hold: keep the button down while hanging, let go after a while, press again later.   tap: press once to jump, press again to leave.
 *   node scripts/pegs.mjs [path to another src/sim folder, to compare]
 */
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const base = pathToFileURL(resolve(process.argv[2] ?? 'src/sim') + '/').href, { Sim, gy } = await import(base + 'sim.ts'), { LEVELS } = await import(base + 'levels.ts'), all = { hold: [0, 0], tap: [0, 0] };
LEVELS.forEach((L, l) => {
  const sim = new Sim(L); sim.collect = false; const gs = [...L.grounds].sort((a, b) => a.x0 - b.x0);
  for (let i = 0; i + 1 < gs.length; i++) {
    const a = gs[i], b = gs[i + 1], pegs = L.ents.filter((e) => e.k === 'peg' && e.x > a.x1 && e.x < b.x0).length; if (!pegs || L.ents.some((e) => e.k === 'steam' && e.x > a.x1 && e.x < b.x0)) continue;
    const out = Object.keys(all).map((habit) => {
      let ok = 0, n = 0;
      for (const d of [0.4, 0.9, 1.5]) for (const wait of [0.05, 0.2, 0.35, 0.5, 0.7, 0.9, 1.2, 1.6]) for (const after of [0.15, 0.45, 9]) for (const phase of [0, 0.9, 1.8, 2.7]) {
        const s = sim.init(7), p = s.p; p.hero = 1; s.t = phase; s.gates = -1; L.ents.forEach((e, q) => { if (e.k === 'gate') s.e[q * 8 + 6] = 1; }); p.x = Math.max(a.x0 + 0.5, a.x1 - 3); p.y = gy(a, p.x) + 0.02; p.on = -2; n++; let since = 9, grab = 0, up = false, gone = false;
        for (let f = 0; f < 1200; f++) {
          let x = 1, jump; since += 1 / 60;
          if (p.on !== -2) { // standing: run on and jump near the edge of whatever this is
            const e = p.on >= 0 ? L.ents[p.on] : null, box = !e && L.boxes.find((q) => p.x > q.x - 0.5 && p.x < q.x + q.w + 0.5 && Math.abs(p.y - q.y - q.h) < 0.05), left = e?.k === 'mover' ? Sim.moverPos(e, s.t)[0] : e?.x ?? 0;
            const edge = e ? (e.k === 'seesaw' ? e.x + e.w / 2 : left + (e.w ?? 2)) : box ? box.x + box.w : a.x1; jump = p.x > edge - d && f > 6 && p.x < b.x0 && since > 0.1; if (jump) { since = 0; gone = true; up = false; }
          }
          else if (p.swing >= 0) { grab += 1 / 60; jump = habit === 'hold' ? grab < wait : grab > wait; since = 0; }
          else { grab = 0; jump = habit === 'hold' ? gone && (up ? since > after : true) : since < 0.25; }
          if (p.swing >= 0 && grab > wait) up = true;
          if (p.x > b.x0 + 0.8 && p.on === -2) { x = 0; jump = false; }
          sim.step(s, { x, jump, down: false, pick: -1 }); if (s.falls) break; if (p.on !== -2 && p.x > b.x0 - 0.3 && p.y > b.ys[0] - 0.6) { ok++; break; }
        }
      }
      all[habit][0] += ok; all[habit][1] += n; return `${habit} ${String(Math.round((ok / n) * 100)).padStart(3)}%`;
    });
    console.log(`level ${String(l + 1).padStart(2)}  ${pegs} peg${pegs > 1 ? 's' : ' '} over ${(b.x0 - a.x1).toFixed(0).padStart(2)}  ${out.join('   ')}`);
  }
});
console.log('together ' + Object.entries(all).map(([k, [o, n]]) => `${k} ${Math.round((o / n) * 100)}%`).join('   '));
