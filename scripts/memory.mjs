#!/usr/bin/env node
/** Plays through levels and boards again and again and prints what the graphics card still holds. The numbers must not keep growing. */
import { chromium } from 'playwright'; import { preview } from 'vite';
const s = await preview({ logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } }), b = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
setTimeout(() => { console.log('limit'); process.exit(1); }, 100000).unref(); p.on('crash', () => console.log('CRASH'));
await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?bot&mute&unlock`); await p.waitForFunction(() => window.__smoosh);
const mem = () => p.evaluate(() => window.__smoosh.memory()), rows = [];
for (const l of [0, 24, 38, 0, 24, 38, 0, 24, 38, 0]) { await p.evaluate((l) => window.__smoosh.start(l), l); await p.waitForTimeout(700); await p.evaluate(() => { const g = window.__smoosh; g.manual(true); let end = 0; g.poke((s, m) => { end = m.L.end; }); for (let x = 5; x < end; x += 12) { g.poke((s) => { s.p.x = x; s.p.y = 30; s.p.hp = 3; }); g.snap(); g.one({ x: 0, jump: false, down: false, pick: -1 }); g.paint(); } g.manual(false); }); rows.push([l, (await mem()).geometries]); if (0) console.log('level', l + 1, await p.evaluate(() => JSON.stringify({ ...window.__smoosh.memory?.(), heapMB: Math.round(performance.memory.usedJSHeapSize / 1e6) }))); }
const first = rows.slice(1, 4).map((r) => r[1]), last = rows.slice(-3).map((r) => r[1]); console.log(rows.map((r) => `L${r[0] + 1}:${r[1]}`).join('  '));
const at = []; for (const m of [0, 1, 2, 3, 0, 1, 2, 3, 0]) { await p.evaluate((m) => window.__smoosh.board(m), m); await p.waitForTimeout(900); at.push(JSON.stringify(await mem()).replace(/[^0-9,]/g, '')); } console.log('boards (geometries,textures,programs):', at.join('  ')); void first; void last; await b.close(); process.exit(0);
