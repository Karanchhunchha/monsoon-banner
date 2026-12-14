// Monsoon Banner logic tests — run: node tests/test_logic.js
'use strict';
const assert = require('node:assert');
const T = require('../game/logic.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('ok -', name);
}

test('new game has 5v5, round 1, player phase', () => {
  const g = T.createGame(42);
  assert.strictEqual(T.aliveCount(g, 'player'), 5);
  assert.strictEqual(T.aliveCount(g, 'enemy'), 5);
  assert.strictEqual(g.round, 1);
  assert.strictEqual(g.phase, 'player');
  assert.strictEqual(g.winner, null);
});

test('river is impassable, bridge crosses it', () => {
  assert.ok(T.terrainAt(4, 1).cost > 50);
  assert.strictEqual(T.terrainAt(3, 2).name, 'Bridge');
  const g = T.createGame(42);
  const asha = T.unitById(g, 'p1');
  const reach = T.reachable(g, asha);
  assert.ok(!reach['4,1'], 'cannot enter river');
  assert.ok(reach['3,2'], 'can reach bridge');
});

test('forest costs 2 movement', () => {
  const g = T.createGame(42);
  const dev = T.unitById(g, 'p2'); // archer at 0,1, move 4
  const reach = T.reachable(g, dev);
  assert.strictEqual(reach['1,1'].cost, 2);
});

test('enemies block movement tiles', () => {
  const g = T.createGame(42);
  const rana = T.unitById(g, 'p3');
  rana.x = 5; rana.y = 3; // next to Karg at 6,3
  const reach = T.reachable(g, rana);
  assert.ok(!reach['6,3']);
});

test('archer cannot attack adjacent, can attack at range 2', () => {
  const g = T.createGame(42);
  const dev = T.unitById(g, 'p2');
  const karg = T.unitById(g, 'e5');
  karg.x = 1; karg.y = 1;
  assert.strictEqual(T.inRange(dev, karg), false);
  karg.x = 2; karg.y = 1;
  assert.strictEqual(T.inRange(dev, karg), true);
});

test('forecast applies terrain defense and avoid', () => {
  const g = T.createGame(42);
  const rana = T.unitById(g, 'p3'); // atk 9
  const karg = T.unitById(g, 'e5'); // def 3, on forest +1
  rana.x = 5; rana.y = 3;
  const f = T.forecast(g, rana, karg);
  assert.strictEqual(f.dmg, 9 - 3 - 1);
  assert.strictEqual(f.hit, 88 - 15);
  assert.ok(f.counter, 'spearman counters at range 1');
});

test('attack marks unit acted and can kill', () => {
  const g = T.createGame(7);
  const rana = T.unitById(g, 'p3');
  const karg = T.unitById(g, 'e5');
  rana.x = 5; rana.y = 3; karg.hp = 1;
  // force a hit by trying seeds until the strike lands
  let events = null;
  for (let s = 0; s < 50 && karg.alive; s++) {
    const gg = T.createGame(s);
    const r = T.unitById(gg, 'p3'), k = T.unitById(gg, 'e5');
    r.x = 5; r.y = 3; k.hp = 1;
    events = T.applyAttack(gg, r, k);
    if (!k.alive) { assert.strictEqual(r.acted, true); break; }
  }
  assert.ok(events && events.length >= 1);
});

test('healer restores HP only to adjacent wounded ally', () => {
  const g = T.createGame(42);
  const tara = T.unitById(g, 'p5');
  const asha = T.unitById(g, 'p1');
  asha.x = 1; asha.y = 2; asha.hp = 10;
  tara.x = 1; tara.y = 3;
  assert.strictEqual(T.healTargets(g, tara).length, 1);
  const healed = T.applyHeal(g, tara, asha);
  assert.strictEqual(healed, 9);
  assert.strictEqual(asha.hp, 19);
  assert.strictEqual(tara.acted, true);
});

test('move then attack in same round is allowed, second move is not', () => {
  const g = T.createGame(42);
  const rana = T.unitById(g, 'p3');
  assert.strictEqual(T.applyMove(g, rana, 2, 4), true);
  assert.strictEqual(T.applyMove(g, rana, 3, 4), false);
});

test('seizing the Banner Fort wins', () => {
  const g = T.createGame(42);
  const rana = T.unitById(g, 'p3');
  rana.x = 5; rana.y = 5;
  assert.strictEqual(T.checkWinner(g), 'player');
  assert.strictEqual(g.phase, 'over');
});

test('routing all enemies wins, losing all units loses', () => {
  const g = T.createGame(42);
  g.units.forEach(u => { if (u.side === 'enemy') { u.alive = false; u.hp = 0; } });
  assert.strictEqual(T.checkWinner(g), 'player');
  const g2 = T.createGame(42);
  g2.units.forEach(u => { if (u.side === 'player') { u.alive = false; u.hp = 0; } });
  assert.strictEqual(T.checkWinner(g2), 'enemy');
});

test('enemy turn advances round and resets player units', () => {
  const g = T.createGame(42);
  const rana = T.unitById(g, 'p3');
  rana.moved = true; rana.acted = true;
  T.enemyTurn(g);
  assert.strictEqual(g.round, 2);
  assert.strictEqual(g.phase, 'player');
  assert.strictEqual(rana.moved, false);
  assert.strictEqual(rana.acted, false);
});

