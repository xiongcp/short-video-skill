# X 小青新形象实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 小青照 owner 的参考图换新形象：常戴大圆眼镜，有耳朵、小钩鼻子和宽笑嘴，头顶三根呆毛，身子画成两条线、系红领带，线条是均匀的马克笔线，放大镜重画；旧项目的 JSON 不用改，动作、表情、道具、服装和 cue 的写法都不变。

**Architecture:** 原地改造 `rig.mjs`、`motion.mjs` 和 `manifest.json`（设计 X9），不另写一套画法。身子从一根脊柱线改成平滑中线两侧的两条边线、一道下摆和纸色填充，手臂从边线伸出，腿从下摆里伸出；`face()` 常画眼镜、耳朵和鼻子，五官位置都写进 `manifest.views` 和新增的 `manifest.face`；`ahogePoints` 返回三根；`tieShape`、`simulateTieSpring` 取代围巾的两个函数。代码改完后重写 L0 文字和文档，用 `npm run export-host` 重画参考图、速查图和首页人物，重录金样，再用现成配音重渲官网演示视频。

**Tech Stack:** Node ≥ 22（ESM，`node --test`）；运行时依赖仍只有 `@resvg/resvg-js`；ffmpeg（演示视频转码和截图）。

**Spec:** [小青新形象设计](小青新形象设计.md)（owner 2026-11-28 审阅通过）

## Global Constraints

- skill 目录不加文件，仍是 41/45 个、5 MB 以内；`SKILL.md` 不改；每份 reference 不超过 250 行、10 KB。`storyboard.md` 现在 10233 字节，`world.md` 10170 字节，Task 6 的措辞已按这点余量写好，不要再加字。运行时 npm 依赖仍只有 `@resvg/resvg-js`。
- `assets/host/` 在 1.2 MB 以内，`host-ref.png` 在 300 KB 以内；`site/assets/demo.mp4` 在 8 MB 以内，`demo-poster.jpg` 在 200 KB 以内，`og.png` 是 1200×630。
- `project.json` 不改 schema，`version` 仍为 1，服装的枚举值不变：`glasses` 仍有效，画出来和不设一样；旧项目照常渲染。
- 数值照抄设计：头长 0.26，大腿 0.218，小腿 0.212，R = 0.13 H；`ink.width` [0.016, 0.016]，`ink.lines.face` [0.012, 0.012]，`ink.lines.tie` [0.012, 0.012]，`ink.wobble` 0.0024；领带 `#e8533a`；附录 A 的坐标逐个照抄。下面“原型里定下的取舍”列出的几处例外以本计划为准。
- 不调用付费服务，不重新配音，不发任何外部请求；`rights.json` 的 `usage` 不动。
- 在 `lite/xiaoqing-look` 分支上做，每个任务先写失败测试、看着它失败，再写最小实现；不 push、不合并，除非 owner 说。不提交 `a-share-rally/` 和 `out/`。
- Task 1–5 改画面，但参考图、速查图、首页人物和金样要到 Task 7 才重新生成，所以 Task 1–6 期间下面 4 个测试一直失败，其余测试必须全部通过：
  - `tests/golden.test.mjs`：`16:9 frames and ASS stay identical to the recorded golden hashes (竖屏设计 §8.1)`
  - `tests/host-rig.test.mjs`：`host-ref.png matches manifest.json and was drawn from the current rig`
  - `tests/site.test.mjs`：`the host cheatsheet was drawn from the current rig and names every gesture, expression, prop and outfit`
  - `tests/site.test.mjs`：`the hero host is the inline SVG the export tool draws`
- 向 owner 汇报用中文。

## Review Focus

1. 一段走到 3 秒以后才停的路，以及往左走：领带都要往身后摆，停下 1 秒内回到 1° 以内。旧围巾在 3 秒后冻结（`Math.min(t, 3)`），往左走还会往前飘。→ Task 4 的 `the tie hangs straight standing still…` 和 `tie spring … swings back whichever way the host walks`。
2. 旧项目里写了 `"outfit": "glasses"`：三个视角画出来都和不设一模一样，不多画一副。→ Task 2 的 `the glasses are always on…`。
3. 深色画风（`chalkboard`、`blueprint`）：头和身子填深色纸色、墨线变浅，领带仍是红色。→ Task 1 的身子测试和 Task 2 的头测试都在 `paper` 和 `chalkboard` 下检查纸色；Task 4 的领带测试检查三种画风。
4. 面朝左、换手势时的放大镜：反光始终在镜片左上方。→ Task 5 的放大镜测试，四种手和朝向的组合。
5. 换成好奇表情（问号那根最高）时，排版避让用的头顶最高点要取三根里最高的那一点。→ Task 3 的 `the layout keeps clear of the highest point of the three strands`。

## 原型里定下的取舍

写计划前，整套改动在一个临时 checkout 里做过一遍：`npm test` 690 个测试全部通过，重录的金样里 5 个案例的字幕哈希都没变，演示视频用现成配音重渲是 66.85 秒、压缩后 5.8 MB。下面这些地方和设计的字面写法不同，原因如下，执行时照本计划做：

| # | 设计原文 | 本计划 | 原因 |
| --- | --- | --- | --- |
| 1 | §4.2 所有姿态的角度不变 | `cheer` 的 `r_shoulder` 116 → 112，`lean_in` 的 `l_shoulder` 128 → 124 | 头变大、肩变低后，这两个姿态举起的肘离头心只有 1.151 R 和 1.156 R，现有测试 `clear silhouette: raised arms pass beside the head…` 要求至少 1.2 R；改后是 1.229 R 和 1.234 R |
| 2 | — | `hold_up` 把物件举到头顶上方 14 像素（原来 24） | 肩低了 0.025 H，原来的目标点离肩 144 像素，手臂只有 140 像素长、肩关节最多转到 170°，够不着；14 像素时 `interaction` 测试 6d 的 2 像素误差照旧成立 |
| 3 | §4.1 没写腿的平滑 | 腿平滑 3 遍（原来 2 遍） | 腿变短又从胯点伸出后，坐姿的膝弯折角 45.09°，超过 `knees and … rounded corners of at most 45 degrees` 的上限；3 遍后最大 31.68° |
| 4 | §4.6 反光宽 0.006 H | 反光宽 0.0075 H（`ink.lines.fine[0]`） | 0.006 H 在 540p 只有 1.2 像素，低于 `at 540p scale (H = 200), no rendered ink stroke or outline is thinner than 1.5 px` 的下限 |
| 5 | §5.2 每个镜头从静止开始；目标摆角 = 水平速度 × 0.08 | 从 `t` 往前 2 秒（不早于镜头开头）由静止算起；速度取绝对值 | 旧代码只算到 3 秒，过了 3 秒的走路领带会停在半空；带符号的速度让往左走的领带往前飘。刚度 120、阻尼 14 的弹簧约 0.6 秒就停稳，从 2 秒前算起和从镜头开头算起的差别小于 0.1%，计算量也固定 |
| 6 | — | `persona` 测试里“弯 20° 后梢往前”的阈值 0.3 R → 0.15 R | 新呆毛每根只有 0.4–0.7 R 长（旧的约 1.5 R），弯 20° 梢只移动 0.15–0.25 R |
| 7 | §4.1 手臂从边线约 72% 处伸出 | 取平滑后中线第 `Math.round(16 × 0.72)` = 12 个点（共 16 个点） | 与 owner 确认过的草图（方向 C）一致 |
| 8 | §3.5 其余嘴形横向放大 1.3 倍 | `o` 和 `gasp` 两个椭圆的横半径也乘 `views.*.mouth.width` | 它们不经过 `m()`，不另外乘就不会放大 |
| 9 | §3.1 画的顺序：纸色的头 → 呆毛 → 头圈 → 五官 | 戴帽子时，帽子和呆毛整组画在五官之后 | 帽子要盖住头顶的头圈；不戴帽子时照设计的顺序 |
| 10 | §7.2 用 `out/demo-cache-speed` 的配音 | 用 `out/demo-site-cache-speed` | `out/demo-cache-speed` 是更早的 100 秒版本；官网现在这版 66.85 秒演示视频的源项目已复制到 `out/demo-site-cache-speed`（git 不跟踪）。设计文档的这一行随本计划一起改正 |
| 11 | §7.3 `storyboard.md` 写明 `glasses` 已常戴、不用设；`world.md` 加一句「小青常戴眼镜，不用设 `glasses`」 | `storyboard.md` 去掉“手绘墨线”和“，缺省不穿”两处，腾出字节；`world.md` 把这句放进第 25 行的括号里，不另起一段 | 两份文件离 10 KB 只剩 7 字节和 70 字节；“缺省不穿”已包含在“用户要求时才写”里 |

---

## 文件地图

| 文件 | 动作 | 职责 | 任务 |
| --- | --- | --- | --- |
| `skills/topic-to-video/assets/host/manifest.json` | Modify | 关节长度、`rig_version`、线宽、`body`、`body_width`（Task 1）；五官位置、`face`、`outfits.glasses`（Task 2）；三根呆毛（Task 3）；`tie`、`ink.tie`、`ink.lines.tie`（Task 4）；围裙宽度（Task 5）；`ref`（Task 7 由导出工具写入） | 1–5、7 |
| `skills/topic-to-video/scripts/lib/rig.mjs` | Modify | 身子、手臂、腿和层次（Task 1）；`face()`、头（Task 2）；`ahogePoints`、呆毛画法（Task 3）；`tieShape` 与领带（Task 4）；放大镜（Task 5） | 1–5 |
| `skills/topic-to-video/scripts/lib/motion.mjs` | Modify | `hold_up` 目标点（Task 1）；`topV`（Task 3）；`simulateTieSpring`、`tieAngle`（Task 4） | 1、3、4 |
| `tests/look.test.mjs` | Create | 新形象的全部新测试，每个任务往里加 | 1–6 |
| `tests/rig.test.mjs`、`host-rig.test.mjs`、`interaction.test.mjs`、`persona.test.mjs`、`motion.test.mjs`、`stage.test.mjs`、`scene-encode.test.mjs`、`review-host.test.mjs`、`references.test.mjs` | Modify | 跟着外形改的旧测试（设计 §9.2） | 1–7 |
| `tools/review-host.mjs` | Modify | 剪影图把领带也涂黑，注释改成领带 | 4 |
| `skills/topic-to-video/assets/host/profile.json`、`rights.json` | Modify | L0 锁定词；版权记录的 `source`、`author`、`note` | 6 |
| `skills/topic-to-video/references/storyboard.md`、`world.md`、`prompt-pack.md` | Modify | 小青介绍、服装说明、禁止项 | 6 |
| `README.md`、`README.en.md`、`site/index.html`（介绍段）、`examples/cache-speed/提示词包.md` | Modify | 描写旧外形的文字 | 6 |
| `tools/export-host.mjs` | Modify | 参考图里拿放大镜凑近看；速查图把 `glasses` 标成常戴 | 7 |
| `skills/topic-to-video/assets/host/host-ref.png`、`site/assets/host-cheatsheet.png`、`site/index.html`（首页人物）、`tests/fixtures/golden-16x9.json` | 重新生成 | 导出工具和 `UPDATE_GOLDEN=1` 写入 | 7 |
| `site/assets/demo.mp4`、`demo-poster.jpg`、`og.png` | 重新生成 | 用现成配音重渲演示视频 | 8 |
| `CHANGELOG.md`、`AGENTS.md`、`docs/lite/火柴人主持人设计.md`、`docs/lite/小青人设设计.md`、`docs/lite/小青新形象设计.md` | Modify | v1.2.0、设计链接、旧设计的提示句、状态行 | 9 |

---

### Task 1: 身子、身高和线条

**Files:**
- Create: `tests/look.test.mjs`
- Modify: `skills/topic-to-video/assets/host/manifest.json`
- Modify: `skills/topic-to-video/scripts/lib/rig.mjs`（import、`scarfShape` 和 `apronShape` 的宽度键、`drawHost` 的 `ctx`、手臂/腿/身子、层次）
- Modify: `skills/topic-to-video/scripts/lib/motion.mjs`（`applyInteractionIK` 的 `hold_up`）
- Test: `tests/rig.test.mjs`、`tests/host-rig.test.mjs`、`tests/interaction.test.mjs`

**Interfaces:**
- Consumes: `chaikin(points, iterations)`（`ink.mjs`，每遍点数翻倍、端点不动）；`resolveStyle(style ?? theme).palette.paper`（`world.mjs`，`drawHost` 里已有 `resolvedStyle`）
- Produces:
  - `manifest.body = { top: 0.036, bottom: 0.068, hem: 0.024, hip: 0.026, shoulder: 0.72 }`（单位 H，`shoulder` 是比例）
  - `manifest.views.<view>.body_width`（1 / 0.8 / 0.55，原 `scarf_width` 改名）
  - `drawHost` 内部的 `ctx.paper`（当前画风的纸色，Task 2 的头也用它）
  - SVG：`<g data-part="torso">` 里依次是 `torso_fill`、`torso_edge0`、`torso_edge1`、`torso_hem`；`data-part="spine"` 不再出现
  - `tests/look.test.mjs` 的公共部分：`manifest`、`draw(state)`、`count(svg, re)`、`START`、`plan(cues, extra)`，后面的任务往这个文件里追加测试

