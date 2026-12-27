/** Levels with another shape: towers to climb, storeys to run back and forth, keys to fetch, floods to flee, a way down and a way left. */
import { B, mirror } from './builder.ts';
import type { Level } from './sim.ts';

const ALL = [0, 1, 2], FOUR = [0, 1, 2, 3];

/** A house of n storeys, h apart, between x0 and x1. The way up changes side on every floor, starting on the right. Returns the height of each floor. */
function storeys(b: B, x0: number, x1: number, n: number, h: number, steps = true): number[] {
  const y = Array.from({ length: n + 1 }, (_, i) => i * h); b.walls(x0, x1, 0, n * h + 7);
  for (let i = 1; i <= n; i++) { const right = i % 2 === 1; b.box(right ? x0 : x0 + 6, y[i] - 1, x1 - x0 - 6, 1); if (steps) b.shelf(right ? x1 - 3 : x0, y[i] - h * 0.62, 3).shelf(right ? x1 - 5.6 : x0 + 2.6, y[i] - h * 0.3, 2.4); }
  return y;
}

/** Kitchen: the arch is behind you. The key is at the far end, and the way back runs along the shelves. */
export function thereAndBack(): Level {
  const b = new B('There and Back Again', 1, ALL, 95); b.L.start = [24, 0];
  b.g(24); b.g(22); b.door(16, 0, 14, 1); b.hint(19, 0, 'keys'); b.beads(3, 1, 4); b.box(16, 14, 1, 6);
  b.beads(28, 1, 5); b.add('egg', 38, 0, { a: 34, b: 43 });
  let g = b.gap(9); b.add('steam', g.x + 4.5, -5, { w: 3, h: 9 }); b.mover(g.x + 0.8, 0, 2.4, 4.6, 0, 4); let o = b.g(14); b.check(o, 2); b.cracked(o.x + 6, 0, 1.4, 4); b.add('burner', o.x + 10, 0, { per: 2.6, on: 1.1 });
  g = b.gap(7); b.arc('double', g.x, 0, 5, 7); o = b.g(17); b.check(o, 2); b.box(o.x + 5, 1.02, 5, 3); b.beads(o.x + 5.8, 0.5, 4); b.key(o.x + 14, 0, 1); b.box(o.e - 1, 0, 1, 14); b.eye(o.x + 13, 9.6, 0);
  // Up the mushroom and home along the shelves.
  b.add('bounce', o.x + 11.4, 0, { v: 23 }); b.shelf(o.x + 5, 6.2, 5); b.L.ents.push({ k: 'check', x: o.x + 7.5, y: 6.2 }); b.shelf(o.x - 4, 6.6, 3.4); b.add('peg', o.x - 9, 10.6); b.shelf(o.x - 17.4, 7, 4.4); b.add('urchin', o.x - 15.4, 7, { a: o.x - 16.8, b: o.x - 13.8, h: 1 }); b.beads(o.x + 5.6, 7.1, 4).beads(o.x - 3.4, 7.5, 3);
  b.mover(o.x - 24, 7, 2.6, -5, 0.6, 4.4); b.shelf(o.x - 35.6, 7.4, 4); b.L.ents.push({ k: 'check', x: o.x - 33.6, y: 7.4 }); b.eye(o.x - 26.4, 11.4, 1); b.add('fork', o.x - 33, 13.4); b.shelf(24, 5, 4); b.beads(25, 5.8, 3); b.eye(4, 5.6, 2); b.shelf(2.6, 3.8, 2.8);
  return b.finish(9, 0);
}

