import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ahogePoints, drawHost, forwardKinematics, VIEWS } from '../skills/topic-to-video/scripts/lib/rig.mjs';
import { evaluateHostAt } from '../skills/topic-to-video/scripts/lib/motion.mjs';
import { resolveStyle } from '../skills/topic-to-video/scripts/lib/world.mjs';

// 小青新形象设计 (X): round glasses, ears and a nose, three 呆毛 strands, a two-line body and a red tie.
const manifest = JSON.parse(readFileSync(join(import.meta.dirname, '../skills/topic-to-video/assets/host/manifest.json'), 'utf8'));
const draw = (state) => drawHost(manifest, { gesture: 'idle', expr: 'explaining', x: 400, ground: 930, seed: 'sh01', ...state });
const count = (svg, re) => (svg.match(re) ?? []).length;
const START = { x: 320, view: 'three_quarter', facing: 1, gesture: 'idle', expr: 'explaining', prop: 'none' };
const plan = (cues, extra = {}) => ({
  seed: 'sh07', durationSec: 8, startState: START, cues, elements: [],
  sentences: [{ index: 0, startMs: 0, endMs: 7800, text: '讲一句。' }], ...extra,
});

test('the body is two edge lines, a hem and a paper fill, drawn over both legs', () => {
  for (const view of VIEWS) {
    for (const style of ['paper', 'chalkboard']) {
      const svg = draw({ view, style });
      for (const part of ['torso_edge0', 'torso_edge1', 'torso_hem']) assert.match(svg, new RegExp(`data-part="${part}" d=`), `${view} ${part}`);
      assert.match(svg, new RegExp(`data-part="torso_fill" d="[^"]+" fill="${resolveStyle(style).palette.paper}"`), `${view} ${style} fill`);
      for (const s of ['l', 'r']) assert.ok(svg.indexOf(`data-limb="${s}_leg"`) < svg.indexOf('data-part="torso"'), `${view} ${s}_leg under the torso`);
    }
  }
});

test('rig_version is 4, so shots cached with the old look are drawn again', () => {
  assert.equal(manifest.rig_version, 4);
});
