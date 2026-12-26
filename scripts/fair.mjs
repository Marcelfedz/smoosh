#!/usr/bin/env node
/**
 * Is it fair for a person? The solver only proves a level is possible.
 * This walks up to every gap and ledge and tries it in plain ways: run right, jump near each edge, hold the button for a while, let go of pegs at some point.
 * It prints the share of tries that get across. It cannot judge places that need Thud, steam, waiting for a cutter or going back.
 *   node scripts/fair.mjs [--levels=1,2] [--all]     without --all only the hard ones (best hero under 12%)
 */
import { Sim, HEROES, gy } from '../src/sim/sim.ts';
import { LEVELS } from '../src/sim/levels.ts';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
for (const l of args.levels ? String(args.levels).split(',').map(Number) : LEVELS.map((_, i) => i)) {
  const L = LEVELS[l], sim = new Sim(L); sim.collect = false;
  const gs = [...L.grounds].sort((a, b) => a.x0 - b.x0);
  for (let i = 0; i + 1 < gs.length; i++) {
    const a = gs[i], b = gs[i + 1], w = b.x0 - a.x1, dy = b.ys[0] - a.ys.at(-1); if (w < 0.1 && dy < 0.4) continue;
    const share = [0, 1].map((h) => {
      let ok = 0, n = 0;
      for (const d of [0.3, 0.8, 1.4, 2]) for (const hold of h ? [0.2, 0.5, 3] : [0.15, 0.3, 0.6]) for (const phase of [0, 0.8, 1.6, 2.4, 3.2]) for (const wait of h ? [0.25, 0.5, 0.8, 1.2] : [0.25, 0.4, 0.55, 9]) {
        const s = sim.init(7), p = s.p; p.hero = h; s.t = phase; s.gates = -1; L.ents.forEach((e, q) => { if (e.k === 'gate') s.e[q * 8 + 6] = 1; }); p.x = Math.max(a.x0 + 0.5, a.x1 - 4); p.y = gy(a, p.x) + 0.02; p.on = -2; n++;
        let j = -1, grab = -1, idle = 0;
        for (let f = 0; f < 900; f++) {
          let x = 1, jump = false; const t = (f - j) / 60;
          if (p.on !== -2) { // standing: jump near the edge of whatever this is
            const e = p.on >= 0 ? L.ents[p.on] : null, box = !e && L.boxes.find((q) => p.x > q.x - 0.5 && p.x < q.x + q.w + 0.5 && Math.abs(p.y - q.y - q.h) < 0.05), left = e?.k === 'mover' ? Sim.moverPos(e, s.t)[0] : e?.x ?? 0;
            const edge = e ? (e.k === 'seesaw' ? e.x + e.w / 2 : left + (e.w ?? 2)) : box ? box.x + box.w : a.x1;
            if (e?.k === 'mover' && idle < phase * 40 && p.x > left + e.w * 0.6) { x = 0; idle++; } else if (p.x > edge - d && f > 4 && t > 0.1) { j = f; idle = 0; jump = true; }
          } else if (p.swing >= 0) { if (grab < 0) grab = f; if ((f - grab) / 60 > wait) { jump = true; j = f; } } else {
            grab = -1; if (j >= 0) jump = h ? t < hold || (hold > 1) : t < Math.min(hold, wait - 0.04) || (t >= wait && t < wait + 0.4);
          }
          if (p.x > b.x0 + 1.2 && p.on === -2) { x = 0; jump = false; } // over solid ground: people let go and land
          sim.step(s, { x, jump, down: false, pick: -1 });
          if (s.falls || p.hp < 2) break;
          if (p.on !== -2 && p.x > b.x0 && p.y > b.ys[0] - 0.6) { ok++; break; }
        }
      }
      return Math.round((ok / n) * 100);
    });
    if (args.all || Math.max(...share) < 12) console.log(`level ${l + 1} x ${a.x1.toFixed(0).padStart(3)} gap ${w.toFixed(1).padStart(4)} step ${dy.toFixed(1).padStart(4)}  ${share.map((q, h) => `${HEROES[h].name} ${q}%`).join('  ')}  [${L.ents.filter((e) => !['bead', 'hint', 'check', 'eye'].includes(e.k) && e.x > a.x1 - 2 && e.x < b.x0 + 2).map((e) => e.k).join(' ')}]`);
  }
}