/** Moon: straight up a tower. */
export function upUpUp(): Level {
  const b = new B('Up, Up, Up', 2, ALL, 90); b.g(44); b.L.start = [4, 0]; b.hint(6, 0, 'climb'); b.box(9.4, 4, 1.6, 45).box(28, 0, 1.6, 42.4);
  b.shelf(14, 2.4, 3).shelf(19, 4.8, 3).shelf(24, 7.2, 4); b.beads(14.5, 3.3, 3).beads(19.5, 5.7, 3); b.L.ents.push({ k: 'check', x: 26, y: 7.2 });
  b.mover(18, 7.6, 2.8, 0, 5.4, 4.6); b.shelf(11, 13, 4.4); b.L.ents.push({ k: 'check', x: 12.6, y: 13 }); b.add('moth', 21, 15); b.eye(26.6, 12.6, 0); b.shelf(25.4, 11.6, 2.6);
  b.add('peg', 17.4, 17.4).add('peg', 22.4, 19); b.beads(19, 18.4, 3, 1, 0.5); b.shelf(24.8, 19.8, 3.2); b.L.ents.push({ k: 'check', x: 26.4, y: 19.8 });
  b.add('steam', 17.2, 19, { w: 3.4, h: 11.5 }); b.col(17.2, 22, 6); b.shelf(11, 30, 4.2); b.L.ents.push({ k: 'check', x: 12.6, y: 30 }); b.eye(12.2, 24.8, 1); b.shelf(11, 23.8, 2.6);
  b.box(19.6, 29, 8.4, 1).box(19.6, 34.2, 4, 1); b.add('crack', 20.4, 30, { w: 1.4, h: 1.4 }).add('crack', 20.4, 31.4, { w: 1.4, h: 1.4 }).add('crack', 20.4, 32.8, { w: 1.4, h: 1.4 }); b.add('urchin', 24, 30, { a: 22, b: 27, h: 1 });
  b.mover(24.6, 30.6, 2.6, 0, 5, 4.4); b.shelf(18.6, 37.4, 3.4); b.L.ents.push({ k: 'check', x: 20.2, y: 37.4 }); b.add('faller', 13, 39, { w: 2.4 }).add('faller', 17.6, 40.8, { w: 2.4 }); b.eye(12, 43, 2); b.beads(18, 41.8, 2);
  b.box(23, 42.4, 21, 1); b.beads(25, 44.2, 4);
  return b.finish(35, 43.4, 11);
}

/** Dunes: four terraces, right, left, right, left. */
export function stepByStep(): Level {
  const b = new B('Step by Step', 4, ALL, 100); b.g(66); b.L.start = [9, 0]; b.hint(12, 0, 'climb'); const y = storeys(b, 6, 60, 3, 7);
  b.beads(14, 1, 5); b.add('scorpion', 28, 0, { a: 23, b: 33 }); b.box(37, 0, 2, 2.4); b.add('tumble', 52, 0, { a: 41, b: 53, v: -3.4 }); b.eye(38, 4, 0);
  b.L.ents.push({ k: 'check', x: 51, y: y[1] }); b.cracked(44, y[1], 1.4, 5); b.wind(24, y[1] - 0.5, 14, 6, 9.6); b.beads(26, y[1] + 0.8, 6, 2); b.add('urchin', 18, y[1], { a: 15, b: 22, h: 1 });
  b.L.ents.push({ k: 'check', x: 14.4, y: y[2] }); b.box(20, y[2] + 1.02, 8, 4.98); b.beads(21, y[2] + 0.5, 6); b.add('scorpion', 36, y[2], { a: 32, b: 41, v: 1.8 }); b.add('spikes', 44, y[2], { w: 3 }); b.beads(44, y[2] + 2.4, 3); b.eye(30, y[2] + 4.4, 1);
  b.L.ents.push({ k: 'check', x: 51, y: y[3] }); b.add('vulture', 40, y[3] + 6); b.add('burner', 34, y[3], { per: 2.4, on: 1.1 }).add('burner', 29, y[3], { per: 2.4, on: 1.1, ph: 0.5 }); b.shelf(36, y[3] + 3.8, 3); b.eye(37.5, y[3] + 6.6, 2);
  return b.finish(14, y[3]);
}

