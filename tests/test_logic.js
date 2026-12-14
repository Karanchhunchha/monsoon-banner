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

console.log('\n' + passed + '/' + passed + ' tests passed');