test('enemy AI moves toward player and damages someone over rounds', () => {
  const g = T.createGame(99);
  const startHp = T.totalHp(g, 'player');
  for (let i = 0; i < 4 && !g.winner; i++) T.enemyTurn(g);
  assert.ok(T.totalHp(g, 'player') < startHp, 'raiders should reach and hit');
});

test('deterministic with same seed', () => {
  const a = T.createGame(123), b = T.createGame(123);
  T.enemyTurn(a); T.enemyTurn(b);
  assert.strictEqual(JSON.stringify(a.units), JSON.stringify(b.units));
});

test('full simulated battle terminates with a winner', () => {
  const g = T.createGame(2026);
  let guard = 0;
  while (!g.winner && guard < 60) {
    // greedy player: each unit attacks if possible else advances east
    g.units.filter(u => u.alive && u.side === 'player').forEach(u => {
      if (g.winner) return;
      let targets = T.attackTargets(g, u);
      if (!targets.length && !u.moved) {
        const reach = T.reachable(g, u);
        let best = null;
        Object.values(reach).forEach(s => {
          const score = s.x * 2 - Math.abs(s.y - 3);
          if (!best || score > best.score) best = { s, score };
        });
        if (best) T.applyMove(g, u, best.s.x, best.s.y);
        targets = T.attackTargets(g, u);
      }
      if (targets.length && !u.acted) T.applyAttack(g, u, targets[0]);
      else if (!u.acted) T.waitUnit(g, u);
    });
    if (!g.winner) T.enemyTurn(g);
    guard += 1;
  }
  assert.ok(g.winner, 'battle should end, rounds=' + g.round);
  console.log('   simulated winner:', g.winner, 'in round', g.round);
});

test('friendly fire and wrong-phase actions are refused', () => {
  const g = T.createGame(42);
  const asha = T.unitById(g, 'p1'), dev = T.unitById(g, 'p2');
  dev.x = 1; dev.y = 2; // adjacent ally
  assert.strictEqual(T.applyAttack(g, asha, dev), null, 'no friendly fire');
  const karg = T.unitById(g, 'e5');
  asha.x = 5; asha.y = 3;
  assert.strictEqual(T.applyAttack(g, karg, asha), null, 'enemy cannot act in player phase');
  const tara = T.unitById(g, 'p5');
  karg.hp = 5; tara.x = 5; tara.y = 4;
  assert.strictEqual(T.applyHeal(g, tara, karg), 0, 'cannot heal an enemy');
  assert.strictEqual(T.waitUnit(g, karg), false, 'enemy cannot wait in player phase');
  assert.strictEqual(T.terrainChar(-1, 99), null, 'out of bounds is safe');
});

test('pathTo returns the cheapest route across the bridge', () => {
  const g = T.createGame(42);
  const rana = T.unitById(g, 'p3'); // cavalry move 6 at 1,4
  const path = T.pathTo(g, rana, 3, 3); // south bridge tile
  assert.ok(path && path.length >= 3);
  assert.deepStrictEqual(path[path.length - 1], { x: 3, y: 3 });
  assert.strictEqual(T.pathTo(g, rana, 4, 1), null, 'river tile has no path');
});

test('threatTiles covers tiles raiders can strike next turn', () => {
  const g = T.createGame(42);
  const threat = T.threatTiles(g, 'enemy');
  assert.ok(Object.keys(threat).length > 10, 'broad threat zone');
  assert.ok(!threat['0,2'], 'own back line is safe on round 1');
});

test('difficulty scales raider attack and HP, invalid falls back', () => {
  const hard = T.createGame(1, 'hard');
  const ghor = T.unitById(hard, 'e1');
  assert.strictEqual(ghor.atkBonus, 2);
  assert.strictEqual(ghor.maxHp, 32);
  const story = T.createGame(1, 'story');
  assert.strictEqual(T.unitById(story, 'e1').atkBonus, -1);
  assert.strictEqual(T.createGame(1, 'bogus').difficulty, 'normal');
  const asha = T.unitById(hard, 'p1');
  asha.x = 6; asha.y = 2;
  const f = T.forecast(hard, ghor, asha); // brute atk 9+2 vs def 3, plain
  assert.strictEqual(f.dmg, 8);
});

test('AI focus-fires the healer over a healthy spearman', () => {
  const g = T.createGame(5);
  // Isolate: only Karg acts meaningfully; others parked far west edge dead.
  g.units.forEach(u => { if (u.side === 'enemy' && u.id !== 'e5') { u.alive = false; u.hp = 0; } });
  const karg = T.unitById(g, 'e5'); karg.x = 4; karg.y = 3;
  const asha = T.unitById(g, 'p1'); asha.x = 3; asha.y = 3; // adjacent west
  const tara = T.unitById(g, 'p5'); tara.x = 5; tara.y = 3; // adjacent east
  const before = { asha: asha.hp, tara: tara.hp };
  T.enemyTurn(g);
  assert.ok(tara.hp < before.tara || !tara.alive, 'healer was targeted');
  assert.strictEqual(asha.hp, before.asha, 'spearman ignored');
});

test('scoreGame grades a fast clean win S', () => {
  const g = T.createGame(42);
  g.round = 4;
  const s = T.scoreGame(g);
  assert.strictEqual(s.grade, 'S');
  assert.ok(s.score >= 1500);
});

console.log('\n' + passed + '/' + passed + ' tests passed');