/** Tomb: the sand is rising. */
export function sandClock(): Level {
  const b = new B('Sand Clock', 5, ALL, 70); b.g(46); b.L.start = [5, 0]; b.hint(8, 0, 'tide'); b.box(11.4, 4, 1.6, 48).box(30, 0, 1.6, 46.4); b.add('tide', 0, -3.2, { a: 3, dy: 41, v: 1.25 });
  b.shelf(15, 2.4, 3).shelf(20, 4.6, 3).shelf(25.4, 6.8, 4.6); b.beads(15.5, 3.3, 3).beads(20.5, 5.5, 3); b.L.ents.push({ k: 'check', x: 28, y: 6.8 });
  b.shelf(20.4, 9.4, 3).shelf(15.4, 11.6, 3).shelf(13, 14.2, 3); b.add('urchin', 22, 9.4, { a: 20.8, b: 23, h: 1 }); b.beads(15.9, 12.5, 3); b.eye(28, 12.4, 0); b.shelf(26.8, 11.2, 2.8);
  b.add('faller', 17.6, 16.4, { w: 2.2 }).add('faller', 21.8, 18.2, { w: 2.2 }); b.shelf(25.4, 20.4, 4.6); b.L.ents.push({ k: 'check', x: 28, y: 20.4 }); b.beads(18, 17.8, 5, 1);
  b.mover(20.4, 20.8, 2.6, 0, 5, 3.8); b.add('cutter', 17, 30, { w: 3, a: 0.9, per: 2.8 }); b.shelf(13, 26.4, 3.6); b.eye(14, 30, 1); b.shelf(17.4, 28.8, 2.6).shelf(21.8, 31.2, 2.6); b.shelf(25.8, 33.6, 4.2); b.L.ents.push({ k: 'check', x: 28, y: 33.6 }); b.beads(18, 29.7, 2).beads(22.4, 32.1, 2);
  b.shelf(20, 36, 3.4).shelf(14.4, 38.4, 3.6); b.add('faller', 19.4, 40.6, { w: 2.4 }); b.eye(14, 42.2, 2); b.add('faller', 23.4, 43, { w: 2.4 }); b.box(26, 45.4, 20, 1); b.beads(28, 47.2, 5);
  return b.finish(37, 46.4, 14);
}

/** Tomb: three doors, three keys, one for each hero. */
export function threeLocks(): Level {
  const b = new B('Three Locks', 5, ALL, 120); b.g(47); b.L.start = [44, 0]; b.box(0, 0, 1, 16);
  // Left: Bop's crawl.
  b.box(12, 1.02, 14, 4); b.beads(13, 0.5, 11, 1.2); b.key(6, 0, 1); b.add('scorpion', 31, 0, { a: 28, b: 36 }); b.eye(20, 7.4, 0); b.shelf(28, 3, 2.4);
  b.L.ents.push({ k: 'check', x: 41, y: 0 }); b.hint(47.4, 0, 'keys');
  // Above: Noodle's pegs.
  b.add('steam', 38, 0, { w: 3, h: 8.6 }); b.shelf(30.4, 9, 4.6); b.add('peg', 26, 13.4).add('peg', 20.6, 13.8); b.shelf(11.4, 11.4, 5); b.key(13, 11.4, 2); b.beads(22, 14.4, 3, 1, 0.5); b.eye(6, 14.2, 1); b.shelf(4.6, 13, 2.8);
  // Below: Thud's way down, right in front of the doors.
  let g = b.gap(5); b.add('crack', g.x, -0.9, { w: 5, h: 0.9 }); b.add('crack', g.x, -4.4, { w: 5, h: 0.9 }); b.L.grounds.push({ x0: g.x, x1: g.x + 24, ys: [-9] }); b.box(g.x + 5, -4, 19, 4); b.key(g.x + 20, -9, 3); b.add('urchin', g.x + 12, -9, { a: g.x + 8, b: g.x + 17, h: 1 }); b.beads(g.x + 7, -8, 6, 2);
  b.add('steam', g.x + 2.5, -9, { w: 3.4, h: 11 }); b.L.ents.push({ k: 'check', x: g.x + 5.8, y: 0 }); b.eye(g.x + 22.4, -5.6, 2); b.add('fork', g.x + 14.6, -5.8);
  b.x = g.x + 24; b.g(22); b.door(g.x + 9, 0, 12, 1).door(g.x + 13, 0, 12, 2).door(g.x + 17, 0, 12, 3); b.box(g.x + 9, 12, 9, 2);
  return b.finish(g.x + 34, 0);
}

