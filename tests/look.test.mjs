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

test('the glasses are always on: two rims and a bridge, one rim from the side, and a temple to each ear', () => {
  for (const [view, rims, temples] of [['front', 2, 2], ['three_quarter', 2, 1], ['side', 1, 1]]) {
    const svg = draw({ view });
    assert.equal(count(svg, /data-part="glasses\d"/g), rims, `${view} rims`);
    assert.equal(count(svg, /data-part="glasses_bridge"/g), rims - 1, `${view} bridge`);
    assert.equal(count(svg, /data-part="glasses_temple\d"/g), temples, `${view} temples`);
    assert.equal(draw({ view, outfit: 'glasses' }), svg, `${view}: the glasses outfit draws the same as none`);
  }
});

test('two ears from the front, one in the other views, and a nose in every view', () => {
  for (const [view, ears] of [['front', 2], ['three_quarter', 1], ['side', 1]]) {
    const svg = draw({ view });
    assert.equal(count(svg, /data-part="ear\d"/g), ears, view);
    assert.equal(count(svg, /data-part="nose"/g), 1, view);
  }
});

test('the head is a paper-filled ring, with the 呆毛 between the fill and the ring and the face on top', () => {
  for (const style of ['paper', 'chalkboard']) {
    const svg = draw({ style });
    assert.match(svg, new RegExp(`data-part="head_fill" d="[^"]+" fill="${resolveStyle(style).palette.paper}"`), style);
    const order = ['data-part="head_fill"', 'data-part="ahoge"', 'data-part="head"', '<g data-face='].map((key) => svg.indexOf(key));
    assert.ok(order.every((at, i) => at >= 0 && (i === 0 || order[i - 1] < at)), `${style}: ${order}`);
  }
});

test('every expression draws three 呆毛 strands as three subpaths of one path, and the five shapes all differ', () => {
  for (const expr of Object.keys(manifest.expressions)) {
    const paths = [...draw({ expr }).matchAll(/data-part="ahoge" d="([^"]+)"/g)];
    assert.equal(paths.length, 1, expr);
    assert.equal(count(paths[0][1], /M/g), 3, expr);
  }
  const shapes = Object.keys(manifest.ahoge.shapes);
  assert.equal(shapes.length, 5);
  const exprOf = (shape) => Object.keys(manifest.ahoge.by_expr).find((e) => manifest.ahoge.by_expr[e] === shape);
  for (let i = 0; i < shapes.length; i += 1) {
    assert.equal(manifest.ahoge.shapes[shapes[i]].length, 3, shapes[i]);
    for (let j = i + 1; j < shapes.length; j += 1) {
      assert.notDeepEqual(ahogePoints(manifest, { expr: exprOf(shapes[i]) }), ahogePoints(manifest, { expr: exprOf(shapes[j]) }), `${shapes[i]} vs ${shapes[j]}`);
    }
  }
});

test('the layout keeps clear of the highest point of the three strands', () => {
  const s = evaluateHostAt(manifest, plan([], { startState: { ...START, expr: 'curious' } }), 1);
  const fk = forwardKinematics(manifest, s.angles, { view: s.view, facing: s.facing, x: s.x, ground: s.ground, lift: s.lift, seatY: s.seatY });
  const top = Math.min(...ahogePoints(manifest, { expr: 'curious', ...s.ahoge }).flat().map(([, v]) => v));
  assert.ok(top < -1.6, `the question strand is the highest: ${top}`);
  assert.ok(Math.abs(s.bodyBbox.y - (fk.points.head_center[1] + top * fk.R)) < 1e-9, `bodyBbox.y ${s.bodyBbox.y}`);
});

test('the tie is red #e8533a in paper, chalkboard and blueprint', () => {
  assert.equal(manifest.ink.tie, '#e8533a');
  for (const style of ['paper', 'chalkboard', 'blueprint']) {
    const svg = draw({ style });
    for (const piece of ['tie_knot', 'tie_blade']) assert.match(svg, new RegExp(`data-part="${piece}_fill" d="[^"]+" fill="#e8533a"`), `${style} ${piece}`);
  }
});

test('the tie hangs straight standing still, swings on a walk and settles within 1 degree a second after stopping', () => {
  assert.equal(evaluateHostAt(manifest, plan([]), 1).tieAngle, 0);
  // A walk that ends after 3 s, so a cap on the simulated time would leave the tie swung.
  const el = [{ index: 0, label: '目标', bbox: { x: 1258, y: 64, w: 566, h: 368 } }];
  const walk = plan([{ sentence: 0, do: 'move', target: 0, timeMs: 1000 }], { elements: el });
  const xs = [];
  for (let t = 0; t <= 8; t += 0.05) xs.push([t, evaluateHostAt(manifest, walk, t).x]);
  const end = xs.find(([t, x]) => t > 1.2 && x === xs.at(-1)[1])[0];
  assert.ok(end > 3, `the walk ends at ${end} s`);
  assert.ok(Math.abs(evaluateHostAt(manifest, walk, (1 + end) / 2).tieAngle) > 1, 'walking swings the tie');
  assert.ok(Math.abs(evaluateHostAt(manifest, walk, end + 1).tieAngle) <= 1, 'a second after stopping it hangs straight');
});