- [ ] **Step 1: 写失败测试**

新建 `tests/look.test.mjs`：

```js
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
```

`tests/rig.test.mjs` 改三处：

1. 站立测试的标题和肩高（设计 §4.2：腿短了 0.025 H，肩跟着低）：

```js
test('standing straight, the host is H tall with shoulders at 0.70 H and soles on the ground', () => {
```

```js
  assert.ok(Math.abs(points.l_ankle[1] - points.neck_base[1] - 0.7 * H) < 1e-9);
```

（分别替换 `test('standing straight, the host is H tall with shoulders at 0.725 H and soles on the ground', () => {` 和 `  assert.ok(Math.abs(points.l_ankle[1] - points.neck_base[1] - 0.725 * H) < 1e-9);`；同一测试里“H tall”那一行不动，它就是设计 §9.1 的“身高”检查：头顶和现在完全一样高。）

2. 层次测试整条换成（设计 §4.9）：

```js
test('both legs and the far arm are drawn behind the torso and the near arm in front; in the front view both arms are in front', () => {
  const at = (svg, keys) => keys.map((k) => svg.indexOf(k));
  const sorted = (xs) => xs.every((x, i) => x >= 0 && (i === 0 || xs[i - 1] < x));
  assert.ok(sorted(at(draw({ view: 'three_quarter' }), ['data-limb="r_arm"', 'data-limb="r_leg"', 'data-limb="l_leg"', 'data-part="torso"', 'data-limb="l_arm"'])));
  assert.ok(sorted(at(draw({ view: 'front' }), ['data-limb="r_leg"', 'data-limb="l_leg"', 'data-part="torso"', 'data-limb="r_arm"', 'data-limb="l_arm"'])));
});
```

（替换 `far limbs are drawn behind the torso and near limbs in front…` 那条测试的全部 5 行。）

3. 圆角测试的标题和检查的部件：

```js
test('knees and the torso edges have rounded corners of at most 45 degrees in every pose', () => {
```

```js
    for (const part of ['l_leg', 'r_leg', 'torso_edge0', 'torso_edge1']) {
```

（分别替换 `test('knees and spine have rounded corners of at most 45 degrees in every pose', () => {` 和 `    for (const part of ['l_leg', 'r_leg', 'spine']) {`。）

`tests/host-rig.test.mjs`：

```js
  assert.ok(Math.abs(len('l_hip', 'l_knee', 'waist', 'chest') - 0.7) < 1e-9, 'shoulder height');
```

（替换 `- 0.725) < 1e-9, 'shoulder height');` 那一行。）

`tests/interaction.test.mjs` 测试 6 的 6d 段（取舍 #2）：

```js
  // 6d. hold_up (1.5s): both arms overhead to [x, headTop - 14] within <= 2px, then returns after 1.5s
```

```js
  const overheadTarget = [holdPeak.x, holdFk.points.head_center[1] - holdFk.R - 14];
```

（分别替换 `// 6d. hold_up (1.5s): both arms overhead to [x, headTop - 24] …` 和 `const overheadTarget = [… - holdFk.R - 24];` 两行。）

- [ ] **Step 2: 跑测试确认失败**

Run: `node --test tests/look.test.mjs tests/rig.test.mjs tests/host-rig.test.mjs tests/interaction.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: FAIL。不通过的是 `the body is two edge lines…`（找不到 `torso_edge0`）、`rig_version is 4…`（是 3）、`standing straight…0.70 H…`、`both legs and the far arm…`、`knees and the torso edges…`、`manifest has the 17 joints…`（肩高 0.725）和 `6. all 8 stage interactions…`（`hold_up` 的手差约 10 像素）。

- [ ] **Step 3: 改 `manifest.json`**

在仓库根目录运行（每处替换都必须恰好命中一次，否则报错退出、不写文件）：

```bash
node --input-type=module <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'skills/topic-to-video/assets/host/manifest.json';
let text = readFileSync(file, 'utf8');
const swap = (from, to) => {
  if (text.split(from).length !== 2) throw new Error(`not exactly once: ${from}`);
  text = text.replace(from, to);
};
swap('"rig_version": 3,', '"rig_version": 4,');
swap('"ink": {"width": [0.022, 0.03], "lines": {"face": [0.008, 0.011],', '"ink": {"width": [0.016, 0.016], "lines": {"face": [0.012, 0.012],');
swap('"wobble": 0.004,', '"wobble": 0.0024,');
swap('"head": {"parent": "neck", "length": 0.235,', '"head": {"parent": "neck", "length": 0.26,');
swap('"l_hip": {"parent": "pelvis", "length": 0.23,', '"l_hip": {"parent": "pelvis", "length": 0.218,');
swap('"r_hip": {"parent": "pelvis", "length": 0.23,', '"r_hip": {"parent": "pelvis", "length": 0.218,');
swap('"l_knee": {"parent": "l_hip", "length": 0.225,', '"l_knee": {"parent": "l_hip", "length": 0.212,');
swap('"r_knee": {"parent": "r_hip", "length": 0.225,', '"r_knee": {"parent": "r_hip", "length": 0.212,');
swap('"scarf_width": 1}', '"body_width": 1}');
swap('"scarf_width": 0.8}', '"body_width": 0.8}');
swap('"scarf_width": 0.55}', '"body_width": 0.55}');
swap('  },\n  "expressions": {', '  },\n  "body": {"top": 0.036, "bottom": 0.068, "hem": 0.024, "hip": 0.026, "shoulder": 0.72},\n  "expressions": {');
swap('"r_shoulder": 116, "r_elbow": 26,', '"r_shoulder": 112, "r_elbow": 26,');
swap('"l_shoulder": 128, "l_elbow": 57,', '"l_shoulder": 124, "l_elbow": 57,');
JSON.parse(text);
writeFileSync(file, text);
console.log('manifest ok');
EOF
```

Expected: 打印 `manifest ok`。最后两处是取舍 #1（`cheer`、`lean_in`）。

- [ ] **Step 4: 改 `rig.mjs`**

1. import 加上 `chaikin`：

```js
import { chaikin, circlePoints, inkStroke, markerFill, num, pathData, resample } from './ink.mjs';
```

2. `scarfShape` 和 `apronShape` 里的 `scarf_width` 都改成 `body_width`（`scarfShape` 到 Task 4 整个删掉，这里先让它读得到新键）：

```js
  const wide = manifest.views[view].body_width;
```

```js
  const wide = ctx.manifest.views[view].body_width;
```

3. `drawHost` 的 `ctx` 加上纸色。把

```js
    manifest, seed, H, R, ink: bodyInk, accent: manifest.ink.accent, markers: manifest.ink.markers,
```

换成

```js
    manifest, seed, H, R, ink: bodyInk, paper: resolvedStyle.palette.paper, accent: manifest.ink.accent, markers: manifest.ink.markers,