/** Jungle: around the trunk of a giant tree. */
export function canopy(): Level {
  const b = new B('Up the Canopy', 6, ALL, 95); b.g(48); b.L.start = [5, 0]; b.hint(8, 0, 'climb'); b.box(22, 5, 4, 37); // the trunk
  b.shelf(10, 2.4, 3.4).shelf(15, 4.8, 3.4); b.beads(10.6, 3.3, 3).beads(15.6, 5.7, 3); b.shelf(18, 7.4, 4); b.L.ents.push({ k: 'check', x: 20.6, y: 7.4 });
  b.shelf(12, 10, 3.4); b.add('monkey', 13, 10, { h: 1 }); b.shelf(17.6, 12.6, 4.4); b.shelf(10.4, 15, 4); b.L.ents.push({ k: 'check', x: 12, y: 15 }); b.eye(8, 19, 0); b.shelf(6, 17.6, 2.8);
  // Swing across to the other side, above a hole in the trunk.
  b.box(22, 42, 4, 0.01); b.L.boxes.pop(); b.L.boxes = b.L.boxes.filter((q) => !(q.x === 22 && q.h === 37)); b.box(22, 5, 4, 10.4).box(22, 21.6, 4, 20);
  b.add('peg', 17.6, 19.6).add('peg', 23.8, 20); b.shelf(28.4, 18.4, 4.4); b.L.ents.push({ k: 'check', x: 31, y: 18.4 }); b.beads(19.4, 20.6, 3, 1, 0.5);
  b.shelf(35, 20.8, 3.4).shelf(29.4, 23.4, 3.4); b.add('buzz', 33, 23.4, { dx: 3 }); b.add('bounce', 27.2, 23.4 - 0.6, { v: 20 }); b.shelf(26, 22.8, 2.4); b.eye(39.6, 25.4, 1); b.shelf(38.4, 24, 2.6);
  b.shelf(29, 28.4, 4.4); b.L.ents.push({ k: 'check', x: 31.6, y: 28.4 }); b.mover(35, 29, 2.8, 0, 5, 4.4); b.shelf(28, 34.6, 4.6); b.add('snapper', 29.4, 34.6, { h: 1 }); b.beads(35.6, 35.4, 2);
  b.shelf(34, 37, 3).shelf(28.6, 39.4, 3.4); b.L.ents.push({ k: 'check', x: 30, y: 39.4 }); b.eye(37.6, 41, 2); b.beads(34.4, 37.9, 3); b.box(8, 41.6, 18, 1); b.beads(20, 43.4, 4);
  return b.finish(13, 42.6, 12);
}

/** Ruins: a temple of four floors. Two doors down here, their keys up there. */
export function temple(): Level {
  const b = new B('The Leaky Temple', 7, ALL, 130); b.g(70); b.L.start = [9, 0]; const y = storeys(b, 6, 62, 3, 7);
  b.beads(14, 1, 5); b.add('frog', 27, 0, { a: 22, b: 33 }); b.door(38, 0, 6, 1); b.hint(35, 0, 'keys'); b.L.ents.push({ k: 'check', x: 34, y: 0 });
  // A side stair by the entrance leads to the first key.
  b.L.boxes = b.L.boxes.filter((q) => !(q.y === y[1] - 1)); b.box(12, y[1] - 1, 44, 1); b.shelf(6, 2.2, 3).shelf(9, 4.4, 2.6); b.L.ents.push({ k: 'check', x: 14, y: y[1] });
  b.box(20, y[1] + 1.02, 7, 4.98); b.beads(21, y[1] + 0.5, 5); b.add('monkey', 32, y[1], { h: 1 }); b.key(36.4, y[1], 1); b.box(39, y[1], 1, 6); b.eye(31, y[1] + 4.6, 0); b.shelf(29.6, y[1] + 3.2, 2.8);
  // Through the first door, up on the right, and left again on the second floor.
  b.add('burner', 44, 0, { per: 2.4, on: 1.1 }).add('burner', 49, 0, { per: 2.4, on: 1.1, ph: 0.5 }); b.beads(42, 1, 5, 2); b.L.ents.push({ k: 'check', x: 53, y: y[1] }); b.add('snapper', 45, y[1], { h: 1 }); b.eye(42, y[1] + 0.8, 1);
  b.shelf(56, y[1] + 2.4, 3).shelf(59, y[1] + 4.6, 3); b.L.boxes = b.L.boxes.filter((q) => !(q.y === y[2] - 1)); b.box(6, y[2] - 1, 50, 1); b.L.boxes = b.L.boxes.filter((q) => !(q.one && q.x < 12 && q.y > y[1] && q.y < y[2])); // no stairs on the left: the arch is behind that floor
  b.L.ents.push({ k: 'check', x: 53, y: y[2] }); b.cracked(46, y[2], 1.4, 4); b.add('frog', 36, y[2], { a: 31, b: 42 }); b.beads(30, y[2] + 1, 6, 2); b.door(24, y[2], 6, 2); b.key(19, y[2] + 7, 2);
  // The second key hangs on the third floor.
  b.L.boxes = b.L.boxes.filter((q) => !(q.y === y[3] - 1)); b.box(6, y[3] - 1, 21, 1).box(33, y[3] - 1, 29, 1); b.add('steam', 30, y[2], { w: 3, h: 9 }); b.L.ents.push({ k: 'check', x: 35, y: y[3] }); b.add('urchin', 44, y[3], { a: 40, b: 50, h: 1 }); b.eye(58, y[3] + 0.8, 2); b.beads(48, y[3] + 1, 4, 2);
  return b.finish(16, y[2]);
}

