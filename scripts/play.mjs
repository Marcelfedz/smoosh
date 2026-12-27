#!/usr/bin/env node
/**
 * Opens the built game in the installed Chrome.
 *   node scripts/play.mjs --shots=menu,0:5,3:20      screenshots of level:second, following the solver's routes, into shots/
 *   node scripts/play.mjs --keys                     real keyboard: menu, level 1 basics, pause, resume
 *   node scripts/play.mjs --fps=0,3,6                median frame rate over ten seconds of a level
 *   --routes                                       replays the solver's route of every level in the real build
 *   --size=1600x900  --nobuild  --headed
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
mkdirSync('shots', { recursive: true });
if (!args.nobuild) await build({ logLevel: 'error' });
const server = await preview({ logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } }), url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ headless: !args.headed, channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
setTimeout(() => { console.log('time limit'); browser.close().finally(() => process.exit(1)); }, 100000).unref();
let bad = false; const [w, h] = String(args.size ?? '1600x900').split('x').map(Number);
const page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: !!args.touch, isMobile: !!args.touch })).newPage();
page.on('console', (m) => { if (/^build/.test(m.text())) console.log(m.text()); if (m.type() === 'error' || (m.type() === 'warning' && /THREE|WebGL/.test(m.text()) && !/X4122/.test(m.text()))) { bad ||= m.type() === 'error'; console.log(m.type(), m.text().slice(0, 700)); } }); page.on('pageerror', (e) => { bad = true; console.log('pageerror', e.message, e.stack?.split('\n')[1]); });
const go = async (q = '') => { const t = Date.now(); await page.goto(`${url}?unlock&bot${q}`); await page.waitForFunction(() => window.__smoosh, null, { timeout: 60000 }); return Date.now() - t; };
const state = () => page.evaluate(() => window.__smoosh.state());
const route = (l) => { const f = `shots/route-${l}.json`; return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : undefined; };
console.log('load ms', await go('&mute'));
for (const s of String(args.shots ?? '').split(',').filter(Boolean)) {
  if (s === 'menu' || s === 'maps' || s === 'hats') { await page.waitForTimeout(700); if (s !== 'menu') await page.evaluate((k) => window.__smoosh[k](), s); await page.waitForTimeout(400); await page.screenshot({ path: `shots/${s}.png` }); continue; }
  const [l, sec] = s.split(':').map(Number);
  await page.evaluate(([l, r]) => { window.__smoosh.manual(true); window.__smoosh.start(l, r); }, [l, route(l)]); await page.waitForTimeout(700);
  await page.evaluate((x) => window.__smoosh.run(x), sec); await page.waitForTimeout(500); await page.screenshot({ path: `shots/l${l}-${sec}.png` });
  const q = await state(); console.log(s, `x ${q.x.toFixed(0)} hero ${q.hero} calls ${q.info.calls} tris ${(q.info.triangles / 1000).toFixed(0)}k`);
}
if (args.at) { // --at=level:x:y  a still from any spot
  const [l, x, y] = String(args.at).split(':').map(Number); await page.evaluate((l) => { window.__smoosh.start(l); }, l); await page.waitForTimeout(700); await page.evaluate(([x, y, set]) => { window.__smoosh.poke((s) => { s.heroes = 7; Object.assign(s.p, JSON.parse(set)); s.p.x = x; s.p.y = y; s.p.vy = 0; }); window.__smoosh.snap(); }, [x, y, String(args.set ?? '{}')]); if (args.press) await page.keyboard.down(args.press); await page.waitForTimeout(Number(args.wait ?? 1500)); const q = await page.evaluate(() => { let n = 0, f = 0; window.__smoosh.poke((s, m) => { m.L.ents.forEach((e, i) => { if (['slug', 'egg', 'buzz', 'urchin', 'moth'].includes(e.k) && !s.e[i * 8 + 4]) n++; if (e.k === 'pellet' && s.e[i * 8 + 4]) f++; }); }); return { n, f }; }); console.log(`foes flattened ${q.n}, pellets in the air ${q.f}`); await page.screenshot({ path: `shots/at${args.out ?? ''}.png` });
}
if (args.hats) { // the fitting room: trying costs nothing, buying asks first
  const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad = true; }, sv = () => page.evaluate(() => { const s = window.__smoosh.save; return { beads: s.beads, hats: [...s.hats], hat: s.hat, disk: JSON.parse(localStorage.getItem('smoosh.v1') ?? '{}') }; });
  await page.evaluate(() => { Object.assign(window.__smoosh.save, { beads: 130, hats: [0], hat: 0 }); }); await page.click('#hats'); await page.click('[data-h="2"]'); let s = await sv(); ok('trying a hat costs nothing', s.beads === 130 && s.hat === 0 && s.hats.length === 1);
  await page.waitForTimeout(900); await page.screenshot({ path: 'shots/room-try.png' }); await page.click('#buy'); s = await sv(); ok('Buy asks first', s.beads === 130 && (await page.isVisible('#yes'))); await page.waitForTimeout(200); await page.screenshot({ path: 'shots/room-ask.png' });
  await page.click('#no'); s = await sv(); ok('No keeps the beads', s.beads === 130 && s.hats.length === 1); await page.click('#buy'); await page.click('#yes'); s = await sv(); ok('Yes buys and wears it', s.beads === 10 && s.hat === 2 && s.disk.hat === 2 && s.disk.beads === 10); await page.waitForTimeout(500); await page.screenshot({ path: 'shots/room-yes.png' });
  await page.click('[data-h="5"]'); ok('too dear cannot be bought', await page.isDisabled('#buy')); await page.click('#back'); s = await sv(); ok('leaving keeps the hat you own', s.hat === 2 && s.beads === 10 && (await page.isVisible('#go')));
  await page.click('#hats'); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(100); ok('arrows move between hats', await page.evaluate(() => document.querySelector('.hats .on')?.dataset.h === '1')); await page.keyboard.press('Escape'); ok('Escape leaves', await page.isVisible('#go'));
}
if (args.maps) { // from one board to the next, as a player who has just beaten level 10
  const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad = true; }, is = (f, n, ms = 12000) => page.waitForFunction(f, null, { timeout: ms }).then(() => ok(n, true), () => ok(n, false)), S = 'window.__smoosh';
  await page.evaluate(() => { const done = {}; for (let i = 0; i < 9; i++) done[i] = { eyes: (i * 3 + 5) % 8, time: 60 + i }; localStorage.setItem('smoosh.v1', JSON.stringify({ done, beads: 90, hats: [0], hat: 0, heroes: 7 })); });
  await page.goto(`${url}?bot&mute`); await page.waitForFunction(() => window.__smoosh); await page.waitForTimeout(3500); await page.click('#go'); await is(() => window.__smoosh.state().mode === 'map' && document.querySelector('#pl'), 'Play opens the board'); ok('at level 10, on the first board', (await state()).chosen === 9);
  ok('progress reads 9 of 10', (await page.textContent('#atlas small')).startsWith('9/10')); await page.click('#atlas'); await is(() => window.__smoosh.state().mode === 'atlas', 'All maps opens the table'); await page.waitForTimeout(700); await page.screenshot({ path: 'shots/atlas-1.png' });
  ok('the second map is locked', await page.isDisabled('.tag[data-m="1"]')); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400); ok('and cannot be walked to', await page.evaluate(() => document.querySelector('.tag.on').dataset.m === '0')); await page.click('.tag[data-m="0"]'); await is(() => window.__smoosh.state().mode === 'map' && window.__smoosh.state().chosen === 9, 'clicking a map enters it'); await page.waitForTimeout(500);
  await page.click('#pl'); await is(() => window.__smoosh.state().mode === 'play', 'level 10 starts'); await page.waitForTimeout(600); await page.evaluate(() => window.__smoosh.poke((s, m) => { const g = m.L.ents.find((d) => d.k === 'goal'); Object.assign(s.p, { x: g.x + 0.5, y: g.y + 0.5, cp: -1 }); })); await page.waitForSelector('#nx', { timeout: 12000 }); ok('the result names the finished board', (await page.textContent('.tally h2')).includes('Crumb Valley complete'));
  await page.click('#nx'); await is(() => window.__smoosh.state().mode === 'atlas', 'finishing a map leads to the table'); await is(() => document.querySelector('.toast')?.textContent === 'Sunbaked Sands is open!', 'the second map opens'); await page.waitForTimeout(250); await page.screenshot({ path: 'shots/atlas-2.png' });
  await is(() => window.__smoosh.page() === 1 && window.__smoosh.state().mode === 'map', 'the hero goes in'); await is(() => document.querySelector('.toast')?.textContent === 'Level 11 unlocked!', 'level 11 is announced'); await is(() => window.__smoosh.state().chosen === 10 && document.querySelector('#pl'), 'and stands on level 11'); await page.waitForTimeout(400);
  await page.keyboard.press('KeyM'); await is(() => window.__smoosh.state().mode === 'atlas', 'M opens the table'); await page.waitForTimeout(400); await page.keyboard.press('ArrowLeft'); await is(() => document.querySelector('.tag.on').dataset.m === '0' && document.activeElement?.dataset?.m === '0', 'arrows walk between maps'); await page.keyboard.press('Enter'); await is(() => window.__smoosh.state().mode === 'map' && window.__smoosh.page() === 0, 'Enter goes in'); await page.waitForTimeout(400); await page.click('#atlas'); await page.waitForTimeout(300); await page.click('.tag[data-m="1"]'); await is(() => window.__smoosh.page() === 1 && window.__smoosh.state().chosen === 10, 'and back to where you were');
  await page.waitForTimeout(500); await page.keyboard.press('ArrowLeft'); await is(() => window.__smoosh.page() === 0 && window.__smoosh.state().chosen === 9, 'the arrows cross from one board to the other'); void S;
}
if (args.pick) { // any level in two clicks, however far away
  const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad = true; }, is = (f, n, ms = 20000) => page.waitForFunction(f, null, { timeout: ms }).then(() => ok(n, true), () => ok(n, false));
  await page.evaluate(() => { const done = {}; for (let i = 0; i < 26; i++) done[i] = { eyes: i % 4 ? 5 : 7, time: 60 + i }; localStorage.setItem('smoosh.v1', JSON.stringify({ done, beads: 90, hats: [0], hat: 0, heroes: 7 })); });
  await page.goto(`${url}?bot&mute`); await page.waitForFunction(() => window.__smoosh); await page.waitForTimeout(3000); await page.click('#go'); await is(() => window.__smoosh.state().chosen === 26 && document.querySelector('#pl'), 'a player on level 27'); await page.waitForTimeout(500); await page.screenshot({ path: 'shots/pick-1.png' });
  let t = Date.now(); await page.click('.card .lv [data-l="20"]'); await is(() => window.__smoosh.state().chosen === 20 && !window.__smoosh.state().busy && !document.querySelector('.card').hidden, 'a number on the board walks to level 21'); console.log(`took ${Date.now() - t} ms`);
  await page.click('#atlas'); await is(() => window.__smoosh.state().mode === 'atlas' && document.querySelectorAll('.spot .lv').length === 3, 'the table shows the levels of the three open maps'); await page.waitForTimeout(600); ok('level 28 is still locked', await page.isDisabled('.lv [data-l="27"]')); await page.click('.lv [data-l="9"]'); await is(() => document.querySelector('.card small')?.textContent === 'Level 10', 'one click shows level 10'); await page.waitForTimeout(1600); await page.screenshot({ path: 'shots/pick-2.png' });
  for (const [width, height] of [[1280, 720], [1600, 900], [1920, 1080], [1100, 800]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(500); ok(`nothing covers the levels at ${width}x${height}`, await page.evaluate(() => { const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, r = (e) => e.getBoundingClientRect(), c = r(document.querySelector('.card')), n = [...document.querySelectorAll('.spot')].map(r), t = r(document.querySelector('.total p')); return n.every((q, i) => !hit(q, c) && !hit(q, t) && n.every((w, j) => i === j || !hit(q, w))); })); } await page.click('#pl'); await is(() => window.__smoosh.state().mode === 'play' && window.__smoosh.state().level === 9, 'and another plays it');
}
if (args.advance) { // --advance=1:0.4,1.8,...  stills of the road after finishing a level
  const [l, ts] = String(args.advance).split(':'); await page.waitForTimeout(4500); await page.evaluate((l) => { const s = window.__smoosh.save; s.done = {}; for (let i = 0; i <= l; i++) s.done[i] = { eyes: (i * 3 + 5) % 8, time: 60 + i * 7 }; const t = performance.now(); window.__smoosh.advance(l); console.log(`build map: ${Math.round(performance.now() - t)} ms`); }, Number(l)); const t0 = Date.now();
  for (const t of ts.split(',').map(Number)) { await page.waitForTimeout(Math.max(0, t * 1000 - (Date.now() - t0))); await page.screenshot({ path: `shots/road-${l}-${t}${args.touch ? '-touch' : ''}.png` }); }
  const ms = await page.evaluate(() => new Promise((ok) => { const a = []; let p = performance.now(); const f = (t) => { a.push(t - p); p = t; if (a.length > 240) ok(a.slice(5).sort((x, y) => x - y)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  const q = await state(); console.log(`road: median ${(1000 / ms[ms.length >> 1]).toFixed(0)} fps, worst 5% ${(1000 / ms[Math.floor(ms.length * 0.95)]).toFixed(0)} fps, resolution ${q.quality.toFixed(2)}`); console.log('road', q.chosen + 1, 'busy', q.busy, `calls ${q.info.calls} tris ${(q.info.triangles / 1000).toFixed(0)}k`);
}
if (args.finish) { // --finish=level:0.3,1.2,...  stills of the celebration, seconds after touching the arch, in real time
  const [l, ts] = String(args.finish).split(':'); await page.evaluate((l) => { window.__smoosh.start(l); }, Number(l)); await page.waitForTimeout(900);
  await page.evaluate(() => window.__smoosh.poke((s, m) => { const g = m.L.ents.find((d) => d.k === 'goal'); Object.assign(s.p, { x: g.x - 3, y: g.y + 0.1, cp: -1 }); s.heroes = 15; s.eyes = 5; s.beads = 47; window.__smoosh.snap(); })); await page.keyboard.down('KeyD');
  await page.waitForFunction(() => window.__smoosh.state().done > 0); const t0 = Date.now(); await page.keyboard.up('KeyD');
  for (const t of ts.split(',').map(Number)) { await page.waitForTimeout(Math.max(0, t * 1000 - (Date.now() - t0))); const d = (await state()).done; await page.screenshot({ path: `shots/finish-${t}.png` }); console.log('still', t, 'done', d.toFixed(2)); }
}
if (args.pegs) { // real keys, real time: the two pegs of level 9, holding Space to hang and letting go to fly
  const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad = true; }, on = (v) => page.waitForFunction((v) => { let r; window.__smoosh.poke((s) => { r = s.p.swing >= 0; }); return r === v; }, v, { timeout: 4000 }).then(() => true, () => false);
  await page.evaluate(() => window.__smoosh.start(8)); await page.waitForTimeout(900); await page.evaluate(() => { window.__smoosh.poke((s) => { s.heroes = 7; Object.assign(s.p, { hero: 1, x: 96, y: 2.6, vx: 0, vy: 0 }); }); window.__smoosh.snap(); }); await page.waitForTimeout(500);
  await page.keyboard.down('KeyD'); await page.waitForFunction(() => window.__smoosh.state().x > 98.6); await page.keyboard.down('Space'); ok('holding Space catches the first peg', await on(true)); await page.waitForTimeout(700); await page.screenshot({ path: 'shots/peg-hang.png' });
  await page.keyboard.up('Space'); ok('letting go shoots off', await on(false)); await page.keyboard.down('Space'); ok('and the second peg is caught', await on(true)); await page.waitForTimeout(400); await page.keyboard.up('Space'); await page.waitForFunction(() => { let r; window.__smoosh.poke((s) => { r = (s.p.on !== -2 && s.p.x > 110) || s.falls; }); return r; }, null, { timeout: 6000 }).catch(() => {}); const q = await state(); await page.keyboard.up('KeyD'); ok(`lands on the far side (x ${q.x.toFixed(0)}, falls ${q.falls})`, q.x > 114 && !q.falls);
}
const only = !args.routes || args.routes === true ? null : String(args.routes).split(',').map(Number), total = await page.evaluate(() => window.__smoosh.levels);
if (args.routes) for (let l = 0; l < total; l++) { if (only && !only.includes(l)) continue; // the solver's run, inside the shipped build
  await page.evaluate(([l, r]) => { window.__smoosh.manual(true); window.__smoosh.start(l, r); }, [l, route(l)]); await page.waitForTimeout(500);
  await page.evaluate((x) => window.__smoosh.run(x), route(l).reduce((a, m) => a + m[4], 0) / 60 + 1); const q = await state(); if (!q.done) bad = true; console.log(q.done ? 'ok  ' : 'FAIL', `level ${l + 1} finished in the browser, ${q.t.toFixed(0)} s, ${q.beads} beads`);
}
if (args.fps) for (const l of String(args.fps).split(',').map(Number)) {
  await page.evaluate(([l, r]) => { window.__smoosh.manual(false); window.__smoosh.start(l, r); }, [l, route(l)]); await page.waitForTimeout(1500);
  const ms = await page.evaluate(() => new Promise((ok) => { const a = []; let p = performance.now(); const f = (t) => { a.push(t - p); p = t; if (a.length > 500 || a.reduce((x, y) => x + y, 0) > 10000) ok(a.slice(5).sort((x, y) => x - y)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  const q = await state(); console.log(`level ${l + 1}: median ${(1000 / ms[ms.length >> 1]).toFixed(0)} fps, worst 5% ${(1000 / ms[Math.floor(ms.length * 0.95)]).toFixed(0)} fps, resolution ${q.quality.toFixed(2)}`);
}
if (args.keys) {
  const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad = true; };
  await page.evaluate(() => localStorage.clear()); await page.goto(`${url}?bot&mute`); await page.waitForFunction(() => window.__smoosh); // a new player, nothing unlocked
  await page.click('#go'); await page.waitForTimeout(900); let a = await state(); ok('level 1 starts', a.mode === 'play' && a.level === 0); ok('the front page title does not stay in the level', await page.evaluate(() => { let n = 0; window.__smoosh.stage.scene.traverseVisible((o) => { if (o.name === 'title') n++; }); return n === 0; }));
  await page.keyboard.down('KeyD'); await page.waitForTimeout(900); let b = await state(); ok('D runs right', b.x > a.x + 3);
  await page.keyboard.down('Space'); await page.waitForTimeout(180); const c = await state(); ok('Space jumps', c.y > b.y + 0.6); await page.keyboard.up('Space'); await page.keyboard.up('KeyD');
  await page.keyboard.press('Digit2'); await page.waitForTimeout(150); ok('Noodle is locked at first', (await state()).hero === 0);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); a = await state(); await page.waitForTimeout(400); b = await state(); ok('Escape pauses', b.mode === 'pause' && a.t === b.t);
  await page.click('#re'); await page.waitForTimeout(300); ok('resume', (await state()).t > b.t);
  await page.evaluate(() => window.__smoosh.poke((s) => { s.heroes = 15; })); for (const [key, h, n] of [['Digit4', 3, '4 turns into Tack'], ['Digit3', 2, '3 turns into Thud'], ['KeyQ', 1, 'Q goes back to Noodle'], ['KeyE', 2, 'E goes on to Thud'], ['Digit1', 0, '1 turns into Bop']]) {
    const t = Date.now(); await page.keyboard.press(key); const hit = await page.waitForFunction((x) => window.__smoosh.state().hero === x, h, { timeout: 2000 }).then(() => true, () => false); ok(`${n} (${Date.now() - t} ms)`, hit);
  }
  await page.evaluate(() => window.__smoosh.poke((s, m) => { s.p.x = m.L.end - 6; s.p.y = 60; s.p.cp = -1; for (const g of m.L.grounds) if (g.x1 === m.L.end) s.p.y = g.ys[0] + 1; })); await page.waitForSelector('#nx', { timeout: 9000 }); ok('goal shows the result', (await state()).mode === 'end');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('smoosh.v1'))); ok('progress is saved', !!saved.done[0]); await page.screenshot({ path: 'shots/end.png' });
  const is = (f, n, ms = 9000) => page.waitForFunction(f, null, { timeout: ms }).then(() => ok(n, true), () => ok(n, false));
  await page.click('#nx'); await is(() => window.__smoosh.state().mode === 'map', 'Continue opens the road'); await is(() => document.querySelector('.toast')?.textContent === 'Level 2 unlocked!', 'level 2 is announced');
  await is(() => window.__smoosh.state().chosen === 1 && document.querySelector('#pl'), 'the hero walks to level 2'); await page.screenshot({ path: 'shots/road.png' });
  await page.keyboard.press('ArrowLeft'); await is(() => window.__smoosh.state().chosen === 0 && !window.__smoosh.state().busy, 'left arrow goes back'); await page.waitForTimeout(200); await page.keyboard.press('ArrowRight'); await is(() => window.__smoosh.state().chosen === 1 && !window.__smoosh.state().busy, 'right arrow returns');
  await page.waitForTimeout(200); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500); ok('level 3 stays locked', (await state()).chosen === 1);
  const spot = (i) => page.evaluate((i) => { let n = 0, sx = 0, sy = 0; for (let x = -1; x < 1; x += 0.02) for (let y = -1; y < 1; y += 0.02) if (window.__smoosh.pick(x, y) === i) { n++; sx += x; sy += y; } return [(sx / n + 1) / 2, (1 - sy / n) / 2]; }, i);
  await page.waitForTimeout(500); const [cx, cy] = await spot(0); await page.mouse.click(cx * w, cy * h); await is(() => window.__smoosh.state().chosen === 0 && !window.__smoosh.state().busy, 'clicking level 1 walks there'); await page.waitForTimeout(300); await page.keyboard.press('ArrowRight'); await is(() => window.__smoosh.state().chosen === 1 && !window.__smoosh.state().busy, 'and back'); await page.waitForTimeout(300);
  await page.keyboard.press('Enter'); await is(() => window.__smoosh.state().mode === 'play' && window.__smoosh.state().level === 1, 'Enter plays level 2');
}
await browser.close(); server.httpServer.close(); process.exit(bad ? 1 : 0);