test('the magnifier has a clear lens with two glints at its upper left whichever way the hand turns, a thick rim, a collar and a handle', () => {
  const angles = new Set();
  for (const extra of [{ gesture: 'idle' }, { gesture: 'present' }, { gesture: 'lean_in' }, { gesture: 'lean_in', facing: -1 }]) {
    const svg = draw({ prop: 'magnifier', ...extra });
    const angle = Number(svg.match(/<g data-prop="magnifier" transform="translate\([^)]*\) rotate\((-?[\d.]+)\)/)[1]);
    angles.add(Math.round(angle));
    const lens = svg.match(/<circle data-part="lens" cx="(-?[\d.]+)" cy="0" r="(-?[\d.]+)" fill="#ffffff" fill-opacity="0.6"\/>/);
    assert.ok(lens, `${extra.gesture} lens`);
    assert.ok(Math.abs(Number(lens[2]) - 0.052 * manifest.height_px) < 0.01, 'lens radius 0.052 H');
    for (const part of ['lens_rim', 'handle']) assert.match(svg, new RegExp(`data-part="${part}" d=`), part);
    assert.match(svg, /<rect data-part="collar" /);
    // Each glint starts up and to the left of the lens centre on screen, whatever the hand's angle.
    for (const part of ['lens_glint0', 'lens_glint1']) {
      const [x, y] = svg.match(new RegExp(`data-part="${part}" d="M(-?[\\d.]+) (-?[\\d.]+)`)).slice(1).map(Number);
      const [dx, dy, a] = [x - Number(lens[1]), y, (angle * Math.PI) / 180];
      const [sx, sy] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
      assert.ok(sx < 0 && sy < 0, `${extra.gesture} facing ${extra.facing ?? 1} ${part} at (${sx.toFixed(1)}, ${sy.toFixed(1)})`);
    }
  }
  assert.ok(angles.size >= 3, `the hand turned: ${[...angles]}`);
});

test('the apron is 0.032 H wide at the top and 0.07 H at the bottom, inside the new body', () => {
  assert.deepEqual(manifest.outfits.apron.width, [0.032, 0.07]);
});

test('profile, both READMEs, the site intro, the three references and the example pack describe the new look', () => {
  const read = (file) => readFileSync(join(import.meta.dirname, '..', file), 'utf8');
  const profile = JSON.parse(read('skills/topic-to-video/assets/host/profile.json'));
  for (const [name, zh] of [['style_lock', profile.style_lock.join('；')], ['prompt_lock.zh', profile.prompt_lock.zh]]) {
    for (const word of ['马克笔线', '圆眼镜', '耳朵', '鼻子', '宽笑嘴', '三根呆毛', '红领带']) assert.ok(zh.includes(word), `${name}: ${word}`);
    for (const word of ['围巾', '没有耳朵', '空心圆头', '粗细变化']) assert.ok(!zh.includes(word), `${name}: ${word}`);
  }
  const en = profile.prompt_lock.en;
  for (const word of ['round glasses', 'ears', 'a small hooked nose', 'a wide smile', 'three cowlick strands', 'a red tie']) assert.ok(en.includes(word), word);
  for (const word of ['scarf', 'no ears', 'pressure variation', 'hollow']) assert.ok(!en.includes(word), word);
  const ref = (name) => read(`skills/topic-to-video/references/${name}`);
  const docs = {
    'README.md': read('README.md'),
    'site intro': read('site/index.html').match(/<p class="lead">原创手绘火柴人[^<]*<\/p>/)?.[0] ?? '',
    'storyboard.md': ref('storyboard.md'),
    'world.md': ref('world.md'),
    'prompt-pack.md': ref('prompt-pack.md'),
    '提示词包.md': read('examples/cache-speed/提示词包.md'),
  };
  for (const [name, text] of Object.entries(docs)) {
    for (const word of ['圆眼镜', '红领带', '三根呆毛']) assert.ok(text.includes(word), `${name}: ${word}`);
    assert.ok(!text.includes('围巾'), `${name} still names the scarf`);
  }
  const readmeEn = read('README.en.md');
  for (const word of ['round glasses', 'a red tie', 'three cowlick strands']) assert.ok(readmeEn.includes(word), word);
  assert.ok(!readmeEn.includes('scarf'));
});

test('arm and leg roots slide between the body edges as the elbow or knee crosses the middle, with no one-frame jump', () => {
  const idle = manifest.poses.idle.angles;
  const start = (svg, part) => svg.match(new RegExp(`data-part="${part}" d="M(-?[\\d.]+) (-?[\\d.]+)`)).slice(1).map(Number);
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const view of VIEWS) {
    for (const [joint, part, tip, from, to] of [['r_shoulder', 'r_upper_arm', 'r_forearm', -80, 80], ['r_hip', 'r_leg', null, -40, 40]]) {
      let prev = null;
      for (let a = from; a <= to; a += 1) {
        const svg = draw({ view, angles: { ...idle, [joint]: a } });
        const now = { root: start(svg, part), tip: tip ? start(svg, tip) : null };
        // One degree moves the elbow about 1.2 px; the root may move as much again plus the pen's wobble, never 10–30 px.
        if (prev) assert.ok(gap(now.root, prev.root) <= (tip ? gap(now.tip, prev.tip) : 0) + 3, `${view} ${joint} ${a}°: root moved ${gap(now.root, prev.root).toFixed(1)} px`);
        prev = now;
      }
    }
  }
});