/** Icefall: from the top of the cave to the bottom. */
export function icefall(): Level {
  const b = new B('Icefall', 9, FOUR, 90); b.g(66); const y = storeys(b, 6, 60, 4, 6.4, false); b.L.start = [12, y[4]]; b.hint(15, y[4], 'down');
  b.add('ice', 20, y[4], { w: 30 }); b.add('penguin', 34, y[4], { a: 28, b: 40 }); b.add('wisp', 44, y[4] + 0.2); b.beads(20, y[4] + 1, 7, 2); b.eye(9, y[4] - 2.4, 0); b.shelf(6, y[4] - 3.8, 2.6);
  b.L.ents.push({ k: 'check', x: 57.5, y: y[3] }); b.add('spikes', 53, y[3], { w: 1 }).add('fork', 46, y[3] + 5).add('fork', 40, y[3] + 5).add('fork', 34, y[3] + 5); b.cracked(26, y[3], 1.4, 3); b.beads(28, y[3] + 1, 7, 2); b.add('urchin', 19, y[3], { a: 14, b: 23, h: 1 });
  b.L.ents.push({ k: 'check', x: 9, y: y[2] }); b.box(18, y[2] + 1.02, 9, 4.38); b.beads(19, y[2] + 0.5, 7); b.add('ice', 30, y[2], { w: 20 }); b.add('penguin', 40, y[2], { a: 35, b: 45 }); b.add('burner', 50, y[2], { per: 2.6, on: 1.1 }); b.eye(30, y[2] + 3.6, 1);
  b.L.ents.push({ k: 'check', x: 57.5, y: y[1] }); for (const [x, ph] of [[46, 0], [38, 0.5], [30, 0]]) b.add('wisp', x, y[1] + 0.2, { per: 3, ph }); b.beads(24, y[1] + 1, 8, 3); b.shelf(18, y[1] + 3, 3); b.eye(19.5, y[1] + 4.6, 2);
  b.L.ents.push({ k: 'check', x: 9, y: 0 }); b.add('ice', 14, 0, { w: 26 }); b.add('penguin', 26, 0, { a: 20, b: 32 }); b.add('spikes', 42, 0, { w: 2 }); b.beads(16, 1, 8, 3);
  return b.finish(52, 0);
}

/** Toy factory: wheel over wheel. */
export function wheelhouse(): Level {
  const b = new B('Wheel Over Wheel', 10, FOUR, 100); b.g(48); b.L.start = [5, 0]; b.hint(8, 0, 'climb'); b.box(9.4, 5, 1.6, 42).box(32, 0, 1.6, 41);
  b.wheel(20, 3.6, 3.2, 4, 9); b.beads(13, 1, 4); b.shelf(27.4, 7.6, 4.6); b.L.ents.push({ k: 'check', x: 30, y: 7.6 }); b.beads(27.8, 8.5, 3);
  b.belt(27.4, 7.6, 0.01, 0); b.L.ents.pop(); b.wheel(19.6, 12.4, 3.4, 4, -8.5); b.add('drone', 20, 18.4, { a: 15, b: 25 }); b.shelf(11, 16.4, 4.4); b.L.ents.push({ k: 'check', x: 12.6, y: 16.4 }); b.eye(12.4, 11.6, 0); b.shelf(11, 10.4, 2.8);
  b.box(18, 18.4, 14, 1); b.box(15.4, 17.2, 2.6, 0.5); b.belt(19, 19.4, 9, -3.4); b.add('press', 23, 19.4, { h: 4 }); b.add('mouse', 29, 19.4, { a: 26, b: 31 }); b.beads(20, 20.4, 5, 1.6); b.box(18, 25, 8, 1); b.L.ents.push({ k: 'check', x: 30.4, y: 19.4 });
  b.shelf(28.6, 22, 3.4).shelf(26.4, 24.4, 2.6); b.wheel(17, 30, 3.2, 3, 8); b.shelf(22.4, 27.6, 3); b.L.ents.push({ k: 'check', x: 24, y: 27.6 }); b.eye(30.6, 29.6, 1); b.shelf(29.2, 28.4, 2.8);
  b.shelf(23, 33, 3.4); b.add('peg', 28, 37); b.shelf(28.4, 32.6, 3.6); b.L.ents.push({ k: 'check', x: 30, y: 32.6 }); b.shelf(20.6, 36.6, 3.4); b.add('faller', 15.4, 38.6, { w: 2.4 }); b.eye(12.6, 41.6, 2); b.shelf(11, 40.2, 3); b.beads(21, 37.5, 3);
  b.box(19, 40.4, 29, 1); b.beads(24, 42.2, 5, 1.4);
  return b.finish(39, 41.4, 12);
}

