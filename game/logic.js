// Monsoon Banner — pure tactics logic. No DOM, no network.
// Works in the browser (window.Tactics) and in Node tests (module.exports).
(function (root) {
  'use strict';

  var W = 8, H = 6;

  // Terrain legend: . plain, F forest, H hill, ~ river, B bridge, X banner fort
  var MAP = [
    '..F..H..',
    '.F..~~H.',
    '...B~~..',
    '.H.B~.F.',
    '..F~~..F',
    '..H.FX..'
  ];

  var TERRAIN = {
    '.': { name: 'Plain', cost: 1, def: 0, avoid: 0 },
    'F': { name: 'Forest', cost: 2, def: 1, avoid: 15 },
    'H': { name: 'Hill', cost: 2, def: 1, avoid: 10 },
    '~': { name: 'River', cost: 99, def: 0, avoid: 0 },
    'B': { name: 'Bridge', cost: 1, def: 0, avoid: 0 },
    'X': { name: 'Banner Fort', cost: 1, def: 2, avoid: 20 }
  };

  var CLASSES = {
    spear:   { label: 'Spearman', glyph: '♟', hp: 24, atk: 8,  def: 3, move: 4, minR: 1, maxR: 1, hit: 90 },
    archer:  { label: 'Archer',   glyph: '♜', hp: 17, atk: 7,  def: 1, move: 4, minR: 2, maxR: 2, hit: 85 },
    cavalry: { label: 'Cavalry',  glyph: '♞', hp: 22, atk: 9,  def: 2, move: 6, minR: 1, maxR: 1, hit: 88 },
    mage:    { label: 'Storm Mage', glyph: '♝', hp: 15, atk: 10, def: 0, move: 3, minR: 1, maxR: 2, hit: 82 },
    healer:  { label: 'Healer',   glyph: '✚', hp: 16, atk: 3,  def: 1, move: 4, minR: 1, maxR: 1, hit: 80, heal: 9 },
    brute:   { label: 'Brute',    glyph: '♟', hp: 28, atk: 9,  def: 2, move: 3, minR: 1, maxR: 1, hit: 84 },
    raider:  { label: 'Raider',   glyph: '♞', hp: 20, atk: 8,  def: 1, move: 6, minR: 1, maxR: 1, hit: 86 },
    hexer:   { label: 'Hexer',    glyph: '♝', hp: 15, atk: 9,  def: 0, move: 3, minR: 1, maxR: 2, hit: 80 }
  };

  function rngNext(state) {
    // mulberry32 step, state kept inside the game object for determinism
    state.seed = (state.seed + 0x6D2B79F5) >>> 0;
    var t = state.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function makeUnit(id, side, cls, name, x, y) {
    var c = CLASSES[cls];
    return {
      id: id, side: side, cls: cls, name: name, x: x, y: y,
      hp: c.hp, maxHp: c.hp, moved: false, acted: false, alive: true
    };
  }

  function createGame(seed) {
    var g = {
      seed: (seed == null ? 20261214 : seed) >>> 0,
      round: 1, phase: 'player', winner: null,
      units: [
        makeUnit('p1', 'player', 'spear', 'Asha', 0, 2),
        makeUnit('p2', 'player', 'archer', 'Dev', 0, 1),
        makeUnit('p3', 'player', 'cavalry', 'Rana', 1, 4),
        makeUnit('p4', 'player', 'mage', 'Mira', 0, 4),
        makeUnit('p5', 'player', 'healer', 'Tara', 1, 3),
        makeUnit('e1', 'enemy', 'brute', 'Ghor', 7, 2),
        makeUnit('e2', 'enemy', 'raider', 'Vex', 6, 0),
        makeUnit('e3', 'enemy', 'archer', 'Sable', 7, 4),
        makeUnit('e4', 'enemy', 'hexer', 'Nyx', 6, 5),
        makeUnit('e5', 'enemy', 'spear', 'Karg', 6, 3)
      ],
      log: ['Round 1 — Hold the ford. Seize the Banner Fort or rout the raiders.']
    };
    return g;
  }

  function terrainAt(x, y) {
    if (x < 0 || y < 0 || x >= W || y >= H) return null;
    return TERRAIN[MAP[y][x]];
  }
  function terrainChar(x, y) { return MAP[y][x]; }
  function unitById(g, id) {
    for (var i = 0; i < g.units.length; i++) if (g.units[i].id === id) return g.units[i];
    return null;
  }
  function unitAt(g, x, y) {
    for (var i = 0; i < g.units.length; i++) {
      var u = g.units[i];
      if (u.alive && u.x === x && u.y === y) return u;
    }
    return null;
  }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function key(x, y) { return x + ',' + y; }

  // Dijkstra over terrain costs. Enemies block; allies can be passed but not stopped on.
  function reachable(g, unit) {
    var budget = CLASSES[unit.cls].move;
    var best = {}, out = {}, queue = [{ x: unit.x, y: unit.y, cost: 0 }];
    best[key(unit.x, unit.y)] = 0;
    while (queue.length) {
      var cur = queue.shift();
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var d = 0; d < 4; d++) {
        var nx = cur.x + dirs[d][0], ny = cur.y + dirs[d][1];
        var t = terrainAt(nx, ny);
        if (!t || t.cost > 50) continue;
        var occ = unitAt(g, nx, ny);
        if (occ && occ.side !== unit.side) continue;
        var nc = cur.cost + t.cost;
        if (nc > budget) continue;
        var k = key(nx, ny);
        if (best[k] != null && best[k] <= nc) continue;
        best[k] = nc;
        queue.push({ x: nx, y: ny, cost: nc });
        if (!occ) out[k] = { x: nx, y: ny, cost: nc };
      }
    }
    return out;
  }

  function inRange(attacker, target) {
    var c = CLASSES[attacker.cls], d = dist(attacker, target);
    return d >= c.minR && d <= c.maxR;
  }

  function attackTargets(g, unit) {
    return g.units.filter(function (u) {
      return u.alive && u.side !== unit.side && inRange(unit, u);
    });
  }
  function healTargets(g, unit) {
    if (!CLASSES[unit.cls].heal) return [];
    return g.units.filter(function (u) {
      return u.alive && u.side === unit.side && u.id !== unit.id &&
        u.hp < u.maxHp && dist(unit, u) === 1;
    });
  }

  function forecast(g, attacker, defender) {
    var a = CLASSES[attacker.cls], d = CLASSES[defender.cls];
    var dt = terrainAt(defender.x, defender.y);
    var dmg = Math.max(1, a.atk - d.def - dt.def);
    var hit = Math.max(30, Math.min(100, a.hit - dt.avoid));
    var counter = null;
    if (inRange(defender, attacker)) {
      var at = terrainAt(attacker.x, attacker.y);
      counter = {
        dmg: Math.max(1, d.atk - a.def - at.def),
        hit: Math.max(30, Math.min(100, d.hit - at.avoid))
      };
    }
    return { dmg: dmg, hit: hit, counter: counter, kills: dmg >= defender.hp };
  }

  function strike(g, attacker, defender, events) {
    var f = forecast(g, attacker, defender);
    var roll = Math.floor(rngNext(g) * 100);
    if (roll < f.hit) {
      defender.hp = Math.max(0, defender.hp - f.dmg);
      events.push(attacker.name + ' hits ' + defender.name + ' for ' + f.dmg + '.');
      if (defender.hp === 0) {
        defender.alive = false;
        events.push(defender.name + ' falls!');
      }
    } else {
      events.push(attacker.name + ' misses ' + defender.name + ' (' + f.hit + '%).');
    }
    return f;
  }

  function checkWinner(g) {
    var p = g.units.some(function (u) { return u.alive && u.side === 'player'; });
    var e = g.units.some(function (u) { return u.alive && u.side === 'enemy'; });
    var onFort = g.units.some(function (u) {
      return u.alive && u.side === 'player' && terrainChar(u.x, u.y) === 'X';
    });
    if (!e || onFort) g.winner = 'player';
    else if (!p) g.winner = 'enemy';
    if (g.winner) g.phase = 'over';
    return g.winner;
  }

  function applyMove(g, unit, x, y) {
    if (g.phase !== 'player' || unit.side !== 'player' || unit.moved || unit.acted) return false;
    if (!reachable(g, unit)[key(x, y)]) return false;
    unit.x = x; unit.y = y; unit.moved = true;
    g.log.push(unit.name + ' moves to ' + terrainAt(x, y).name + '.');
    checkWinner(g);
    return true;
  }

  function applyAttack(g, attacker, defender) {
    if (attacker.acted || !defender.alive || !inRange(attacker, defender)) return null;
    var events = [];
    strike(g, attacker, defender, events);
    attacker.acted = true; attacker.moved = true;
    if (defender.alive && inRange(defender, attacker)) {
      strike(g, defender, attacker, events);
    }
    events.forEach(function (e) { g.log.push(e); });
    checkWinner(g);
    return events;
  }

  function applyHeal(g, healer, target) {
    var amount = CLASSES[healer.cls].heal;
    if (!amount || healer.acted || dist(healer, target) !== 1 || target.hp >= target.maxHp) return 0;
    var healed = Math.min(amount, target.maxHp - target.hp);
    target.hp += healed;
    healer.acted = true; healer.moved = true;
    g.log.push(healer.name + ' restores ' + healed + ' HP to ' + target.name + '.');
    return healed;
  }

  function waitUnit(g, unit) {
    unit.moved = true; unit.acted = true;
    g.log.push(unit.name + ' holds position.');
  }

  // Enemy AI: pick the reachable tile + target with the best expected value.
  function enemyTurn(g) {
    if (g.phase !== 'player' || g.winner) return [];
    g.phase = 'enemy';
    var events = [];
    var foes = g.units.filter(function (u) { return u.alive && u.side === 'enemy'; });
    foes.forEach(function (foe) {
      if (!foe.alive || g.winner) return;
      var spots = reachable(g, foe);
      spots[key(foe.x, foe.y)] = { x: foe.x, y: foe.y, cost: 0 };
      var bestPlan = null;
      Object.keys(spots).forEach(function (k) {
        var s = spots[k];
        var ghost = { x: s.x, y: s.y, cls: foe.cls };
        g.units.forEach(function (target) {
          if (!target.alive || target.side !== 'player') return;
          var d = Math.abs(s.x - target.x) + Math.abs(s.y - target.y);
          var c = CLASSES[foe.cls];
          var score;
          if (d >= c.minR && d <= c.maxR) {
            var f = forecast(g, { cls: foe.cls, x: s.x, y: s.y }, target);
            score = 100 + f.dmg * f.hit / 10 + (f.kills ? 60 : 0) -
              (f.counter ? f.counter.dmg * f.counter.hit / 20 : 0) +
              terrainAt(s.x, s.y).def * 3;
          } else {
            score = 40 - d * 4 + terrainAt(s.x, s.y).def * 2;
          }
          if (!bestPlan || score > bestPlan.score) {
            bestPlan = { score: score, x: s.x, y: s.y, target: target, canHit: d >= c.minR && d <= c.maxR };
          }
        });
      });
      if (bestPlan) {
        foe.x = bestPlan.x; foe.y = bestPlan.y;
        if (bestPlan.canHit && bestPlan.target.alive) {
          var ev = applyAttack(g, foe, bestPlan.target);
          if (ev) events = events.concat(ev);
        } else {
          events.push(foe.name + ' advances.');
          g.log.push(foe.name + ' advances.');
        }
      }
      foe.moved = true; foe.acted = true;
      checkWinner(g);
    });
    if (!g.winner) {
      g.round += 1;
      g.phase = 'player';
      g.units.forEach(function (u) { u.moved = false; u.acted = false; });
      g.log.push('Round ' + g.round + ' — your move, Commander.');
    }
    return events;
  }

  function aliveCount(g, side) {
    return g.units.filter(function (u) { return u.alive && u.side === side; }).length;
  }
  function totalHp(g, side) {
    return g.units.reduce(function (s, u) {
      return s + (u.alive && u.side === side ? u.hp : 0);
    }, 0);
  }

  var api = {
    W: W, H: H, MAP: MAP, TERRAIN: TERRAIN, CLASSES: CLASSES,
    createGame: createGame, terrainAt: terrainAt, terrainChar: terrainChar,
    unitById: unitById, unitAt: unitAt, dist: dist, reachable: reachable,
    inRange: inRange, attackTargets: attackTargets, healTargets: healTargets,
    forecast: forecast, applyMove: applyMove, applyAttack: applyAttack,
    applyHeal: applyHeal, waitUnit: waitUnit, enemyTurn: enemyTurn,
    checkWinner: checkWinner, aliveCount: aliveCount, totalHp: totalHp
  };
  root.Tactics = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
