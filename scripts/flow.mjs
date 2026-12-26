#!/usr/bin/env node
/**
 * Do the beads over a gap lie where a normal jump goes? Crosses every gap in plain ways and prints the most beads one crossing takes.
 *   node scripts/flow.mjs [--all]     without --all only gaps where the best crossing takes under 60%
 */
import { Sim, gy } from '../src/sim/sim.ts';
import { LEVELS } from '../src/sim/levels.ts';
import { mirror } from '../src/sim/builder.ts';
const all = process.argv.includes('--all'); let bad = 0;
LEVELS.forEach((L0, l) => {
  const L = L0.start[0] > L0.end * 0.8 && L0.ents.find((e) => e.k === 'goal').x < L0.end * 0.2 ? mirror(L0, L0.name) : L0; // a level that runs left is measured the way it is played
  const sim = new Sim(L), gs = [...L.grounds].sort((a, b) => a.x0 - b.x0);
  for (let i = 0; i + 1 < gs.length; i++) {
    const a = gs[i], b = gs[i + 1]; if (b.x0 - a.x1 < 1) continue; const mine = L.ents.map((e, q) => ({ e, q })).filter(({ e }) => e.k === 'bead' && e.x > a.x1 - 0.8 && e.x < b.x0 + 0.8 && !L.ents.some((v) => v.k === 'steam' && Math.abs(v.x - e.x) < 0.3)); // columns inside steam are ridden, not jumped
    if (mine.length < 2) continue;
    let best = 0, how = '';
    for (const h of [0, 1, 2]) for (const d of [0.25, 0.7, 1.2]) for (const hold of h === 1 ? [0.25, 0.6, 9] : [0.2, 0.6]) for (const second of h === 0 ? [0.25, 0.4, 0.55, 9] : [9]) for (const phase of [0, 1.1, 2.2, 3.3]) for (const cling of [0.3, 0.8]) {
      if (cling === 0.8 && !L.ents.some((e) => e.k === 'peg' && e.x > a.x1 && e.x < b.x0)) continue;
      const s = sim.init(7), p = s.p; s.gates = -1; L.ents.forEach((e, q) => { if (e.k === 'gate') s.e[q * 8 + 6] = 1; if (['moth', 'slug', 'buzz', 'urchin', 'egg', 'scorpion', 'tumble', 'vulture'].includes(e.k)) s.e[q * 8 + 4] = 0; }); p.hero = h; s.t = phase; p.x = Math.max(a.x0 + 0.5, a.x1 - 2.4); p.y = gy(a, p.x) + 0.02; p.on = -2; let j = -1, hang = 0, ok = false;
      for (let f = 0; f < 900; f++) {
        const t = (f - j) / 60; let x = 1, jump = false;
        if (p.on !== -2) { const e = p.on >= 0 ? L.ents[p.on] : null, box = !e && p.x > a.x1 ? L.boxes.find((q) => p.x > q.x - 0.5 && p.x < q.x + q.w + 0.5 && Math.abs(p.y - q.y - q.h) < 0.05) : null, left = e?.k === 'mover' ? Sim.moverPos(e, s.t)[0] : e?.x ?? 0, edge = e ? (e.k === 'seesaw' ? e.x + e.w / 2 : e.k === 'quick' ? p.x : left + (e.w ?? 2)) : box ? box.x + box.w : a.x1; if (p.x > edge - d && f > 4 && (j < 0 || t > 0.1)) { j = f; jump = true; } }
        else if (p.swing >= 0) { hang += 1 / 60; jump = hang < cling; if (!jump) j = f; } else { hang = 0; if (j >= 0) jump = t < hold && t < second - 0.05 || t >= second && t < second + 0.4; }
        if (p.x > b.x0 + 0.8 && p.on === -2) { x = 0; jump = false; }
        sim.step(s, { x, jump, down: false, pick: -1 }); if (s.falls) break; if (p.on !== -2 && p.x > b.x0 - 0.2) { ok = true; break; }
      }
      const n = ok ? mine.filter(({ q }) => s.got[q]).length : 0; if (n > best) { best = n; how = `${['Bop', 'Noodle', 'Thud'][h]}${second < 9 ? ' double' : ''}${h === 1 && hold > 1 ? ' floating' : ''}`; }
    }
    const share = best / mine.length; if (share < 0.6) bad++; if (all || share < 0.6) console.log(`level ${String(l + 1).padStart(2)}  gap ${a.x1.toFixed(0)}-${b.x0.toFixed(0)}  ${best}/${mine.length} ${how}  [${[...new Set(L.ents.filter((e) => e.x > a.x1 - 1 && e.x < b.x0 + 1 && !['bead', 'hint', 'check', 'eye'].includes(e.k)).map((e) => e.k))].join(' ')}]  beads ${mine.map(({ e }) => `${(e.x - a.x1).toFixed(1)},${(e.y - a.ys.at(-1)).toFixed(1)}`).join(' ')}`);
  }
});
console.log(bad ? `${bad} gaps whose beads miss the jump` : 'every trail of beads follows a jump'); process.exit(bad ? 1 : 0);