/** Foundry: molten metal comes up behind you. */
export function hotMetal(): Level {
  const b = new B('Hot Metal', 11, FOUR, 75); b.g(48); b.L.start = [5, 0]; b.hint(8, 0, 'tide'); b.box(11.4, 4, 1.6, 52).box(32, 0, 1.6, 50.4); b.add('tide', 0, -3.2, { a: 3, dy: 45, v: 1.35 });
  b.shelf(15, 2.4, 3.2).shelf(20.4, 4.8, 3.2).shelf(26.6, 7.2, 5.4); b.beads(15.5, 3.3, 3).beads(21, 5.7, 3); b.L.ents.push({ k: 'check', x: 30, y: 7.2 });
  b.mover(21, 8, 2.6, -5, 3.4, 4); b.shelf(13, 13.6, 3.2); b.add('burner', 14, 13.6, { per: 2.4, on: 1 }); b.shelf(18.4, 15.8, 3); b.beads(18.8, 16.7, 3); b.eye(29.6, 13, 0); b.shelf(28, 11.6, 3);
  b.wheel(25.4, 18.8, 2.6, 3, 7); b.shelf(14, 21.6, 5); b.L.ents.push({ k: 'check', x: 15.6, y: 21.6 }); b.shelf(20.6, 20.4, 1.8);
  b.add('steam', 23, 21, { w: 3.2, h: 9 }); b.col(23, 23.4, 5); b.shelf(26.8, 30, 5.2); b.L.ents.push({ k: 'check', x: 30, y: 30 }); b.eye(14.4, 27.6, 1); b.shelf(13, 26.2, 2.8); b.add('drone', 21, 36, { a: 15, b: 28 });
  b.shelf(21, 32.4, 3).shelf(15.4, 34.8, 3); b.add('faller', 20, 37.2, { w: 2.4 }); b.shelf(25.4, 39.4, 6.6); b.L.ents.push({ k: 'check', x: 30, y: 39.4 }); b.add('press', 26.8, 39.4, { h: 4, w: 1.8 }); b.beads(15.9, 35.7, 3);
  b.shelf(20.4, 41.8, 3).shelf(14.6, 44.2, 3.2); b.eye(14, 48, 2); b.add('faller', 20, 46.6, { w: 2.4 }).add('faller', 24.6, 48.6, { w: 2.4 }); b.box(27, 49.4, 21, 1); b.beads(29, 51.2, 5);
  return b.finish(39, 50.4, 14);
}

