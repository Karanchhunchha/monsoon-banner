// Monsoon Banner — dossier entrypoint (Node 22+).
// Writes out/dossier.json describing the game and its screenshots.
// Run: node main.ts   (MAKEFUN_OUTPUT_DIR overrides the output folder)
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('.', import.meta.url).pathname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR || join(root, 'out');
mkdirSync(outDir, { recursive: true });

const shotsDir = join(root, 'screenshots');
const screenshots = readdirSync(shotsDir)
  .filter((f) => f.endsWith('.png'))
  .sort()
  .map((f) => ({
    file: 'screenshots/' + f,
    bytes: statSync(join(shotsDir, f)).size,
    base64: readFileSync(join(shotsDir, f)).toString('base64'),
  }));

const dossier = {
  title: 'Monsoon Banner — Tactics of the Flooded Ford',
  author: 'Karan Chhunchha',
  genre: 'turn-based tactics',
  summary:
    'Command five defenders on an 8x6 flooded-ford battlefield. ' +
    'Terrain (forest, hill, river, bridge, banner fort) changes movement cost, ' +
    'defense and avoid. Five classes — spearman, archer, cavalry, storm mage, ' +
    'healer — fight five raiders driven by an expected-value AI. ' +
    'Win by routing the raiders or seizing the Banner Fort.',
  howToPlay: [
    'Click a blue unit: yellow tiles are movement range, red rings are attack targets.',
    'Hover a red-ringed enemy to see the damage/hit forecast and counterattack.',
    'Tara the healer restores 9 HP to an adjacent wounded ally (green ring).',
    'End Turn hands over to the raider AI. Arrow keys + Enter also work; E ends turn.',
  ],
  features: [
    'Dijkstra movement over terrain costs; enemies block, allies can be passed',
    'Deterministic seeded combat with hit rolls, counters and terrain avoid',
    'Enemy AI: expected damage, focus-fire on healer/mage, finish wounded, avoid suicidal counters and threatened tiles, fort guard, wounded retreat',
    'Danger-zone overlay from real movement+range threat map, hover path preview',
    'Story/Normal/Hard difficulty, undo-move, S/A/B/C/D victory grade',
    'Battle log, HP bars, score cards, victory/defeat overlay, optional sound, CSS monsoon rain',
    'Hardened: CSP, escaped rendering, phase/side-validated actions, loopback-only allowlisted static server',
    'Fully offline static files, zero network requests',
  ],
  entry: 'game/index.html',
  logic: 'game/logic.js',
  tests: 'tests/test_logic.js (21 tests, node tests/test_logic.js)',
  screenshots,
};

writeFileSync(join(outDir, 'dossier.json'), JSON.stringify(dossier, null, 2));
console.log('dossier written:', join(outDir, 'dossier.json'),
  '(' + screenshots.length + ' screenshots)');