```

4. 从 `  const arm = (s) => {` 起，到 `  const torso = pen(ctx, 'spine', [p.pelvis, p.spine_mid, p.neck_base, p.head_base], ctx.width, ctx.ink, { smooth: 2 });` 为止（包括这一行，共 11 行），换成：

```js
  // The torso: two edge lines off the smoothed spine, wider at the hips, a hem and a paper fill (小青新形象设计 §4.1).
  const spine = chaikin([p.pelvis, p.spine_mid, p.neck_base, p.head_base], 2);
  const b = manifest.body;
  const wide = manifest.views[view].body_width;
  const edge = (sign) => spine.map((pt, i) => {
    const [a, c] = [spine[Math.max(0, i - 1)], spine[Math.min(spine.length - 1, i + 1)]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    const w = (b.bottom + (b.top - b.bottom) * (i / (spine.length - 1))) * H * wide;
    return [pt[0] - (sign * (c[1] - a[1]) * w) / l, pt[1] + (sign * (c[0] - a[0]) * w) / l];
  });
  const edges = [edge(1), edge(-1)];
  const sink = Math.hypot(spine[0][0] - spine[1][0], spine[0][1] - spine[1][1]) || 1;
  const hem = chaikin([edges[0][0], [(edges[0][0][0] + edges[1][0][0]) / 2 + ((spine[0][0] - spine[1][0]) / sink) * b.hem * H,
    (edges[0][0][1] + edges[1][0][1]) / 2 + ((spine[0][1] - spine[1][1]) / sink) * b.hem * H], edges[1][0]], 2);
  const torso = `<g data-part="torso"><path data-part="torso_fill" d="${pathData([...[...edges[0]].reverse(), ...hem.slice(1, -1), ...edges[1]], true)}" fill="${ctx.paper}"/>`
    + `${pen(ctx, 'torso_edge0', edges[0], ctx.width, ctx.ink, { taper: 'none' })}${pen(ctx, 'torso_edge1', edges[1], ctx.width, ctx.ink, { taper: 'none' })}`
    + `${pen(ctx, 'torso_hem', hem, ctx.width, ctx.ink, { taper: 'none' })}</g>`;
  // An arm leaves the edge on its elbow's side, part way up; a leg leaves the hem on its knee's side of the pelvis.
  const sideOf = (s, joint, from) => {
    const dx = p[`${s}_${joint}`][0] - from[0];
    return Math.abs(dx) > 0.01 * H ? Math.sign(dx) : (s === ACTING ? facing : -facing);
  };
  const top = Math.round(spine.length * b.shoulder);
  const shoulders = [edges[0][top], edges[1][top]].sort((u, v) => u[0] - v[0]);
  const arm = (s) => {
    const holds = prop && propTransform(manifest, fk, prop).side === s ? heldProp(ctx, fk, prop) : '';
    const shoulder = shoulders[sideOf(s, 'elbow', p.neck_base) > 0 ? 1 : 0];
    return `<g data-limb="${s}_arm">${pen(ctx, `${s}_upper_arm`, [shoulder, p[`${s}_elbow`]], ctx.width, ctx.ink, { taper: 'none' })}<g data-joint="${s}_elbow" ${origin(p[`${s}_elbow`])}>`
      + `${pen(ctx, `${s}_forearm`, [p[`${s}_elbow`], p[`${s}_wrist`]], ctx.width, ctx.ink, { taper: 'none' })}${drawHand(s)}${holds}</g></g>`;
  };
  const leg = (s) => {
    const foot = mid(p[`${s}_ankle`], p[`${s}_toe`]);
    const scale = manifest.views[view].foot_scale;
    const off = sideOf(s, 'knee', p.pelvis) * b.hip * H * wide;
    const hip = [p.pelvis[0] + off, p.pelvis[1]];
    const knee = [p[`${s}_knee`][0] + off / 2, p[`${s}_knee`][1]];
    return `<g data-limb="${s}_leg">${pen(ctx, `${s}_leg`, [hip, knee, p[`${s}_ankle`]], ctx.width, ctx.ink, { smooth: 3, taper: 'none' })}${ellipse(foot[0], foot[1], fw * scale, fh, dirs[`${s}_foot`], ctx.ink)}</g>`;
  };
```

腿的 `smooth: 3` 是取舍 #3，取第 12 个点做肩是取舍 #7。`ACTING`、`mid`、`origin`、`ellipse`、`fw`、`fh`、`drawHand` 都是 `rig.mjs` 里已有的名字。

5. 层次。把文件末尾的

```js
  // Far limbs behind the torso, near limbs in front; in the front view every limb is in front.
  // Mirroring keeps the left limbs on the near side whichever way the host faces.
  const body = view === 'front'
    ? [tails, torso, leg('r'), leg('l'), apron, scarf, head, arm('r'), arm('l')]
    : [arm('r'), leg('r'), tails, torso, leg('l'), apron, scarf, head, arm('l')];
```

换成

```js
  // Both legs go under the hem; the far arm is behind the body and the near arm in front, and in the front view both
  // arms are in front. Mirroring keeps the left limbs on the near side whichever way the host faces.
  const body = view === 'front'
    ? [leg('r'), leg('l'), tails, torso, apron, scarf, head, arm('r'), arm('l')]
    : [arm('r'), leg('r'), leg('l'), tails, torso, apron, scarf, head, arm('l')];
```

围巾的飘带 `tails` 和领圈 `scarf` 留到 Task 4 换成领带；这一步之后的小青是两条线的身子系着旧围巾，这是预期的中间状态。

- [ ] **Step 5: 改 `motion.mjs` 的 `hold_up`（取舍 #2）**

把

```js
    const overhead = [x, fkHead.points.head_center[1] - fkHead.R - 24];
```

换成

```js
    // 14 px over the head: the arms are 0.35 H long and the shoulder joint stops at 170°.
    const overhead = [x, fkHead.points.head_center[1] - fkHead.R - 14];
```

- [ ] **Step 6: 跑测试确认通过**

Run: `node --test tests/look.test.mjs tests/rig.test.mjs tests/host-rig.test.mjs tests/interaction.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: 只剩 `host-ref.png matches manifest.json and was drawn from the current rig` 不通过（Global Constraints 里的已知失败之一），其余 PASS。

- [ ] **Step 7: 跑全部测试**

Run: `npm test 2>&1 | grep -E '^✖|^ℹ (tests|pass|fail)'`
Expected: `fail 4`，就是 Global Constraints 列出的 4 个测试；其余全部通过。

- [ ] **Step 8: 提交**

```bash
git add tests/look.test.mjs tests/rig.test.mjs tests/host-rig.test.mjs tests/interaction.test.mjs skills/topic-to-video/assets/host/manifest.json skills/topic-to-video/scripts/lib/rig.mjs skills/topic-to-video/scripts/lib/motion.mjs
git commit -m "feat(host): draw 小青's body as two lines over the legs, with even marker lines (rig v4)"
```

---

### Task 2: 头和五官：圆眼镜、耳朵、鼻子和宽笑嘴

**Files:**
- Modify: `skills/topic-to-video/assets/host/manifest.json`（`views` 的五官、`face`、`outfits.glasses`）
- Modify: `skills/topic-to-video/scripts/lib/rig.mjs`（`face()`、`drawHost` 里的头）
- Test: `tests/look.test.mjs`、`tests/rig.test.mjs`、`tests/persona.test.mjs`

**Interfaces:**
- Consumes: Task 1 的 `ctx.paper`；R = 0.13 H（Task 1 的头长 0.26）
- Produces:
  - `manifest.face = { rim: 0.27, eye_y: 0.12, brow_y: -0.25, mouth_y: 0.62 }`（单位 R）
  - `manifest.views.<view>` 的 `eyes`、`ears`（折线数组）、`temples`（每根镜腿耳端的 `[u, v]`）、`nose`（折线）、`mouth: { x, width }`；去掉 `face_shift`
  - `manifest.outfits.glasses = {}`
  - `face(base, expr, view, blink, { mouthOpen, mouthWidth, gaze })`：不再收 `outfit`
  - SVG：`<g data-part="glasses">` 里有 `glasses0`（`glasses1`）、`glasses_bridge`、`glasses_temple0`（`glasses_temple1`）；`ear0`（`ear1`）、`nose`、`mouth_tick0`、`mouth_tick1`；头的 `head_fill`；`data-outfit="glasses"` 不再出现

- [ ] **Step 1: 写失败测试**

在 `tests/look.test.mjs` 末尾追加：

```js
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
```

`tests/rig.test.mjs` 的 `face features scale by manifest.figure.face_scale (1.2x)…` 测试里，嘴宽的检查跟着横向放大（设计 §3.5）。把

```js
  assert.ok(Math.abs(span - 0.4 * 1.2 * R) <= 0.05, `grin span ${span} vs ${0.4 * 1.2 * R}`);
```

换成

```js
  const wide = 0.4 * 1.2 * manifest.views.three_quarter.mouth.width * R;
  assert.ok(Math.abs(span - wide) <= 0.05, `grin span ${span} vs ${wide}`);
```

`tests/persona.test.mjs` 的 `each outfit draws, a hat keeps the 呆毛 growing out of its crown…` 测试里，`glasses` 不再画 `data-outfit`，它由 `the glasses are always on…` 把关（设计 §9.2）。把

```js
  for (const outfit of OUTFITS) assert.match(draw({ outfit }), new RegExp(`data-outfit="${outfit}"`), outfit);
```

换成

```js
  for (const outfit of OUTFITS.filter((o) => o !== 'glasses')) assert.match(draw({ outfit }), new RegExp(`data-outfit="${outfit}"`), outfit);
```

- [ ] **Step 2: 跑测试确认失败**

Run: `node --test tests/look.test.mjs tests/rig.test.mjs tests/persona.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: FAIL。不通过的是 `the glasses are always on…`（不设服装时没有镜框）、`two ears from the front…`、`the head is a paper-filled ring…`（没有 `head_fill`）和 `face features scale…`（读不到 `views.three_quarter.mouth`）。`persona` 那一处只是放宽了范围，改前改后都通过。

- [ ] **Step 3: 改 `manifest.json`**

```bash
node --input-type=module <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'skills/topic-to-video/assets/host/manifest.json';
let text = readFileSync(file, 'utf8');
const swap = (from, to) => {
  if (text.split(from).length !== 2) throw new Error(`not exactly once: ${from}`);
  text = text.replace(from, to);
};
swap('"front": {"face_shift": 0, "eyes": [-0.3, 0.3], "foot_scale": 0.75, "body_width": 1}',
  '"front": {"eyes": [-0.34, 0.34], "ears": [[[-0.96, -0.03], [-1.1, -0.02], [-1.16, 0.1], [-1.09, 0.22], [-0.95, 0.23]], [[0.96, -0.03], [1.1, -0.02], [1.16, 0.1], [1.09, 0.22], [0.95, 0.23]]], "temples": [[-0.97, 0.06], [0.97, 0.06]], "nose": [[0, 0.3], [0.07, 0.38], [0.06, 0.47], [-0.03, 0.5]], "mouth": {"x": 0, "width": 1.3}, "foot_scale": 0.75, "body_width": 1}');
swap('"three_quarter": {"face_shift": 0.06, "eyes": [-0.2, 0.2], "foot_scale": 1, "body_width": 0.8}',
  '"three_quarter": {"eyes": [-0.05, 0.6], "ears": [[[-0.96, -0.03], [-1.1, -0.02], [-1.16, 0.1], [-1.09, 0.22], [-0.95, 0.23]]], "temples": [[-0.97, 0.06]], "nose": [[0.26, 0.3], [0.36, 0.38], [0.36, 0.48], [0.27, 0.52]], "mouth": {"x": 0.12, "width": 1.3}, "foot_scale": 1, "body_width": 0.8}');
swap('"side": {"face_shift": 0.065, "eyes": [0.15], "foot_scale": 1, "body_width": 0.55}',
  '"side": {"eyes": [0.58], "ears": [[[-0.05, -0.04], [-0.19, -0.03], [-0.25, 0.1], [-0.18, 0.23], [-0.04, 0.24]]], "temples": [[-0.05, 0.06]], "nose": [[0.97, 0.26], [1.1, 0.37], [0.98, 0.44]], "mouth": {"x": 0.66, "width": 0.75}, "foot_scale": 1, "body_width": 0.55}');
swap('  "body": {', '  "face": {"rim": 0.27, "eye_y": 0.12, "brow_y": -0.25, "mouth_y": 0.62},\n  "body": {');
swap('"glasses": {"rim": 0.26},', '"glasses": {},');
JSON.parse(text);
writeFileSync(file, text);
console.log('manifest ok');
EOF
```

Expected: 打印 `manifest ok`。坐标全部来自设计附录 A.2。

- [ ] **Step 4: 改 `face()`**

1. 函数开头。把从 `// Face features in head units (R = 1), drawn for a host facing right around (0, 0).` 起到 `  const at = (u, w) => [(shift + u) * R, w * R];` 为止的 10 行换成：

```js
// Face features in head units (R = 1), drawn for a host facing right around (0, 0): eyes inside the round glasses,
// ears, a hooked nose, brows and a mouth (小青新形象设计 §3.2–§3.6).
function face(base, expr, view, blink, { mouthOpen = 0, mouthWidth = 0.5, gaze = null } = {}) {
  const ctx = { ...base, wobble: base.wobble * 0.2 }; // small features need a steadier hand
  const e = ctx.manifest.expressions[expr];
  const v = ctx.manifest.views[view];
  const f = ctx.manifest.face;
  const R = ctx.R;
  const fs = ctx.manifest.figure.face_scale ?? 1;
  const line = ctx.lines.face;
  const at = (u, w) => [u * R, w * R];
  const draw = (name, pts, smooth = 0) => pen(ctx, name, pts.map(([u, w]) => at(u, w)), line, ctx.ink, { smooth });
```

2. 眼睛挪进镜框正中：`    const [bx, by] = at(u, -0.02);` 换成 `    const [bx, by] = at(u, f.eye_y);`。眼型的 `switch` 不动。

3. 把从 `  const eyeCenter = at(v.eyes.reduce((s, u) => s + u, 0) / v.eyes.length, -0.02);` 起，到 `if (outfit === 'glasses') {…}` 整块结束的 `  }` 为止，换成：

```js
  const eyeCenter = at(v.eyes.reduce((s, u) => s + u, 0) / v.eyes.length, f.eye_y);
  parts.push(`<g data-face-part="eyes" style="transform-origin:${num(eyeCenter[0])}px ${num(eyeCenter[1])}px">${eyes.join('')}</g>`);
  // The glasses are always on: a rim round each eye, a bridge between two rims and a temple back to each ear.
  const [left, right] = [Math.min(...v.eyes) - f.rim, Math.max(...v.eyes) + f.rim];
  const rims = v.eyes.map((u, i) => pen(ctx, `glasses${i}`, circlePoints(u * R, f.eye_y * R, f.rim * R, { seed: `${ctx.seed}:glasses${i}`, overdraw: 0.15, count: 32 }), line));
  const bridge = v.eyes.length > 1 ? draw('glasses_bridge', [[v.eyes[0] + f.rim, 0.07], [(v.eyes[0] + v.eyes[1]) / 2, 0.02], [v.eyes[1] - f.rim, 0.07]], 1) : '';
  const temples = v.temples.map(([u, w], i) => draw(`glasses_temple${i}`, [[u < 0 ? left : right, 0.08], [u, w]]));
  parts.push(`<g data-part="glasses">${rims.join('')}${bridge}${temples.join('')}</g>`);
  v.ears.forEach((pts, i) => parts.push(draw(`ear${i}`, pts, 2)));
  parts.push(draw('nose', v.nose, 2));
```

4. 眉毛挪到镜框上方、平滑一遍：`    const [cx, cy] = at(u, -0.36 - raise);` 换成 `    const [cx, cy] = at(u, f.brow_y - raise);`；`    parts.push(pen(ctx, `brow${i}`, [end(-1), [cx, cy - 0.025 * fs * R], end(1)], line));` 换成

```js
    parts.push(pen(ctx, `brow${i}`, [end(-1), [cx, cy - 0.025 * fs * R], end(1)], line, ctx.ink, { smooth: 1 }));
```

5. 嘴。把

```js
  const [mx, my] = at(v.eyes.length === 1 ? v.eyes[0] - 0.05 : 0, 0.42);
  const m = (u, w) => [mx + u * fs * R, my + w * fs * R];
  const mouth = {
    smile: () => pen(ctx, 'mouth', [m(-0.17, 0), m(0, 0.07), m(0.17, 0)], line),
```

换成

```js
  const [mx, my] = at(v.mouth.x, f.mouth_y);
  const m = (u, w) => [mx + u * fs * v.mouth.width * R, my + w * fs * R];
  // A short tick at each end of the smile; sign 1 is the left end.
  const tick = ([x, y], sign) => pen(ctx, `mouth_tick${sign > 0 ? 0 : 1}`, [[x - sign * 0.06 * R, y - 0.05 * R], [x + sign * 0.02 * R, y + 0.03 * R]], line);
  const mouth = {
    smile: () => pen(ctx, 'mouth', [m(-0.2, 0), m(0, 0.14), m(0.2, 0)], line, ctx.ink, { smooth: 2 }) + tick(m(-0.2, 0), 1) + tick(m(0.2, 0), -1),
```

再把 `o`、`gasp` 两行换成（取舍 #8）：

```js
    o: () => ellipse(mx, my + 0.03 * fs * R, 0.055 * fs * v.mouth.width * R, 0.065 * fs * R, 0, ctx.ink),
    gasp: () => ellipse(mx, my + 0.05 * fs * R, 0.1 * fs * v.mouth.width * R, 0.15 * fs * R, 0, ctx.ink),
```

其余嘴形（`line`、`grin`、`wave`、`teeth`、`smirk`）和说话的口型代码不动，它们经过 `m()` 或 `mx`、`my`，自动跟着挪位和放大。

- [ ] **Step 5: 改 `drawHost` 里的头**

把

```js
  const head = `<g data-joint="head" ${origin(p.head_base)}>${pen(ctx, 'head', squash(circlePoints(p.head_center[0], p.head_center[1], R, { seed: `${seed}:head-circle` }), p.head_center, dirs.head, k))}`
    + `<g data-face="${expr}" transform="${headFrame}">${face(ctx, expr, view, blink, { mouthOpen, mouthWidth, gaze, outfit })}</g>${hair}</g>`;
```

换成（设计 §3.1；戴帽子的顺序见取舍 #9）：

```js
  // The paper head, the 呆毛, the ring and the face; a hat goes on top, with the 呆毛 out of its crown.
  const ring = squash(circlePoints(p.head_center[0], p.head_center[1], R, { seed: `${seed}:head-circle`, overdraw: 0.15 }), p.head_center, dirs.head, k);
  const head = `<g data-joint="head" ${origin(p.head_base)}><path data-part="head_fill" d="${pathData(ring, true)}" fill="${ctx.paper}"/>${hat ? '' : hair}`
    + `${pen(ctx, 'head', ring, ctx.width, ctx.ink, { taper: 'none' })}<g data-face="${expr}" transform="${headFrame}">${face(ctx, expr, view, blink, { mouthOpen, mouthWidth, gaze })}</g>${hat ? hair : ''}</g>`;
```

- [ ] **Step 6: 跑测试确认通过**

Run: `node --test tests/look.test.mjs tests/rig.test.mjs tests/persona.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: PASS。`persona` 里原有的 `glasses rims never overlap in three_quarter view…` 和 `at 540p the 呆毛, outfits and star eyes stay at least 1.5 px wide` 照旧通过（设计 §3.3：3/4 侧两框不重叠由它把关）。

- [ ] **Step 7: 跑全部测试**

Run: `npm test 2>&1 | grep -E '^✖|^ℹ (tests|pass|fail)'`
Expected: `fail 4`，只有 Global Constraints 列出的 4 个。

- [ ] **Step 8: 提交**

```bash
git add tests/look.test.mjs tests/rig.test.mjs tests/persona.test.mjs skills/topic-to-video/assets/host/manifest.json skills/topic-to-video/scripts/lib/rig.mjs
git commit -m "feat(host): give 小青 round glasses, ears, a hooked nose and a wide smile on a paper-filled head"
```

---

### Task 3: 三根呆毛

**Files:**
- Modify: `skills/topic-to-video/assets/host/manifest.json`（`ahoge.shapes`）
- Modify: `skills/topic-to-video/scripts/lib/rig.mjs`（`ahogePoints`、`drawHost` 里的 `hair`）
- Modify: `skills/topic-to-video/scripts/lib/motion.mjs`（`evaluateHostAt` 的 `topV`）
- Test: `tests/look.test.mjs`、`tests/persona.test.mjs`

**Interfaces:**
- Consumes: Task 2 的头部顺序（不戴帽子时 `hair` 画在纸色的头和头圈之间）
- Produces:
  - `ahogePoints(manifest, { expr, fromExpr = expr, mix = 1, bend = 0, outfit = 'none' }) → [u, v][][]`：三根，每根 `manifest.ahoge.count`（8）个点，单位 R，面朝右，v 向下，从根到梢；戴帽子时三根一起平移，第一根的根落在帽子的 `crown`
  - SVG：一个 `<path data-part="ahoge" d="M…M…M…">`，三段子路径；外面的 `<g data-ahoge="形状名" transform="…">` 不变
  - `evaluateHostAt(...).bodyBbox.y` 取三根里最高的点

- [ ] **Step 1: 写失败测试**

在 `tests/look.test.mjs` 末尾追加：

```js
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
```

`tests/persona.test.mjs` 跟着 `ahogePoints` 返回三根改五处（设计 §9.2）：

1. `the 呆毛 grows from the top of the head, turns with the head and mirrors with it` 的前 4 行（`const pts = …` 到 `every point is above the root` 那行）换成：

```js
  const strands = ahogePoints(manifest, { expr: 'explaining' });
  assert.equal(strands.length, 3);
  assert.deepEqual(strands.map((pts) => pts[0]), [[-0.18, -0.9], [0.02, -0.92], [0.2, -0.9]]);
  for (const pts of strands) {
    assert.equal(pts.length, manifest.ahoge.count);
    assert.ok(pts.every(([, v]) => v <= pts[0][1] + 1e-9), 'every point is above its root');
  }
```

2. `mix morphs between two shapes and bend swings the tip about the root` 里，`half.forEach(…)` 那 3 行和 `bent` 后面的 2 行换成（0.15 是取舍 #6）：

```js
  half.forEach((pts, s) => pts.forEach(([u, v], i) => {
    assert.ok(Math.abs(u - (curl[s][i][0] + straight[s][i][0]) / 2) < 1e-9 && Math.abs(v - (curl[s][i][1] + straight[s][i][1]) / 2) < 1e-9, `strand ${s} point ${i}`);
  }));
  const bent = ahogePoints(manifest, { expr: 'surprised', bend: 20 });
  bent.forEach((pts, s) => {
    assert.deepEqual(pts[0], straight[s][0]);
    assert.ok(pts.at(-1)[0] > straight[s].at(-1)[0] + 0.15, `a positive bend leans strand ${s} forward`);
  });
```

3. `each outfit draws…` 里帽子那一行：

```js
    assert.equal(ahogePoints(manifest, { expr: 'explaining', outfit })[0][0][1], manifest.outfits[outfit].crown, outfit);
```

4. `a new expression morphs the 呆毛 over 0.2 s` 的前 3 行改成摊平后逐点比：

```js
  const at = (t) => { const s = evaluateHostAt(manifest, p, t); return ahogePoints(manifest, { expr: s.expr, ...s.ahoge, bend: 0 }).flat(); };
  const curl = ahogePoints(manifest, { expr: 'explaining' }).flat();
  const straight = ahogePoints(manifest, { expr: 'surprised' }).flat();
```

5. `a jump kicks the 呆毛 and it settles within 2 px…` 里两处 `.at(-1)` 改成最前面那根的梢 `.at(-1).at(-1)`：

```js
  const rest = ahogePoints(manifest, { expr: 'explaining' }).at(-1).at(-1);
```

```js
    const tip = ahogePoints(manifest, { expr: s.expr, ...s.ahoge }).at(-1).at(-1);
```

- [ ] **Step 2: 跑测试确认失败**

Run: `node --test tests/look.test.mjs tests/persona.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: FAIL。`every expression draws three 呆毛 strands…`（每个 path 只有 1 个 `M`）、`the layout keeps clear…`（`… is not iterable`）和 `persona` 改过的五条都不通过。

- [ ] **Step 3: 改 `manifest.json` 的五种形状（设计附录 A.1）**

```bash
node --input-type=module <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'skills/topic-to-video/assets/host/manifest.json';
let text = readFileSync(file, 'utf8');
const swap = (from, to) => {
  if (text.split(from).length !== 2) throw new Error(`not exactly once: ${from}`);
  text = text.replace(from, to);
};
swap('"curl": [[0, -0.98], [0.06, -1.46], [0.28, -1.83], [0.59, -1.83], [0.67, -1.58], [0.48, -1.46]],',
  '"curl": [[[-0.18, -0.9], [-0.16, -1.12], [0, -1.28], [0.22, -1.3]], [[0.02, -0.92], [0.07, -1.1], [0.22, -1.2], [0.4, -1.18]], [[0.2, -0.9], [0.27, -1.02], [0.4, -1.08], [0.54, -1.04]]],');
swap('"question": [[0, -0.98], [0.03, -1.53], [-0.07, -1.94], [0.21, -2.24], [0.53, -2.09], [0.5, -1.79], [0.25, -1.68]],',
  '"question": [[[-0.18, -0.9], [-0.16, -1.12], [0, -1.28], [0.22, -1.3]], [[0.02, -0.92], [0.07, -1.1], [0.22, -1.2], [0.4, -1.18]], [[0.2, -0.9], [0.25, -1.18], [0.14, -1.46], [0.32, -1.68], [0.58, -1.62], [0.6, -1.4], [0.42, -1.3]]],');
swap('"straight": [[0, -0.98], [-0.06, -1.46], [0.07, -1.83], [-0.04, -2.21], [0.08, -2.51]],',
  '"straight": [[[-0.18, -0.9], [-0.25, -1.12], [-0.23, -1.32], [-0.31, -1.52]], [[0.02, -0.92], [-0.02, -1.15], [0.05, -1.38], [0.01, -1.62]], [[0.2, -0.9], [0.27, -1.1], [0.26, -1.3], [0.36, -1.5]]],');
swap('"droop": [[0, -0.98], [0.17, -1.34], [0.49, -1.46], [0.77, -1.31], [0.87, -1.04]],',
  '"droop": [[[-0.18, -0.9], [-0.1, -1.1], [0.08, -1.12], [0.2, -0.92]], [[0.02, -0.92], [0.12, -1.08], [0.3, -1.08], [0.42, -0.86]], [[0.2, -0.9], [0.3, -1.0], [0.46, -0.98], [0.56, -0.78]]],');
swap('"spring": [[0, -0.98], [0.08, -1.43], [0.34, -1.76], [0.64, -1.73], [0.7, -1.46], [0.5, -1.34], [0.42, -1.55]]',
  '"spring": [[[-0.18, -0.9], [-0.17, -1.18], [-0.04, -1.36], [0.16, -1.38], [0.24, -1.24], [0.14, -1.14], [0.04, -1.2], [0.08, -1.3]], [[0.02, -0.92], [0.06, -1.14], [0.2, -1.28], [0.38, -1.28], [0.44, -1.16], [0.36, -1.08], [0.28, -1.13], [0.31, -1.21]], [[0.2, -0.9], [0.27, -1.04], [0.4, -1.13], [0.54, -1.1], [0.58, -1.0], [0.5, -0.95], [0.44, -1.0], [0.47, -1.06]]]');
JSON.parse(text);
writeFileSync(file, text);
console.log('manifest ok');
EOF
```

Expected: 打印 `manifest ok`。`count`、`spring` 参数、`by_expr` 不动。

- [ ] **Step 4: 改 `ahogePoints`**

把 `ahogePoints` 连同它上面的文档注释整个换成：

```js
/**
 * The three 呆毛 strands, each as points from root to tip in head units (R = 1, facing right, −y up): the shape
 * manifest.ahoge.by_expr gives `expr`, morphed from the shape of `fromExpr` by `mix` (0–1), each strand bent `bend`
 * degrees about its own root (positive leans forward), and all three moved up onto the hat when the outfit has a
 * `crown` (小青人设设计 §3.1, 小青新形象设计 §3.7).
 */
export function ahogePoints(manifest, { expr, fromExpr = expr, mix = 1, bend = 0, outfit = 'none' }) {
  const a = manifest.ahoge;
  const shapeKey = (e) => (typeof e === 'string' && Object.hasOwn(a.by_expr, e) ? a.by_expr[e] : undefined);
  const shape = (e) => a.shapes[shapeKey(e)].map((strand) => resample(strand, a.count));
  const [from, to] = [shape(fromExpr), shape(expr)];
  const k = Math.max(0, Math.min(1, mix));
  const strands = to.map((strand, s) => strand.map(([u, v], i) => [from[s][i][0] + (u - from[s][i][0]) * k, from[s][i][1] + (v - from[s][i][1]) * k]));
  const outfitSpec = typeof outfit === 'string' && manifest.outfits && Object.hasOwn(manifest.outfits, outfit) ? manifest.outfits[outfit] : undefined;
  const lift = (outfitSpec?.crown ?? strands[0][0][1]) - strands[0][0][1];
  return strands.map((pts) => {
    const [ru, rv] = pts[0];
    return pts.map(([u, v], i) => {
      const deg = (bend * i) / (pts.length - 1);
      const [c, sn] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
      return [ru + (u - ru) * c - (v - rv) * sn, rv + (u - ru) * sn + (v - rv) * c + lift];
    });
  });
}
```

- [ ] **Step 5: 改 `drawHost` 里的 `hair`**

把

```js
  const hair = manifest.ahoge
    ? `<g data-ahoge="${manifest.ahoge.by_expr[expr]}" transform="${headFrame}">${hatSvg}${pen(ctx, 'ahoge',
      ahogePoints(manifest, { expr, ...(ahoge ?? {}), outfit }).map(([u, v]) => [u * R, (v - (k - 1)) * R]), ctx.width, ctx.ink, { smooth: 2, taper: 'end' })}</g>`
    : '';
```

换成（设计 §3.7：线宽均匀，平滑两遍）：

```js
  // Three strands as three subpaths of one path (小青新形象设计 §3.7).
  const strands = manifest.ahoge
    ? ahogePoints(manifest, { expr, ...(ahoge ?? {}), outfit }).map((pts, i) => inkStroke(pts.map(([u, v]) => [u * R, (v - (k - 1)) * R]),
      { seed: `${seed}:ahoge${i}`, width: ctx.width, wobble: ctx.wobble, taper: 'none', smooth: 2 }).d).join('')
    : '';
  const hair = manifest.ahoge
    ? `<g data-ahoge="${manifest.ahoge.by_expr[expr]}" transform="${headFrame}">${hatSvg}<path data-part="ahoge" d="${strands}" fill="${ctx.ink}"/></g>`
    : '';
```

- [ ] **Step 6: 改 `motion.mjs` 的 `topV`（设计 §5.3）**

把 `topV` 里的

```js
    ? Math.min(-1, ...ahogePoints(manifest, { expr, ...ahoge, outfit: plan.outfit ?? 'none' }).map(([, v]) => v)) - Math.max(0, headStretch)
```

换成

```js
    ? Math.min(-1, ...ahogePoints(manifest, { expr, ...ahoge, outfit: plan.outfit ?? 'none' }).flat().map(([, v]) => v)) - Math.max(0, headStretch)
```

- [ ] **Step 7: 跑测试确认通过**

Run: `node --test tests/look.test.mjs tests/persona.test.mjs tests/scene-encode.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: PASS。`persona` 原有的 `hats shift with headStretch so the 呆毛 stays attached to the crown`、`glasses and the apron leave the 呆毛 where it grows`，以及 `scene-encode` 的 `host-left diagram bottom leaves vertical room above the host 呆毛` 照旧通过。

- [ ] **Step 8: 跑全部测试**

Run: `npm test 2>&1 | grep -E '^✖|^ℹ (tests|pass|fail)'`
Expected: `fail 4`，只有 Global Constraints 列出的 4 个。

- [ ] **Step 9: 提交**

```bash
git add tests/look.test.mjs tests/persona.test.mjs skills/topic-to-video/assets/host/manifest.json skills/topic-to-video/scripts/lib/rig.mjs skills/topic-to-video/scripts/lib/motion.mjs
git commit -m "feat(host): grow three 呆毛 strands that change shape with each mood"
```

---

### Task 4: 红领带和它的弹簧

**Files:**
- Modify: `skills/topic-to-video/assets/host/manifest.json`（`ink.lines.scarf` → `tie`、`ink.tie`、`scarf` → `tie`）
- Modify: `skills/topic-to-video/scripts/lib/rig.mjs`（`scarfShape` → `tieShape`，`drawHost` 的参数、线宽、`ctx`、领带、层次）
- Modify: `skills/topic-to-video/scripts/lib/motion.mjs`（`simulateScarfSpring` → `simulateTieSpring`，`scarfAngles` → `tieAngle`）
- Modify: `tools/review-host.mjs`（剪影图把领带也涂黑，注释）
- Test: `tests/look.test.mjs`、`tests/rig.test.mjs`、`tests/motion.test.mjs`、`tests/stage.test.mjs`、`tests/scene-encode.test.mjs`、`tests/review-host.test.mjs`、`tests/host-rig.test.mjs`

**Interfaces:**
- Consumes: Task 1 的身子和层次（领带画在身子之后、围裙之前）
- Produces:
  - `manifest.tie = { knot, blade, shift: 0.012, gain: 0.08, stiffness: 120, damping: 14 }`（`knot`、`blade` 单位 H，原点 neck_base，u 朝面朝的一侧，w 顺着脊柱往下）；`manifest.ink.tie = "#e8533a"`；`manifest.ink.lines.tie = [0.012, 0.012]`；`manifest.scarf` 和 `ink.lines.scarf` 删除
  - `tieShape(manifest, fk, angle = 0) → { knot: [x, y][4], blade: [x, y][5] }`（像素；`angle` 度，正值往身后摆，绕领带身顶边中点转）
  - `simulateTieSpring(manifest, velocityFn, t) → number`（度，正值往身后；`velocityFn(t)` 返回带符号的水平速度，像素/秒）
  - `evaluateHostAt` 返回的状态用 `tieAngle`（一个数）取代 `scarfAngles`；`drawHost` 的状态参数 `tieAngle = 0`
  - SVG：`<g data-part="tie">` 里依次是 `tie_blade_fill`、`tie_blade`、`tie_knot_fill`、`tie_knot`；`scarf`、`scarf_ring`、`scarf_tail*` 不再出现

- [ ] **Step 1: 写失败测试**

在 `tests/look.test.mjs` 末尾追加：

```js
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
```

`tests/rig.test.mjs`：

1. import 里的 `scarfShape` 换成 `tieShape`：

```js
import { clampAngles, drawHost, forwardKinematics, JOINTS, poseAngles, propTransform, resolvePose, tieShape, VIEWS } from '../skills/topic-to-video/scripts/lib/rig.mjs';
```

2. 深色画风那条测试换成：

```js
test('dark theme draws the body in light ink and keeps the red tie', () => {
  const svg = draw({ theme: 'dark' });
  assert.ok(svg.includes(manifest.ink.body.dark) && !svg.includes(manifest.ink.body.light));
  assert.ok(svg.includes(`fill="${manifest.ink.tie}"`));
});
```

3. `scarfShape gives long notched tails…` 整条测试换成：

```js
test('tieShape lays the knot and blade down the spine, shifts them in 3/4 and side views, mirrors and swings the blade back', () => {
  const opts = { view: 'three_quarter', x: 500, ground: 930 };
  const rightFk = forwardKinematics(manifest, manifest.poses.idle.angles, opts);
  const leftFk = forwardKinematics(manifest, manifest.poses.idle.angles, { ...opts, facing: -1 });
  const right = tieShape(manifest, rightFk);
  const left = tieShape(manifest, leftFk);
  assert.deepEqual([right.knot.length, right.blade.length], [4, 5]);
  for (const key of ['knot', 'blade']) {
    right[key].forEach(([x, y], i) => {
      assert.ok(Math.abs(left[key][i][0] - (1000 - x)) < 1e-9 && Math.abs(left[key][i][1] - y) < 1e-9, `${key} ${i}`);
    });
  }
  // The blade's tip hangs 0.198 H down the spine, shifted 0.012 H toward the facing side except in the front view.
  const tipDist = (fk, shape) => dist(shape.blade[3], fk.points.neck_base);
  assert.ok(Math.abs(tipDist(rightFk, right) - Math.hypot(manifest.tie.shift, manifest.tie.blade[3][1]) * H) < 1e-9);
  const frontFk = forwardKinematics(manifest, manifest.poses.idle.angles, { ...opts, view: 'front' });
  assert.ok(Math.abs(tipDist(frontFk, tieShape(manifest, frontFk)) - manifest.tie.blade[3][1] * H) < 1e-9);
  assert.ok(right.blade[3][0] > rightFk.points.neck_base[0], 'facing right, the tie sits right of the spine');

  // A positive swing moves the tip toward the host's back and keeps the top of the blade and the knot in place.
  const swung = tieShape(manifest, rightFk, 20);
  assert.ok(swung.blade[3][0] < right.blade[3][0] - 0.05 * H, 'facing right, the back is to the left');
  assert.ok(dist(mid(swung.blade[0], swung.blade[1]), mid(right.blade[0], right.blade[1])) < 1e-9, 'the blade swings about its top');
  assert.deepEqual(swung.knot, right.knot);

  // The drawn outlines keep every vertex and use round joins.
  const idleSvg = draw({ gesture: 'idle', x: 500, ground: 930 });
  for (const key of ['knot', 'blade']) {
    const edge = idleSvg.match(new RegExp(`<path data-part="tie_${key}"([^>]+)/>`));
    assert.ok(edge, `tie_${key}`);
    assert.match(edge[1], /fill="none"/);
    assert.match(edge[1], /stroke-linejoin="round"/);
    const pts = [...edge[1].match(/d="([^"]+)"/)[1].matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    assert.equal(pts.length, right[key].length, `tie_${key} keeps every vertex`);
    right[key].forEach((pt, i) => assert.ok(dist(pts[i], pt) <= 0.01, `tie_${key} vertex ${i}`));
  }
});
```

（`dist`、`mid`、`draw`、`H` 是 `rig.test.mjs` 顶部已有的帮助函数和常量。）

`tests/motion.test.mjs`：import 里的 `simulateScarfSpring,` 换成 `simulateTieSpring,`；`scarf spring uses fixed 1/240s step…` 整条换成：

```js
test('tie spring uses a fixed 1/240 s step, hangs at 0 standing still and swings back whichever way the host walks', () => {
  const right = (t) => (t < 0.5 ? 250 : 0);
  const left = (t) => (t < 0.5 ? -250 : 0);
  assert.equal(simulateTieSpring(manifest, right, 0.5), simulateTieSpring(manifest, right, 0.5));
  assert.equal(simulateTieSpring(manifest, () => 0, 2), 0);
  assert.ok(simulateTieSpring(manifest, right, 0.5) > 5, 'walking swings the tie back');
  assert.equal(simulateTieSpring(manifest, left, 0.5), simulateTieSpring(manifest, right, 0.5), 'walking left swings it back too');
});
```

`tests/stage.test.mjs` 四处（第 448、452、537、551 行附近），检查围巾的地方改成检查领带：

```js
  // 3. drawHost accepts style='chalkboard' (dark body ink #f2f2f2, keeps the red tie #e8533a)
```

```js
  assert.ok(hostSvg.includes(manifest.ink.tie), 'red tie #e8533a stays constant');
```

```js
        assert.ok(frameA.vectorSvg.includes(manifest.ink.tie), `${name} ${plan.id} must keep the red tie ${manifest.ink.tie}`);
```

```js
  // Two themes have distinct paper colors, host body ink colors, and scene markers while sharing the #e8533a tie
```

`tests/scene-encode.test.mjs` 第 247 行：

```js
  assert.ok(svg.includes('#e8533a'), 'chalkboard keeps the red tie #e8533a');
```

`tests/review-host.test.mjs` 的剪影测试，标题和颜色清单加上领带：

```js
test('silhouetteSvg shows six moods at 540p with the tie and markers inked black', () => {
```

```js
  for (const color of [manifest.ink.accent, manifest.ink.tie, ...Object.values(manifest.ink.markers)]) assert.ok(!svg.includes(color), color);
```

`tests/host-rig.test.mjs` 的 `every line width in manifest.ink stays at or above 0.0075 H (1.5 px at 540p)` 里，必须有的线宽名单把 `'scarf'` 换成 `'tie'`（设计 §9.2）：

```js
  for (const name of ['face', 'symbol', 'prop', 'fine', 'tie']) {
```

- [ ] **Step 2: 跑测试确认失败**

Run: `node --test tests/look.test.mjs tests/rig.test.mjs tests/motion.test.mjs tests/stage.test.mjs tests/scene-encode.test.mjs tests/review-host.test.mjs tests/host-rig.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)|does not provide'`
Expected: FAIL。`rig.test.mjs` 和 `motion.test.mjs` 整个文件加载失败（`does not provide an export named 'tieShape'` / `'simulateTieSpring'`）；`look` 的两条领带测试、`stage` 的 `stage move uses standSpots empty side…` 和 `dual-theme world fixtures…`、`scene-encode` 的 `stage shot renders style background…`、`host-rig` 的 `every line width in manifest.ink…`（还没有 `ink.lines.tie`）不通过；`host-rig` 里已知的 `host-ref.png matches manifest.json…` 照旧失败。`review-host` 的剪影测试这时还通过（`manifest.ink.tie` 未定义），等 Step 5 画出红领带后，它要求 Step 7 的工具改动。

- [ ] **Step 3: 改 `manifest.json`**

```bash
node --input-type=module <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'skills/topic-to-video/assets/host/manifest.json';
let text = readFileSync(file, 'utf8');
const swap = (from, to) => {
  if (text.split(from).length !== 2) throw new Error(`not exactly once: ${from}`);
  text = text.replace(from, to);
};
swap('"fine": [0.0075, 0.01], "scarf": [0.022, 0.03]}', '"fine": [0.0075, 0.01], "tie": [0.012, 0.012]}');
swap('"accent": "#20a5a3", "markers"', '"accent": "#20a5a3", "tie": "#e8533a", "markers"');
swap('  "scarf": {"ring": [[-0.055, -0.022], [-0.036, -0.005], [0, 0.004], [0.036, -0.005], [0.055, -0.022]], "knot": 1, "tails": [{"angle": 18, "length": 0.13}, {"angle": 32, "length": 0.105}], "notch": 0.02, "stiffness": 120, "damping": 14},',
  '  "tie": {"knot": [[-0.017, -0.036], [0.017, -0.036], [0.011, -0.002], [-0.011, -0.002]], "blade": [[-0.009, -0.004], [0.009, -0.004], [0.023, 0.16], [0, 0.198], [-0.023, 0.16]], "shift": 0.012, "gain": 0.08, "stiffness": 120, "damping": 14},');
JSON.parse(text);
writeFileSync(file, text);
console.log('manifest ok');
EOF
```

Expected: 打印 `manifest ok`。`ink.accent` 保留，汗滴和星光还用它（设计 §3.8）。

- [ ] **Step 4: 用 `tieShape` 取代 `scarfShape`**

把 `/** Collar polyline and notched ribbon outlines for the teal scarf, mirrored with \`fk.facing\`. */` 起到 `scarfShape` 函数结束的 `}` 为止换成（坐标见设计附录 A.3）：

```js
/** The red tie's knot and blade outlines in px, laid down the spine from the neck and mirrored with `fk.facing`.
 *  The blade swings `angle` degrees about the middle of its top edge; a positive angle swings it toward the host's back
 *  (小青新形象设计 §4.3). */
export function tieShape(manifest, fk, angle = 0) {
  const { points: p, H, view, facing } = fk;
  const t = manifest.tie;
  const len = Math.hypot(p.spine_mid[0] - p.neck_base[0], p.spine_mid[1] - p.neck_base[1]);
  const down = [(p.spine_mid[0] - p.neck_base[0]) / len, (p.spine_mid[1] - p.neck_base[1]) / len];
  const shift = view === 'front' ? 0 : t.shift;
  // u runs toward the side the host faces and w down the spine, both in H.
  const at = ([u, w]) => [p.neck_base[0] + (down[1] * facing * (u + shift) + down[0] * w) * H, p.neck_base[1] + (-down[0] * facing * (u + shift) + down[1] * w) * H];
  const [pu, pw] = mid(t.blade[0], t.blade[1]);
  const [c, s] = [Math.cos(angle * RAD), Math.sin(angle * RAD)];
  return {
    knot: t.knot.map(at),
    blade: t.blade.map(([u, w]) => at([pu + (u - pu) * c - (w - pw) * s, pw + (u - pu) * s + (w - pw) * c])),
  };
}
```

- [ ] **Step 5: `drawHost` 画领带**

1. 状态参数：`gaze = null, scarfAngles = null, hands = null,` 里的 `scarfAngles = null` 换成 `tieAngle = 0`。
2. 默认线宽：`fine: [0.0075, 0.01], scarf: manifest.ink.width };` 换成 `fine: [0.0075, 0.01], tie: [0.012, 0.012] };`。
3. `ctx`：`accent: manifest.ink.accent, markers: manifest.ink.markers,` 换成 `accent: manifest.ink.accent, tie: manifest.ink.tie, markers: manifest.ink.markers,`。
4. 把

```js
  const scarfGeom = scarfShape(manifest, fk, scarfAngles);
  const tails = scarfGeom.tails.map((t, i) => `<path data-part="scarf_tail${i}" d="${markerFill(t.outline, { seed: `${ctx.seed}:scarf_tail${i}_fill`, shift: H * 0.0015 })}" fill="${ctx.accent}"/>`
    + `<path data-part="scarf_tail${i}_edge" d="${pathData(t.outline, true)}" fill="none" stroke="${ctx.ink}" stroke-width="${num(ctx.lines.fine[0])}" stroke-linejoin="round"/>`).join('');
  const scarf = `<g data-part="scarf">${pen(ctx, 'scarf_ring', scarfGeom.ring, ctx.lines.scarf, ctx.accent)}</g>`;
```

换成

```js
  const tieGeom = tieShape(manifest, fk, tieAngle);
  const tiePiece = (pts, key) => `<path data-part="${key}_fill" d="${markerFill(pts, { seed: `${ctx.seed}:${key}_fill`, shift: H * 0.0015 })}" fill="${ctx.tie}"/>`
    + `<path data-part="${key}" d="${pathData(pts, true)}" fill="none" stroke="${ctx.ink}" stroke-width="${num(ctx.lines.tie[1])}" stroke-linejoin="round"/>`;
  const tie = `<g data-part="tie">${tiePiece(tieGeom.blade, 'tie_blade')}${tiePiece(tieGeom.knot, 'tie_knot')}</g>`;
```

5. 层次（设计 §4.9）：

```js
  const body = view === 'front'
    ? [leg('r'), leg('l'), torso, tie, apron, head, arm('r'), arm('l')]
    : [arm('r'), leg('r'), leg('l'), torso, tie, apron, head, arm('l')];
```

（替换 Task 1 写下的那两行，`tails, torso, apron, scarf` 变成 `torso, tie, apron`。）

- [ ] **Step 6: `motion.mjs` 换成领带弹簧（取舍 #5）**

1. 文件第 2 行注释的 `fixed-step 1/240s scarf spring` 改成 `fixed-step 1/240s tie spring`。
2. 把 `/** Deterministic fixed-step (1/240s) scarf tail spring simulation from rest at t = 0 (火柴人主持人设计 §5.8). */` 和下面的 `simulateScarfSpring` 整个函数换成：

```js
/**
 * The tie's swing in degrees at `t`, positive toward the host's back: a fixed-step (1/240 s) spring pulled toward the
 * walking speed times manifest.tie.gain, started at rest 2 s before `t` (or at the shot start), so it hangs straight
 * standing still, swings back on a walk either way and does not depend on the frame rate (小青新形象设计 §5.2).
 */
export function simulateTieSpring(manifest, velocityFn, t) {
  const dt = 1 / 240;
  const start = Math.max(0, t - 2);
  const steps = Math.max(0, Math.round((t - start) / dt));
  const { stiffness: k, damping: c, gain } = manifest.tie;
  let angle = 0;
  let omega = 0;
  for (let i = 0; i < steps; i += 1) {
    const target = Math.max(-28, Math.min(35, Math.abs(velocityFn(start + i * dt)) * gain));
    const acc = -k * (angle - target) - c * omega;
    omega += acc * dt;
    angle += omega * dt;
  }
  return angle;
}
```

3. `// Walk velocity at any time, for the scarf and the 呆毛 springs` 改成 `// Walk velocity at any time, for the tie and the 呆毛 springs`。
4. 把

```js
  // Deterministic scarf spring (velocity sampled from walk segments)
  const scarfAngles = simulateScarfSpring(manifest, velAt, Math.min(t, 3));
```

换成

```js
  // Deterministic tie spring (velocity sampled from walk segments)
  const tieAngle = simulateTieSpring(manifest, velAt, t);
```

5. 返回的状态里 `    scarfAngles,` 改成 `    tieAngle,`。

- [ ] **Step 7: `tools/review-host.mjs` 把领带涂黑（设计 §7.3）**

第 4 行注释的 `six moods at 540p with the scarf and markers inked black` 改成 `six moods at 540p with the tie and markers inked black`；`silhouetteSvg` 上面的注释和第一行改成：

```js
/** Six moods drawn at 1080p and shown at 540p, the tie and every marker inked black: is it still 小青? */
export function silhouetteSvg(manifest) {
  const dark = { ...manifest, ink: { ...manifest.ink, accent: INK, tie: INK, markers: { yellow: INK, red: INK, teal: INK } } };
```

- [ ] **Step 8: 跑测试确认通过**

Run: `node --test tests/look.test.mjs tests/rig.test.mjs tests/motion.test.mjs tests/stage.test.mjs tests/scene-encode.test.mjs tests/review-host.test.mjs tests/host-rig.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: 只剩已知的 `host-ref.png matches manifest.json…` 失败，其余通过。

Run: `grep -rn -e scarf -e Scarf skills/topic-to-video/scripts tools tests`
Expected: 没有输出。

- [ ] **Step 9: 跑全部测试**

Run: `npm test 2>&1 | grep -E '^✖|^ℹ (tests|pass|fail)'`
Expected: `fail 4`，只有 Global Constraints 列出的 4 个。

- [ ] **Step 10: 提交**

```bash
git add tests/look.test.mjs tests/rig.test.mjs tests/motion.test.mjs tests/stage.test.mjs tests/scene-encode.test.mjs tests/review-host.test.mjs tests/host-rig.test.mjs skills/topic-to-video/assets/host/manifest.json skills/topic-to-video/scripts/lib/rig.mjs skills/topic-to-video/scripts/lib/motion.mjs tools/review-host.mjs
git commit -m "feat(host): replace the teal scarf with a red tie that swings back on a walk"
```

---

### Task 5: 放大镜和围裙

**Files:**
- Modify: `skills/topic-to-video/assets/host/manifest.json`（`outfits.apron.width`）
- Modify: `skills/topic-to-video/scripts/lib/rig.mjs`（`propShape`、`heldProp`）
- Test: `tests/look.test.mjs`

**Interfaces:**
- Consumes: `propTransform(manifest, fk, prop).angle`（手在画面上的方向，度）
- Produces:
  - `propShape(ctx, name, angle = 0)`：多了第三个参数，只有放大镜用它
  - SVG：放大镜是 `<circle data-part="lens" … fill="#ffffff" fill-opacity="0.6"/>`、`lens_glint0`、`lens_glint1`、`lens_rim`、`handle`、`<rect data-part="collar" …/>`

- [ ] **Step 1: 写失败测试**

在 `tests/look.test.mjs` 末尾追加：

```js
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
```

- [ ] **Step 2: 跑测试确认失败**

Run: `node --test tests/look.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: FAIL。`the magnifier has a clear lens…`（镜片还是填青色的 `path`）和 `the apron is 0.032 H wide…`（还是 `[0.05, 0.08]`）不通过。

- [ ] **Step 3: 改围裙宽度（设计 §4.7）**

```bash
node --input-type=module <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'skills/topic-to-video/assets/host/manifest.json';
let text = readFileSync(file, 'utf8');
const from = '"width": [0.05, 0.08], "marker": "yellow"}';
if (text.split(from).length !== 2) throw new Error(`not exactly once: ${from}`);
text = text.replace(from, '"width": [0.032, 0.07], "marker": "yellow"}');
JSON.parse(text);
writeFileSync(file, text);
console.log('manifest ok');
EOF
```

Expected: 打印 `manifest ok`。

- [ ] **Step 4: 重画放大镜（设计 §4.6，反光宽度见取舍 #4）**

1. `propShape` 的注释和签名：

```js
// Props in their own frame: x runs along the hand, the grip (manifest.props[name].grip) is where the hand holds it;
// `angle` is the hand's direction on screen, for marks that must not turn with the hand.
function propShape(ctx, name, angle = 0) {
```

（替换 `// Props in their own frame: x runs along the hand, the grip (manifest.props[name].grip) is where the hand holds it.` 和 `function propShape(ctx, name) {` 两行。）

2. 把 `case 'magnifier':` 和它下面那一行 `return fill(ring(0.105, 0, 0.042, 'lens-fill'), …` 换成：

```js
    case 'magnifier': {
      // 小青新形象设计 §4.6: a clear lens with two glints at its upper left, a thick rim, a collar and a handle.
      const [cx, r] = [u(0.13), u(0.052)];
      const g0 = 200 - angle;
      const glint = (a0, a1, count) => Array.from({ length: count }, (_, i) => step([cx, 0], a0 + ((a1 - a0) * i) / (count - 1), r * 0.68));
      const thin = [ctx.lines.fine[0], ctx.lines.fine[0]];
      return `<circle data-part="lens" cx="${num(cx)}" cy="0" r="${num(r)}" fill="#ffffff" fill-opacity="0.6"/>`
        + pen(ctx, 'lens_glint0', glint(g0, g0 + 42, 8), thin, ctx.ink, { taper: 'none' })
        + pen(ctx, 'lens_glint1', glint(g0 + 56, g0 + 66, 4), thin, ctx.ink, { taper: 'none' })
        + pen(ctx, 'lens_rim', circlePoints(cx, 0, r, { seed: `${ctx.seed}:lens_rim`, overdraw: 0.12, count: 40 }), [u(0.015), u(0.015)], ctx.ink, { taper: 'none' })
        + pen(ctx, 'handle', [[u(-0.015), 0], [u(0.07), 0]], [u(0.021), u(0.021)], ctx.ink, { taper: 'none' })
        + `<rect data-part="collar" x="${num(u(0.066))}" y="${num(-u(0.017))}" width="${num(u(0.015))}" height="${num(u(0.034))}" rx="${num(u(0.004))}" fill="${ctx.ink}"/>`;
    }
```

`200 - angle`：道具坐标系跟着手转了 `angle` 度，减掉它，反光在画面上就固定在 200°–266°，也就是镜片左上方。另外 5 件道具不动。

3. `heldProp` 把手的方向传进去：`${propShape(ctx, prop)}` 换成 `${propShape(ctx, prop, t.angle)}`。

- [ ] **Step 5: 跑测试确认通过**

Run: `node --test tests/look.test.mjs tests/rig.test.mjs tests/persona.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: PASS，包括 `at 540p scale (H = 200), no rendered ink stroke or outline is thinner than 1.5 px`（反光 1.5 像素）。

- [ ] **Step 6: 跑全部测试**

Run: `npm test 2>&1 | grep -E '^✖|^ℹ (tests|pass|fail)'`
Expected: `fail 4`，只有 Global Constraints 列出的 4 个。

- [ ] **Step 7: 提交**

```bash
git add tests/look.test.mjs skills/topic-to-video/assets/host/manifest.json skills/topic-to-video/scripts/lib/rig.mjs
git commit -m "feat(host): redraw the magnifier with a clear lens and fixed glints, and fit the apron inside the body"
```

---

### Task 6: L0 锁定词、版权记录和描写外形的文字

**Files:**
- Modify: `skills/topic-to-video/assets/host/profile.json`（`style_lock`、`prompt_lock`）
- Modify: `skills/topic-to-video/assets/host/rights.json`（只改 `source`、`author`、`note`）
- Modify: `skills/topic-to-video/references/storyboard.md`、`world.md`、`prompt-pack.md`
- Modify: `README.md`、`README.en.md`、`site/index.html`（第 212 行的介绍段）、`examples/cache-speed/提示词包.md`
- Test: `tests/look.test.mjs`、`tests/host-rig.test.mjs`、`tests/references.test.mjs`

**Interfaces:**
- Consumes: Task 1–5 画出来的外形（这里只是把它写成文字）
- Produces: 新的 `profile.style_lock`（5 条）和 `profile.prompt_lock.zh` / `.en`；键名、`id`、`name` 和几份清单不变

- [ ] **Step 1: 写失败测试**

在 `tests/look.test.mjs` 末尾追加：

```js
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
```

`tests/host-rig.test.mjs` 的 `profile names the host and locks its look for external models` 里，第 44、45 行换成：

```js
  assert.match(profile.prompt_lock.zh, /火柴人.*圆眼镜.*红领带/);
  assert.match(profile.prompt_lock.en, /stick-figure.*round glasses.*red tie/);
```

`tests/references.test.mjs` 第 41 行的词表把 `'围巾'` 换成 `'领带'`：

```js
  for (const word of ['手绘', '墨线', '领带', '走位', '道具', '不把英文枚举名写进提示词']) assert.ok(text.includes(word), word);
```

- [ ] **Step 2: 跑测试确认失败**

Run: `node --test tests/look.test.mjs tests/host-rig.test.mjs tests/references.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: FAIL。`profile, both READMEs…`、`profile names the host and locks its look…`、`prompt-pack.md uses the host prompt lock and reference image` 三条不通过；另外 `host-ref.png matches manifest.json…` 是 Global Constraints 里已知的失败。

- [ ] **Step 3: 改 `profile.json` 的锁定词（设计 §7.1）**

```bash
node --input-type=module <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'skills/topic-to-video/assets/host/profile.json';
let text = readFileSync(file, 'utf8');
const old = JSON.parse(text);
const list = (a) => `[${a.map((s) => JSON.stringify(s)).join(', ')}]`;
const swap = (from, to) => {
  if (text.split(from).length !== 2) throw new Error(`not exactly once: ${from}`);
  text = text.replace(from, to);
};
swap(list(old.style_lock), list([
  '手绘黑色马克笔线火柴人，线条粗细均匀',
  '圆头，「(」形耳朵，小钩鼻子，头顶三根呆毛，会随情绪变形',
  '常戴一副大圆眼镜，椭圆形黑眼睛在镜框正中，讲解时是两端带小勾的宽笑嘴',
  '身子是两条线，中间系一条红领带',
  '手脚是小椭圆',
]));
swap(JSON.stringify(old.prompt_lock.zh), JSON.stringify('原创手绘火柴人知识节目主持人：黑色马克笔线，粗细均匀，略带手抖感；圆头，常戴一副大圆眼镜，椭圆形黑眼睛在镜框正中，「(」形耳朵，小钩鼻子，简笔的眉，讲解时是两端带小勾的宽笑嘴；头顶三根呆毛，短短的往前梳（平时是三个往前翘的小卷，好奇时最前面一根卷成问号，吃惊时三根一起竖起来）；身子是两条线，里面不上色，中间系一条红领带；四肢是单根线，手脚是小椭圆；约 4 头身，全身入镜。'));
swap(JSON.stringify(old.prompt_lock.en), JSON.stringify('Original hand-drawn stick-figure explainer host: black marker lines of even width with a slight hand-drawn wobble; a round head with big round glasses always on, black oval eyes in the middle of the rims, ears, a small hooked nose, simple line brows and a wide smile with a small tick at each end; three cowlick strands on top, short and combed forward (three small curls leaning forward; the front one curls into a question mark when curious, and all three stand straight up when surprised); a body drawn as two lines and left unfilled, with a red tie down the middle; single lines for limbs, small ovals for hands and feet; about 4 heads tall, full body in frame.'));
JSON.parse(text);
writeFileSync(file, text);
console.log('profile ok');
EOF
```

Expected: 打印 `profile ok`。`outfits` 清单里的 `glasses` 保留。

- [ ] **Step 4: 改 `rights.json` 的来源记录（设计 §8、§13）**

`usage` 不动（AGENTS.md 第 7 条）。如果 owner 这时已经回答了参考图的来源（设计 §13），`source` 和 `author` 按 owner 的回答写；没回答就照下面写：

```bash
node --input-type=module <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'skills/topic-to-video/assets/host/rights.json';
let text = readFileSync(file, 'utf8');
const old = JSON.parse(text);
const swap = (key, to) => {
  const from = JSON.stringify(old[key]);
  if (text.split(from).length !== 2) throw new Error(`not exactly once: ${key}`);
  text = text.replace(from, JSON.stringify(to));
};
swap('source', 'Drawn by code: skills/topic-to-video/scripts/lib/rig.mjs and ink.mjs with assets/host/manifest.json, exported by tools/export-host.mjs. Since rig_version 4 (2026-11-28) the look (round glasses, ears, nose, three cowlick strands, a two-line body, a red tie and the magnifier) follows a reference image the project owner supplied on 2026-11-27; that image is not in the repository and its origin awaits the owner\'s confirmation. host-ref.png has no text and embeds no third-party art, fonts or reference images; kaomei/stickman-video-director (MIT) was studied for method only.');
swap('author', 'Generated by Claude (AI) at the project owner\'s request on 2026-11-24; redrawn after the owner\'s reference image on 2026-11-28');
swap('note', 'Only the owner changes usage. Copyright protection for AI-generated work differs by jurisdiction. Replaces the anime host 晴 (hare), whose images remain in git history; the look before rig_version 4 (teal scarf, single cowlick) also remains in git history.');
const now = JSON.parse(text);
if (now.usage !== old.usage) throw new Error('usage changed');
writeFileSync(file, text);
console.log('rights ok, usage', now.usage);
EOF
```

Expected: 打印 `rights ok, usage pending`。

- [ ] **Step 5: 改 README、官网介绍和三份 reference（设计 §7.3，措辞见取舍 #11）**

```bash
node --input-type=module <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
const R = 'skills/topic-to-video/references/';
const edits = [
  ['README.md', '黑色墨线，系一条青色围巾，头顶一根会随情绪变形的呆毛', '黑色马克笔线，戴一副大圆眼镜，系一条红领带，头顶三根呆毛会随情绪变形', 1],
  ['README.en.md', 'black ink lines, a teal scarf and a cowlick on top that changes shape with each mood', 'black marker lines, big round glasses, a red tie and three cowlick strands on top that change shape with each mood', 1],
  ['site/index.html', '黑色墨线，空心圆头，椭圆眼睛，头顶一根会随情绪变形的呆毛，脖子上系一条青色围巾。', '黑色马克笔线，圆头上常戴一副大圆眼镜，有耳朵和小钩鼻子，头顶三根呆毛会随情绪变形，身子两条线，系一条红领带。', 1],
  [`${R}storyboard.md`, '手绘墨线，系一条青色围巾，头顶一根呆毛随表情变形', '戴圆眼镜、系红领带，头顶三根呆毛随表情变形', 1],
  [`${R}storyboard.md`, '`glasses`、`hardhat`、`chef_hat`、`apron`，全片一套；用户要求时才写，缺省不穿（场景推荐见 [world.md](world.md)）。', '`hardhat`、`chef_hat`、`apron`，全片一套，用户要求时才写（场景推荐见 [world.md](world.md)）；`glasses` 已常戴，不用写。', 1],
  [`${R}world.md`, '青色围巾和呆毛始终不变', '红领带、圆眼镜和三根呆毛始终不变（眼镜常戴，不用设 `glasses`）', 1],
  [`${R}world.md`, '| `glasses`（或 `none`） |', '| 不穿（`none`） |', 1],
  [`${R}world.md`, '| 实验架、烧瓶、操作台、吊灯 | `glasses` |', '| 实验架、烧瓶、操作台、吊灯 | 不穿（`none`） |', 1],
  [`${R}world.md`, '| 书架、办公桌、百叶窗、挂钟 | `glasses` |', '| 书架、办公桌、百叶窗、挂钟 | 不穿（`none`） |', 1],
  [`${R}prompt-pack.md`, '人物长相和围巾不变', '人物长相和领带不变', 2],
  [`${R}prompt-pack.md`, '人物除头顶一根呆毛和指定服装外不加头发、衣服和身体填色', '人物除头顶三根呆毛、圆眼镜、红领带和指定服装外，不加头发、衣服和配饰，身体不上色', 1],
];
for (const [file, from, to, times] of edits) {
  const text = readFileSync(file, 'utf8');
  const n = text.split(from).length - 1;
  if (n !== times) throw new Error(`${file}: expected ${times}, found ${n}: ${from}`);
  writeFileSync(file, text.split(from).join(to));
}
for (const f of ['storyboard.md', 'world.md', 'prompt-pack.md']) console.log(f, Buffer.byteLength(readFileSync(R + f, 'utf8')));
EOF
```

Expected: 打印 `storyboard.md 10231`、`world.md 10236`、`prompt-pack.md 6843`，都在 10240 以内。`site/index.html` 第 294 行路线图里的“V 形缺口围巾”是历史记录，不改。

- [ ] **Step 6: 改示例提示词包**

`examples/cache-speed/提示词包.md` 里锁定词出现 12 次，旧外形的禁止项和说明各有几种写法，一次换完：

```bash
node --input-type=module <<'EOF'
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const profile = 'skills/topic-to-video/assets/host/profile.json';
const oldLock = JSON.parse(execFileSync('git', ['show', `HEAD:${profile}`], { encoding: 'utf8' })).prompt_lock.zh;
const newLock = JSON.parse(readFileSync(profile, 'utf8')).prompt_lock.zh;
const file = 'examples/cache-speed/提示词包.md';
let text = readFileSync(file, 'utf8');
for (const [from, to, times] of [
  [oldLock, newLock, 12],
  ['人物除头顶一根呆毛、青色围巾和围裙外不加头发、衣服和身体填色', '人物除头顶三根呆毛、圆眼镜、红领带和围裙外，不加头发、衣服和配饰，身体不上色', 2],
  ['除呆毛、青色围巾和围裙外不加头发衣服填色', '除三根呆毛、圆眼镜、红领带和围裙外不加头发、衣服和配饰，身体不上色', 10],
  ['人物长相、围裙和围巾不变', '人物长相、围裙和领带不变', 11],
  ['戴着青色围巾和围裙', '戴着圆眼镜、系着红领带和围裙', 1],
  ['小青头顶呆毛竖直', '小青头顶三根呆毛竖起', 1],
]) {
  const n = text.split(from).length - 1;
  if (n !== times) throw new Error(`expected ${times}, found ${n}: ${from.slice(0, 30)}`);
  text = text.split(from).join(to);
}
writeFileSync(file, text);
console.log('围巾 left:', text.split('围巾').length - 1);
EOF
```

Expected: 打印 `围巾 left: 0`。这一步要在提交 `profile.json` 之前跑，脚本从 `HEAD` 取旧锁定词。

- [ ] **Step 7: 跑测试确认通过**

Run: `node --test tests/look.test.mjs tests/host-rig.test.mjs tests/references.test.mjs tests/budget.test.mjs tests/site.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: 只剩 Global Constraints 里已知的 3 个失败（`host-ref.png matches manifest.json…`、`the host cheatsheet was drawn…`、`the hero host is the inline SVG…`），其余通过。

Run: `grep -rn -e 围巾 -e scarf README.md README.en.md skills examples`
Expected: 没有输出。

- [ ] **Step 8: 跑全部测试**

Run: `npm test 2>&1 | grep -E '^✖|^ℹ (tests|pass|fail)'`
Expected: `fail 4`，只有 Global Constraints 列出的 4 个。

- [ ] **Step 9: 提交**

```bash
git add tests/look.test.mjs tests/host-rig.test.mjs tests/references.test.mjs skills/topic-to-video/assets/host/profile.json skills/topic-to-video/assets/host/rights.json skills/topic-to-video/references/storyboard.md skills/topic-to-video/references/world.md skills/topic-to-video/references/prompt-pack.md README.md README.en.md site/index.html examples/cache-speed/提示词包.md
git commit -m "docs(host): describe the new look in the L0 lock, references, READMEs and site"
```

---

### Task 7: 重新导出参考图、速查图和首页人物，重录金样

**Files:**
- Modify: `tools/export-host.mjs`（`LABELS.glasses`、`hostRefSvg` 的四个动作）
- Test: `tests/host-rig.test.mjs`
- 重新生成：`skills/topic-to-video/assets/host/host-ref.png`、`manifest.json` 的 `ref.sha256`、`site/assets/host-cheatsheet.png`、`site/index.html` 的 `<!-- host:hero -->` 块、`tests/fixtures/golden-16x9.json`

**Interfaces:**
- Consumes: Task 1–5 的画法，Task 6 的 `site/index.html`（导出工具只换 hero 块，介绍段不动）
- Produces: `LABELS.glasses = '圆眼镜（常戴）'`；`hostRefSvg` 第二个动作是 `lean_in` + `curious` + `magnifier`

- [ ] **Step 1: 写失败测试**

`tests/host-rig.test.mjs` 第 7 行的 import 加上 `LABELS`：

```js
import { hostRefSvg, LABELS, svgHash } from '../tools/export-host.mjs';
```

文件末尾追加：

```js
test('host-ref shows 小青 holding the magnifier, and the cheatsheet marks the glasses as always worn', () => {
  assert.ok(hostRefSvg(manifest).includes('data-prop="magnifier"'));
  assert.equal(LABELS.glasses, '圆眼镜（常戴）');
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `node --test tests/host-rig.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: FAIL。新测试和已知的 `host-ref.png matches manifest.json…` 不通过。

- [ ] **Step 3: 改导出工具（设计 §6）**

1. `LABELS` 最后一行：

```js
  glasses: '圆眼镜（常戴）', hardhat: '安全帽', chef_hat: '厨师帽', apron: '围裙',
```

2. `hostRefSvg` 的注释和 `acts`（`think` 换成拿放大镜的 `lean_in`）：

```js
/** host-ref.png: front view standing, four faces, and point, lean_in with the magnifier, walk and cheer. No text. */
```

```js
  const acts = [['point', 'explaining'], ['lean_in', 'curious', 'magnifier'], ['walk', 'happy'], ['cheer', 'proud']]
    .map(([gesture, expr, prop], i) => drawHost(manifest, { gesture, expr, prop, x: 560 + i * 280, ground: 870, seed: `ref-${gesture}` })).join('');
```

- [ ] **Step 4: 导出图片**

Run: `npm run export-host`
Expected: 写出 `host-ref.png`（原型里 122,899 字节）、`site/assets/host-cheatsheet.png`（原型里 412,152 字节），更新 `manifest.json` 的 `ref.sha256` 和 `site/index.html` 的首页人物。

Run: `du -sk skills/topic-to-video/assets/host && wc -c skills/topic-to-video/assets/host/host-ref.png`
Expected: 文件夹约 148 KB（上限 1.2 MB），`host-ref.png` 在 300 KB 以内。

用 Read 打开 `host-ref.png` 和 `site/assets/host-cheatsheet.png` 看一遍：眼镜、耳朵、鼻子、三根呆毛、两条线的身子和红领带都在，第二个动作拿着放大镜，速查图的服装栏写着“圆眼镜（常戴）”。

- [ ] **Step 5: 重录金样**

Run: `UPDATE_GOLDEN=1 node --test tests/golden.test.mjs 2>&1 | grep -E '^ℹ (pass|fail)'`
Expected: `pass 1`。

检查只有画面变了、字幕没变：

```bash
node --input-type=module <<'EOF'
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const file = 'tests/fixtures/golden-16x9.json';
const before = JSON.parse(execFileSync('git', ['show', `HEAD:${file}`], { encoding: 'utf8' }));
const after = JSON.parse(readFileSync(file, 'utf8'));
if (JSON.stringify(Object.keys(before)) !== JSON.stringify(Object.keys(after))) throw new Error('cases differ');
let [changed, same] = [0, 0];
for (const name of Object.keys(before)) {
  if (JSON.stringify(Object.keys(before[name])) !== JSON.stringify(Object.keys(after[name]))) throw new Error(`${name}: keys differ`);
  if (before[name].ass !== after[name].ass) throw new Error(`${name}: ASS changed`);
  for (const key of Object.keys(before[name]).filter((k) => k !== 'ass')) before[name][key] === after[name][key] ? same++ : changed++;
}
console.log(`${Object.keys(before).length} cases, ASS unchanged, ${changed} frames changed, ${same} unchanged`);
EOF
```

Expected: `5 cases, ASS unchanged, 111 frames changed, 18 unchanged`（没有主持人的帧不变）。ASS 一变就停下查原因，不要提交。

- [ ] **Step 6: 跑全部测试**

Run: `npm test 2>&1 | grep -E '^✖|^ℹ (tests|pass|fail)'`
Expected: `fail 0`（原型里共 693 个测试）。

- [ ] **Step 7: 提交**

```bash
git add tools/export-host.mjs tests/host-rig.test.mjs skills/topic-to-video/assets/host/host-ref.png skills/topic-to-video/assets/host/manifest.json site/assets/host-cheatsheet.png site/index.html tests/fixtures/golden-16x9.json
git commit -m "feat(host): export the new 小青 to the reference image, cheatsheet and hero, and re-record the golden frames"
```

---

### Task 8: 用现成配音重渲官网演示视频

**Files:**
- 重新生成：`site/assets/demo.mp4`、`site/assets/demo-poster.jpg`、`site/assets/og.png`
- Test: `tests/site.test.mjs`（已有，不改）

**Interfaces:**
- Consumes: Task 1–7 的画法；`out/demo-site-cache-speed/`（官网现在这版 66.85 秒演示视频的源项目，含 `project.json`、`分镜.md` 和 `audio/` 里 43 个现成配音文件，git 不跟踪，只在主 checkout 里有）
- Produces: 新的演示视频、封面和分享图

- [ ] **Step 1: 复制源项目，不加配音重渲**

`--skip-tts` 让渲染器只用 `audio/` 里现成的配音，不发外部请求（取舍 #10）。

```bash
rm -rf out/demo-x
cp -R out/demo-site-cache-speed out/demo-x
node skills/topic-to-video/scripts/render.mjs out/demo-x --skip-tts
```

Expected: 最后打印的 JSON 里 `"ok": true`、`"issues": 0`，13 个镜头，原型里约 90 秒跑完。

Run: `ffprobe -v error -show_entries format=duration -of csv=p=0 out/demo-x/out/final.mp4`
Expected: `66.85` 左右（和现在官网这版一样长）。

- [ ] **Step 2: 转码，截封面和分享图**

```bash
SRC=out/demo-x/out/final.mp4
ffmpeg -v error -y -i $SRC -vf scale=1280:-2 -c:v libx264 -crf 24 -preset slow -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart site/assets/demo.mp4
ffmpeg -v error -y -ss 46 -i $SRC -frames:v 1 -vf scale=1280:-2 -q:v 4 site/assets/demo-poster.jpg
ffmpeg -v error -y -ss 46 -i $SRC -frames:v 1 -vf "scale=1200:675,crop=1200:630:0:10" site/assets/og.png
ls -l site/assets/demo.mp4 site/assets/demo-poster.jpg site/assets/og.png
```

Expected: `demo.mp4` 约 5.8 MB（上限 8 MB），`demo-poster.jpg` 约 62 KB（上限 200 KB）。

用 Read 打开 `site/assets/demo-poster.jpg` 和 `site/assets/og.png`，确认画面里是新形象的小青，不是空镜头。

- [ ] **Step 3: 跑官网测试**

Run: `node --test tests/site.test.mjs 2>&1 | grep -E '^✖|^ℹ (pass|fail)'`
Expected: `fail 0`。

- [ ] **Step 4: 提交**

```bash
git add site/assets/demo.mp4 site/assets/demo-poster.jpg site/assets/og.png
git commit -m "feat(site): re-render the demo video with the new 小青 from the existing narration"
```

`out/` 不提交。

---

### Task 9: 版本记录和设计文档

**Files:**
- Modify: `CHANGELOG.md`、`AGENTS.md`、`docs/lite/火柴人主持人设计.md`、`docs/lite/小青人设设计.md`、`docs/lite/小青新形象设计.md`

**Interfaces:**
- Consumes: Task 1–8 做完的事（版本记录照实写）
- Produces: v1.2.0 记录；旧设计指向新设计

- [ ] **Step 1: 写 v1.2.0**

在 `CHANGELOG.md` 的 `# 更新记录` 和 `## v1.1.0（2026-11-27）` 之间插入：

```markdown
## v1.2.0（2026-11-28）

### 小青新形象

- **照 owner 的参考图重画小青**：常戴一副大圆眼镜，有耳朵、小钩鼻子和两端带小勾的宽笑嘴；头顶三根呆毛，仍随表情变形、一起弹动；身子改成两条线，里面填纸色，中间系一条红领带（`#e8533a`，深色画风也不变），取代青色围巾；线条改成粗细均匀的马克笔线。
- **放大镜重画**：粗黑镜框、透明镜片和两道反光，反光固定在镜片左上方；参考图 `host-ref.png` 里小青拿着它凑近看。
- **L0 提示词**：`profile.json` 的 `style_lock` 和 `prompt_lock` 换成新外形；`prompt-pack.md` 的禁止项、示例提示词包、README 和官网的介绍跟着改。

### 兼容

- 动作、表情、道具、服装、走位和口型的写法都不变，旧项目不用改；`glasses` 仍有效，画出来和不设一样。
- `rig_version` 升到 4，旧缓存的镜头会重渲一次；官网的参考图、速查图、首页人物和演示视频已重新生成。

```

- [ ] **Step 2: 旧设计和 AGENTS.md 指向新设计**

```bash
node --input-type=module <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
const edits = [
  ['docs/lite/火柴人主持人设计.md', /^(- 关系：.*)$/m, '$1\n- 外形：头、五官、呆毛、围巾、线条和身体画法已由 [小青新形象设计](小青新形象设计.md)（2026-11-28）修订，以该文为准'],
  ['docs/lite/小青人设设计.md', /^(- 关系：.*)$/m, '$1\n- 外形：头、五官、三根呆毛、领带、线条和身体画法以 [小青新形象设计](小青新形象设计.md)（2026-11-28）为准'],
  ['AGENTS.md', 'and for the host by [docs/lite/火柴人主持人设计.md](docs/lite/火柴人主持人设计.md)', 'and for the host by [docs/lite/火柴人主持人设计.md](docs/lite/火柴人主持人设计.md); the host\'s current look is in [docs/lite/小青新形象设计.md](docs/lite/小青新形象设计.md)'],
  ['docs/lite/小青新形象设计.md', '- 状态：owner 2026-11-28 审阅通过，待实施；实施计划见 [X 小青新形象实施计划](X小青新形象实施计划.md)', '- 状态：已实现（v1.2.0），待 owner 验收；设计由 owner 2026-11-28 审阅通过，实施见 [X 小青新形象实施计划](X小青新形象实施计划.md)'],
];
for (const [file, from, to] of edits) {
  const text = readFileSync(file, 'utf8');
  const n = typeof from === 'string' ? text.split(from).length - 1 : (text.match(new RegExp(from.source, 'gm')) ?? []).length;
  if (n !== 1) throw new Error(`${file}: found ${n}`);
  writeFileSync(file, text.replace(from, to));
}
console.log('docs ok');
EOF
```

Expected: 打印 `docs ok`。

- [ ] **Step 3: 跑全部测试**

Run: `npm test 2>&1 | grep -E '^✖|^ℹ (tests|pass|fail)'`
Expected: `fail 0`。

- [ ] **Step 4: 提交**

```bash
git add CHANGELOG.md AGENTS.md docs/lite/火柴人主持人设计.md docs/lite/小青人设设计.md docs/lite/小青新形象设计.md
git commit -m "docs: record v1.2.0 and point the older host designs to the new look"
```

---

### Task 10: 验收

**Files:**
- 不改文件（Step 6 在 owner 验收后才改）

**Interfaces:**
- Consumes: 整个分支
- Produces: 给 owner 的中文汇报和评审图

- [ ] **Step 1: 全部测试和预算**

Run: `npm test 2>&1 | grep -E '^✖|^ℹ (tests|pass|fail)'`
Expected: `fail 0`。

Run: `find skills/topic-to-video -type f -not -path '*/node_modules/*' | wc -l && du -sk skills/topic-to-video/assets/host && wc -c skills/topic-to-video/references/*.md && wc -l skills/topic-to-video/references/*.md`
Expected: 41 个文件；`assets/host` 在 1.2 MB 以内；每份 reference 不超过 10240 字节、250 行。

- [ ] **Step 2: 评审图**

Run: `npm run review-host`
Expected: `out/review/` 下写出 1080p/540p 评审帧、H.264 往返帧和对照图。

用 Read 逐张看：
- 540p 下眼镜后面的眼睛和嘴看得清；
- 9 种表情彼此分得开，三根呆毛的 5 种形状分得开；
- 剪影图（领带和马克笔色都涂黑）里一眼还能认出是小青；
- 和 owner 的参考图比，眼镜、三根呆毛、鼻子、笑嘴、两条线的身子和红领带都对得上。

- [ ] **Step 3: `usage` 没动**

Run: `git diff main -- skills/topic-to-video/assets/host/rights.json | grep usage`
Expected: 没有输出。

- [ ] **Step 4（可选）: 用 `a-share-rally` 看几帧**

`a-share-rally/` 是 owner 的项目，不提交。复制到 `out/` 下，用它现有的配音加 `--skip-tts` 渲几个镜头看看新形象在竖屏里的样子；没有现成配音就跳过这一步，不重新配音。

- [ ] **Step 5: 向 owner 汇报**

用中文汇报：做了什么、测试和预算结果、本计划“原型里定下的取舍”表里的 11 处、执行中新增的取舍；附上 `host-ref.png`、速查图、演示视频封面和几张评审图；提出两件待 owner 决定的事：
- 参考图的来源（设计 §13），决定 `rights.json` 的 `source` 和 `author` 怎么写；
- `main` 上还留着 `docs/lite/C字幕与转场实施计划.md`，按 AGENTS.md 应该移除。

不 push，不合并。

- [ ] **Step 6: owner 验收后**

只在 owner 明确验收后做：
1. `docs/lite/小青新形象设计.md` 第 4 行改成 `- 状态：已实现并验收（v1.2.0）；实施计划已按 AGENTS.md 从 main 移除，见 git 历史`。
2. 删除本计划 `docs/lite/X小青新形象实施计划.md`。
3. 如果 owner 同意，把 `docs/lite/字幕与转场设计.md` 第 4 行里指向 C 计划的链接改成“实施计划已按 AGENTS.md 从 main 移除，见 git 历史”，再删除 `docs/lite/C字幕与转场实施计划.md`。
4. `npm test` 通过后提交：

```bash
git add -A docs/lite
git commit -m "docs(lite): mark the new look accepted and remove the finished plans"
```

合并和 push 等 owner 说。