/** Foundry: three storeys, two keys and a lot of machinery. */
export function overtime(): Level {
  const b = new B('Overtime', 11, FOUR, 140); b.g(74); b.L.start = [35, 0]; b.box(4, 0, 1.6, 27).box(68, 0, 1.6, 27);
  // Ground floor: doors on both sides of the start.
  b.hint(38, 0, 'keys'); b.door(52, 0, 6, 1); b.L.ents.push({ k: 'check', x: 32, y: 0 }); b.belt(12, 0, 14, -3); b.add('press', 24, 0, { h: 4 }).add('press', 16, 0, { h: 4, ph: 0.4 }); b.beads(13, 1, 6, 2.2);
  b.shelf(5.6, 2.4, 3).shelf(8.4, 4.6, 2.6); b.box(11.6, 6, 40, 1).box(57, 6, 5, 1); b.L.ents.push({ k: 'check', x: 14, y: 7 });
  // First floor: to the right for the first key.
  b.box(20, 8.02, 7, 5); b.beads(21, 7.5, 5); b.add('mouse', 34, 7, { a: 30, b: 40 }); b.add('burner', 44, 7, { per: 2.4, on: 1.1 }); b.key(49, 7, 1); b.box(51, 7, 0.6, 6); b.eye(38, 11.4, 0); b.shelf(36.6, 10, 2.8);
  // Through the door, up on the far right.
  b.add('drone', 58, 4.6, { a: 54, b: 64 }); b.shelf(64, 2.4, 4).shelf(62.4, 4.7, 2.4); b.L.ents.push({ k: 'check', x: 59.6, y: 7 }); b.add('steam', 65, 7, { w: 3, h: 9 }); b.col(65, 8.6, 5); b.eye(54, 9.6, 1); b.shelf(52.6, 8.4, 2.6);
  b.box(16, 14, 46, 1); b.L.ents.push({ k: 'check', x: 60, y: 15 }); b.cracked(53, 15, 1.4, 5); b.add('urchin', 46, 15, { a: 42, b: 51, h: 1 }); b.belt(28, 15, 12, 3.8); b.add('press', 34, 15, { h: 4 }); b.beads(29, 16, 6, 2); b.door(22, 15, 7, 2); b.box(16, 22, 7, 1);
  // The last key hangs over the middle.
  b.shelf(39, 18.6, 3); b.add('peg', 46, 22.8).add('peg', 51.6, 23); b.shelf(55, 21.4, 5); b.key(58, 21.4, 2); b.eye(35, 22.6, 2); b.shelf(33.6, 21.2, 2.8); b.add('cutter', 48.8, 27.6, { w: 3.2, a: 0.9, per: 2.8 });
  return b.finish(17.4, 15);
}

/** Snow, from right to left. */
export const wrongWay = (slopes: Level): Level => { const L = mirror(slopes, 'The Wrong Way'); const s = L.start; L.ents.push({ k: 'hint', x: s[0] - 3, y: s[1], text: 'left' }); return L; };

/** Ruins: taking the first key wakes the river. Three doors to open with the water at your heels. */
export function highWater(): Level {
  const b = new B('High Water', 7, ALL, 100); b.g(56); b.L.start = [9, 0]; const y = storeys(b, 6, 50, 3, 7); b.add('tide', 0, -3.2, { a: 3.4, dy: 19, v: 0.25 });
  // The key hangs over the entrance, the door is by the stairs.
  b.hint(12, 0, 'keys'); b.shelf(15, 2.2, 3).shelf(19.4, 4, 3); b.key(21, 4, 1); b.beads(15.6, 3.1, 3); b.add('frog', 30, 0, { a: 26, b: 34 }); b.beads(25, 1, 5, 2); b.door(37, 0, 6, 1); b.shelf(29, 2.6, 2.8); b.eye(30.4, 4.4, 0);
  // Bop's crawl, with the key halfway.
  b.L.ents.push({ k: 'check', x: 42, y: y[1] }); b.box(25, y[1] + 1.02, 11, 4.98); b.beads(26, y[1] + 0.5, 3); b.key(30.5, y[1] - 0.4, 2); b.beads(33, y[1] + 0.5, 2); b.door(16, y[1], 6, 2); b.add('snapper', 21, y[1], { h: 1 });
  // Up the steam for the last one, and through the wall.
  b.L.ents.push({ k: 'check', x: 14, y: y[2] }); b.cracked(19, y[2], 1.4, 4); b.add('steam', 26, y[2], { w: 3, h: 5 }); b.shelf(28.6, y[2] + 3.4, 3); b.key(30, y[2] + 3.4, 3); b.beads(33, y[2] + 1, 3); b.door(39, y[2], 6, 3); b.eye(22.4, y[2] + 3.4, 1);
  b.L.ents.push({ k: 'check', x: 42, y: y[3] }); b.add('monkey', 34, y[3], { h: 1 }); b.beads(22, y[3] + 1, 5, 2); b.shelf(24, y[3] + 2.8, 3); b.eye(25.5, y[3] + 4.8, 2);
  return b.finish(12, y[3]);
}

