#!/usr/bin/env node
/** Watches Noodle grab, swing and let go of a peg in the built game, frame by frame: arms must never vanish and nothing may jump. */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
mkdirSync('shots', { recursive: true }); await build({ logLevel: 'error' });
const s = await preview({ logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } }), b = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
setTimeout(() => { console.log('time limit'); process.exit(1); }, 60000).unref();
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?bot&mute&unlock`); await p.waitForFunction(() => window.__smoosh);
await p.evaluate(() => { __smoosh.manual(true); __smoosh.start(1); }); await p.waitForTimeout(900);
// From the ledge before the first peg of level 2: jump, float to the peg, hold right for 1.6 s, let go.
const run = (stop) => p.evaluate((stop) => {
  const g = __smoosh, st = g.stage; let P; g.poke((s) => { Object.assign(s.p, { x: 56, y: 2.3, vx: 0, vy: 0, hero: 1, on: -2, hp: 3, swing: -1, dead: 0, done: 0, face: 1, cd: 0 }); s.heroes = 7; P = s.p; }); g.snap();
  const rig = st.rigs[1], out = { swingFrames: 0, armless: 0, maxBody: 0, maxTurn: 0, maxCam: 0, camBack: 0, grabJump: 0, landed: false }; let last = null, held = 0, was = -1, cam = null, dv = 0;
  for (let f = 0; f < 420; f++) {
    if (P.swing >= 0) held++; const go = held > 96;
    const over = P.x > 68.2; g.one({ x: over ? 0 : 1, jump: over ? false : f > 14 && !go, down: false, pick: -1 }); if (stop && held === stop) break;
    const r = rig.root, head = { x: r.position.x - Math.sin(r.rotation.z) * 0.75, y: r.position.y + Math.cos(r.rotation.z) * 0.75, z: r.rotation.z, px: P.x, py: P.y };
    if (P.swing >= 0) { out.swingFrames++; if (!rig.arm[0].visible) out.armless++; }
    if (last && f > 20 && (P.swing >= 0 || was >= 0)) { const d = Math.hypot(head.x - last.x, head.y - last.y); out.maxBody = Math.max(out.maxBody, d); out.maxTurn = Math.max(out.maxTurn, Math.abs(head.z - last.z)); if (was < 0) out.grabJump = Math.hypot(P.x - last.px, P.y - last.py); const c = st.cam.position.x - cam; out.maxCam = Math.max(out.maxCam, Math.abs(c)); if (c * dv < 0 && Math.abs(c) > 0.004) out.camBack++; dv = c; }
    was = P.swing; last = head; cam = st.cam.position.x;
    if (go && P.on !== -2 && P.x > 66) { out.landed = true; break; }
  }
  return out;
}, stop);
// The pull of the slingshot is quick on purpose: 1.75 units in 8 frames, about 0.45 at its fastest.
const o = await run(0), f = (n) => n.toFixed(2);
console.log(`swinging frames without arms: ${o.armless} of ${o.swingFrames}\nbiggest body step in one frame: ${f(o.maxBody)}   jump when grabbing: ${f(o.grabJump)}   biggest turn in one frame: ${f(o.maxTurn)} rad\ncamera direction changes: ${o.camBack}   lands on the far side: ${o.landed}`);
for (const n of [3, 24, 60]) { await run(n); await p.waitForTimeout(150); await p.screenshot({ path: `shots/swing-${n}.png` }); }
await b.close(); process.exit(o.armless || !o.landed || o.maxBody > 0.5 ? 1 : 0);