/** Ice cave: one tall shaft in the middle, with rooms on both sides that open one another. */
export function iceHouse(): Level {
  const b = new B('The Ice House', 9, FOUR, 120); b.g(66); b.L.start = [33, 0]; b.walls(6, 60, 0, 28); for (const y of [6, 13]) b.box(6, y, 22, 1).box(38, y, 22, 1);
  b.hint(35, 0, 'keys'); b.add('steam', 33, 0, { w: 3.4, h: 17 }); b.col(33, 3, 9);
  // Right, one floor up: over the ice for the first key.
  b.L.ents.push({ k: 'check', x: 39.4, y: 7 }); b.add('ice', 42, 7, { w: 12 }); b.add('penguin', 48, 7, { a: 44, b: 53 }); b.key(57, 7, 1); b.beads(42, 8, 5, 2.4);
  // Left, at the bottom: Bop's crawl.
  b.door(24, 0, 6, 1); b.L.ents.push({ k: 'check', x: 27, y: 0 }); b.box(11, 1.02, 10, 4.98); b.beads(12, 0.5, 5, 1.8); b.key(8, 0, 2);
  // Left, one floor up: Thud's wall and two wisps.
  b.L.ents.push({ k: 'check', x: 27, y: 7 }); b.door(24, 7, 6, 2); b.add('wisp', 20.6, 7.2, { per: 3 }).add('wisp', 12.6, 7.2, { per: 3, ph: 0.5 }); b.cracked(16.4, 7, 1.4, 4); b.key(8, 7, 3);
  // Right, at the top: the way out. The other rooms only hold eyes.
  b.L.ents.push({ k: 'check', x: 39.4, y: 14 }); b.door(42, 14, 9, 3); b.beads(45, 15, 4, 1.6);
  b.add('penguin', 48, 0, { a: 43, b: 54 }); b.shelf(54, 2.6, 3); b.eye(55.5, 4.4, 0); b.beads(42, 1, 4, 2); b.add('urchin', 18, 14, { a: 13, b: 23, h: 1 }); b.eye(9, 14.8, 1); b.beads(14, 15, 4, 2); b.shelf(18.6, 9.6, 2.6); b.eye(19.9, 11.6, 2);
  return b.finish(54, 14);
}

/** Foundry tower: three shafts only Tack can climb, and on every floor between them a job for somebody else. */
export function stickWithIt(): Level {
  const b = new B('Stick With It', 11, FOUR, 100); b.g(40); b.L.start = [9, 0]; b.walls(6, 34, 0, 40); b.hint(12, 0, 'climb');
  const shaft = (x: number, y: number) => { b.box(x, y + 2.6, 1.4, 7.4); const l = x < 20 ? 6.6 : x + 2, r = x < 20 ? x - 0.6 : 33.4; for (let i = 0; i < 4; i++) b.beads(i % 2 ? l : r, y + 2.6 + i * 1.8, 1); };
  // Ground floor: Bop's crawl under the machine, then up on the right.
  b.box(15, 1.02, 7, 7.98); b.beads(16, 0.5, 6); b.shelf(10.6, 2.6, 2.8); b.eye(12, 4.6, 0); b.add('mouse', 25, 0, { a: 23, b: 27 }); b.L.ents.push({ k: 'check', x: 28, y: 0 }); b.hint(26.4, 0, 'tackwall'); shaft(29, 0); b.box(6, 9, 23, 1);
  // First floor, to the left: Thud's wall and a drone.
  b.L.ents.push({ k: 'check', x: 27, y: 10 }); b.add('drone', 21, 14.8, { a: 17.6, b: 26 }); b.cracked(15, 10, 1.4, 4); b.shelf(19, 11.8, 2.8); b.eye(20.4, 13.6, 1); b.L.ents.push({ k: 'check', x: 12.6, y: 10 }); shaft(9.6, 10); b.add('wisp', 7.8, 16, { per: 3.2 });
  // Second floor, to the right: a pit of spikes to swing across. Its bottom closes the floor below.
  b.box(11, 16, 23, 1).box(11, 17, 6.5, 3).box(28, 17, 6, 3); b.add('spikes', 17.6, 17, { w: 10.3 }); b.L.ents.push({ k: 'check', x: 12.8, y: 20 }); b.add('peg', 20, 24.4).add('peg', 25, 24.4); b.beads(21.4, 25.2, 3, 1, 0.4); b.L.ents.push({ k: 'check', x: 28.6, y: 20 }); shaft(29, 20); b.add('burner', 32.2, 20, { per: 2.8, on: 1 });
  // The top: two presses before the arch.
  b.box(6, 29, 23, 1); b.L.ents.push({ k: 'check', x: 27, y: 30 }); b.add('press', 22, 30, { h: 4 }).add('press', 17.6, 30, { h: 4, ph: 0.4 }); b.beads(15, 31, 5, 2); b.shelf(23.6, 33, 2.6); b.eye(24.9, 35, 2);
  return b.finish(10, 30);
}
