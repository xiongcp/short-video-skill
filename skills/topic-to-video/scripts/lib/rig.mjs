// The stick-figure host 小青: skeleton, poses, views, faces, emotion symbols and props, drawn as SVG
// (火柴人主持人设计 §3–§6). Pure functions without dependencies; every shape comes from manifest.json and a seed,
// so the same input draws the same SVG. Motion, inverse kinematics and tweening come in S2.

import { chaikin, circlePoints, inkStroke, markerFill, num, pathData, resample } from './ink.mjs';
import { resolveStyle } from './world.mjs';

export const JOINTS = ['pelvis', 'waist', 'chest', 'neck', 'head', 'l_shoulder', 'l_elbow', 'l_wrist', 'r_shoulder', 'r_elbow', 'r_wrist',
  'l_hip', 'l_knee', 'l_ankle', 'r_hip', 'r_knee', 'r_ankle'];
export const VIEWS = ['front', 'three_quarter', 'side'];
// Poses are written for a host facing right. The acting hand (point, present, tap, pointer, magnifier) is the left one,
// which is the near hand in the side views and the hand on the right of the screen in the front view.
export const ACTING = 'l';
export const OTHER = 'r';

const RAD = Math.PI / 180;
const step = ([x, y], deg, len) => [x + Math.cos(deg * RAD) * len, y + Math.sin(deg * RAD) * len];
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Angles clamped to the ranges in manifest.joints; a joint left out is 0. */
export function clampAngles(manifest, angles = {}) {
  return Object.fromEntries(JOINTS.map((name) => {
    const [lo, hi] = manifest.joints[name].range;
    return [name, Math.min(hi, Math.max(lo, angles[name] ?? 0))];
  }));
}

/** A gesture's pose from manifest.poses, following an alias such as point_right → point; walk is the key pose of
 *  manifest.motions.walk (the walk itself is procedural, S2). */
export function resolvePose(manifest, gesture) {
  const hasPose = typeof gesture === 'string' && manifest.poses && Object.hasOwn(manifest.poses, gesture);
  const hasMotion = typeof gesture === 'string' && manifest.motions && Object.hasOwn(manifest.motions, gesture);
  const pose = hasPose ? manifest.poses[gesture] : (hasMotion ? manifest.motions[gesture]?.key : undefined);
  if (!pose) throw new Error(`unknown gesture ${gesture}`);
  return pose.alias ? resolvePose(manifest, pose.alias) : pose;
}

/** The angles a gesture draws with in a view: the pose's angles, its overrides for that view (view_angles),
 *  and, when the other hand holds a prop, that arm's angles from manifest.props. */
export function poseAngles(manifest, gesture, prop, view) {
  const pose = resolvePose(manifest, gesture);
  const viewKey = view ?? pose.view;
  const viewOverrides = typeof viewKey === 'string' && pose.view_angles && Object.hasOwn(pose.view_angles, viewKey) ? pose.view_angles[viewKey] : {};
  const angles = { ...pose.angles, ...viewOverrides };
  const held = typeof prop === 'string' && manifest.props && Object.hasOwn(manifest.props, prop) ? manifest.props[prop] : undefined;
  if (held?.hand === 'other') for (const [joint, deg] of Object.entries(held.arm)) angles[`${OTHER}_${joint}`] = deg;
  return angles;
}

/**
 * Joint positions in px. Angles are in degrees from the parent bone (manifest.joints); positive bends forward,
 * or outward for the arms and legs in the front view. facing −1 mirrors the figure to face left. x is the pelvis;
 * the lowest foot, or the pelvis when sitting, touches `ground`, raised by `lift` × H.
 * @returns {{ points: Record<string, number[]>, dirs: Record<string, number>, H: number, R: number, view: string, facing: number }}
 */
export function forwardKinematics(manifest, angles, { view = 'front', facing = 1, x = 0, ground = 0, lift = 0, seatY = null } = {}) {
  const H = manifest.height_px;
  const a = clampAngles(manifest, angles);
  const len = (joint) => manifest.joints[joint].length * H;
  const p = { pelvis: [0, 0] };
  const d = {};
  d.spine_low = -90 + a.pelvis + a.waist;
  p.spine_mid = step(p.pelvis, d.spine_low, len('waist'));
  d.spine_up = d.spine_low + a.chest;
  p.neck_base = step(p.spine_mid, d.spine_up, len('chest'));
  d.neck = d.spine_up + a.neck;
  p.head_base = step(p.neck_base, d.neck, len('neck'));
  d.head = d.neck + a.head;
  p.head_center = step(p.head_base, d.head, len('head') / 2);
  const sole = (manifest.figure.foot[1] * H) / 2;
  const hasSeat = seatY !== null && seatY !== undefined && Number.isFinite(seatY);
  const dySeat = hasSeat ? seatY - lift * H : null;
  const clampSeatFeet = hasSeat && Number.isFinite(ground) && ground > dySeat + sole;
  const maxRelY = clampSeatFeet ? ground - dySeat - sole : Infinity;

  for (const s of ['l', 'r']) {
    const o = view === 'front' && s === 'r' ? -1 : 1; // which way "forward" turns this limb
    d[`${s}_upper_arm`] = d.spine_up + 180 - o * a[`${s}_shoulder`];
    p[`${s}_elbow`] = step(p.neck_base, d[`${s}_upper_arm`], len(`${s}_shoulder`));
    d[`${s}_forearm`] = d[`${s}_upper_arm`] - o * a[`${s}_elbow`];
    p[`${s}_wrist`] = step(p[`${s}_elbow`], d[`${s}_forearm`], len(`${s}_elbow`));
    d[`${s}_hand`] = d[`${s}_forearm`] - o * a[`${s}_wrist`];
    p[`${s}_hand`] = step(p[`${s}_wrist`], d[`${s}_hand`], len(`${s}_wrist`));

    let hipDeg = a[`${s}_hip`];
    let kneeDeg = a[`${s}_knee`];
    let ankleDeg = a[`${s}_ankle`];
    const computeLeg = () => {
      d[`${s}_thigh`] = 90 + a.pelvis - o * hipDeg;
      p[`${s}_knee`] = step(p.pelvis, d[`${s}_thigh`], len(`${s}_hip`));
      d[`${s}_shin`] = d[`${s}_thigh`] + o * kneeDeg;
      p[`${s}_ankle`] = step(p[`${s}_knee`], d[`${s}_shin`], len(`${s}_knee`));
      d[`${s}_foot`] = d[`${s}_shin`] - o * (90 + ankleDeg);
      p[`${s}_toe`] = step(p[`${s}_ankle`], d[`${s}_foot`], len(`${s}_ankle`) * manifest.views[view].foot_scale);
    };
    computeLeg();
    if (clampSeatFeet && (p[`${s}_ankle`][1] > maxRelY || p[`${s}_toe`][1] > maxRelY)) {
      const [hipLo, hipHi] = manifest.joints[`${s}_hip`].range;
      const [kneeLo, kneeHi] = manifest.joints[`${s}_knee`].range;
      const [ankleLo, ankleHi] = manifest.joints[`${s}_ankle`].range;
      const L_thigh = len(`${s}_hip`);
      const L_shin = len(`${s}_knee`);
      const sinThigh = Math.max(-1, Math.min(1, (maxRelY - L_shin) / L_thigh));
      const thAngle = Math.asin(sinThigh) / RAD;
      const desiredThigh = o === 1 ? thAngle : 180 - thAngle;
      hipDeg = Math.min(hipHi, Math.max(hipLo, o === 1 ? (90 + a.pelvis - desiredThigh) : (desiredThigh - (90 + a.pelvis))));
      const dThigh = 90 + a.pelvis - o * hipDeg;
      const kneePt = step(p.pelvis, dThigh, L_thigh);
      const sinShin = Math.max(-1, Math.min(1, (maxRelY - kneePt[1]) / L_shin));
      const shAngle = Math.asin(sinShin) / RAD;
      const desiredShin = kneePt[1] + L_shin <= maxRelY ? 90 : (o === 1 ? shAngle : 180 - shAngle);
      kneeDeg = Math.min(kneeHi, Math.max(kneeLo, o * (desiredShin - dThigh)));
      const dShin = dThigh + o * kneeDeg;
      const idealAnkle = o === 1 ? dShin - 90 : 90 - dShin;
      ankleDeg = Math.min(ankleHi, Math.max(ankleLo, idealAnkle));
      computeLeg();
    }
  }
  const lowest = Math.max(p.pelvis[1], ...['l_ankle', 'l_toe', 'r_ankle', 'r_toe'].map((k) => p[k][1] + sole));
  const dy = hasSeat ? dySeat : ground - lowest - lift * H;
  const points = Object.fromEntries(Object.entries(p).map(([k, [px, py]]) => [k, [x + facing * px, py + dy]]));
  const dirs = Object.fromEntries(Object.entries(d).map(([k, deg]) => [k, facing === 1 ? deg : 180 - deg]));
  return { points, dirs, H, R: len('head') / 2, view, facing };
}

/** Where a held prop goes: its grip point sits on the hand's center and the prop turns with the hand. */
export function propTransform(manifest, fk, prop) {
  if (typeof prop !== 'string' || !manifest.props || !Object.hasOwn(manifest.props, prop)) throw new Error(`unknown prop ${prop}`);
  const side = manifest.props[prop].hand === 'acting' ? ACTING : OTHER;
  const [x, y] = mid(fk.points[`${side}_wrist`], fk.points[`${side}_hand`]);
  const [gx, gy] = manifest.props[prop].grip.map((v) => v * fk.H);
  return { x, y, angle: fk.dirs[`${side}_hand`], grip: [gx, gy], side };
}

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

// ---- drawing ----

const ellipse = (cx, cy, rx, ry, deg, fill, extra = '') =>
  `<ellipse${extra} cx="${num(cx)}" cy="${num(cy)}" rx="${num(rx)}" ry="${num(ry)}" transform="rotate(${num(deg)} ${num(cx)} ${num(cy)})" fill="${fill}"/>`;

function pen(ctx, name, points, width = ctx.width, color = ctx.ink, opts = {}) {
  return `<path data-part="${name}" d="${inkStroke(points, { seed: `${ctx.seed}:${name}`, width, wobble: ctx.wobble, ...opts }).d}" fill="${color}"/>`;
}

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
  const [gx, gy] = gaze ? [gaze[0] * R, gaze[1] * R] : [0, 0];
  const parts = [];
  const eyes = v.eyes.map((u, i) => {
    const scale = e.eye_scale?.[i] ?? 1;
    const [bx, by] = at(u, f.eye_y);
    const [cx, cy] = [bx + gx, by + gy];
    const k = scale * fs * R;
    if (blink >= 0.5) return pen(ctx, `eye${i}`, [[cx - 0.08 * k, cy], [cx + 0.08 * k, cy]], line);
    const inward = u < 0 ? 1 : -1;
    switch (e.eyes) {
      case 'oval': return ellipse(cx, cy, 0.075 * k, 0.12 * k, 0, ctx.ink);
      case 'narrow': return ellipse(cx, cy, 0.08 * k, 0.07 * k, 0, ctx.ink);
      case 'tall': return ellipse(cx, cy, 0.075 * k, 0.16 * k, 0, ctx.ink);
      case 'arc': return pen(ctx, `eye${i}`, [[cx - 0.1 * k, cy + 0.04 * k], [cx, cy - 0.06 * k], [cx + 0.1 * k, cy + 0.04 * k]], line);
      case 'caret': return pen(ctx, `eye${i}`, [[cx - inward * 0.08 * k, cy - 0.08 * k], [cx + inward * 0.07 * k, cy], [cx - inward * 0.08 * k, cy + 0.08 * k]], line);
      case 'star': return `<path data-eye="star" d="${pathData(Array.from({ length: 8 }, (_, j) => step([cx, cy], -90 + j * 45, (j % 2 ? 0.06 : 0.17) * k)), true)}" fill="${ctx.ink}"/>`;
      case 'half': return `<path d="M${num(cx - 0.09 * k)} ${num(cy)}A${num(0.09 * k)} ${num(0.07 * k)} 0 0 0 ${num(cx + 0.09 * k)} ${num(cy)}Z" fill="${ctx.ink}"/>`;
      default: throw new Error(`unknown eyes ${e.eyes}`);
    }
  });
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
  v.eyes.forEach((u, i) => {
    const inward = u < 0 ? 1 : -1;
    const raise = (e.brow.lift * ctx.H) / R + (i === 0 ? 1 : -0.5) * ((e.brow.asym ?? 0) * ctx.H) / R;
    const [cx, cy] = at(u, f.brow_y - raise);
    const t = inward * e.brow.angle * RAD;
    const end = (sign) => [cx + sign * 0.13 * fs * R * Math.cos(t), cy + sign * 0.13 * fs * R * Math.sin(t)];
    parts.push(pen(ctx, `brow${i}`, [end(-1), [cx, cy - 0.025 * fs * R], end(1)], line, ctx.ink, { smooth: 1 }));
  });
  const [mx, my] = at(v.mouth.x, f.mouth_y);
  const m = (u, w) => [mx + u * fs * v.mouth.width * R, my + w * fs * R];
  // A short tick at each end of the smile; sign 1 is the left end.
  const tick = ([x, y], sign) => pen(ctx, `mouth_tick${sign > 0 ? 0 : 1}`, [[x - sign * 0.06 * R, y - 0.05 * R], [x + sign * 0.02 * R, y + 0.03 * R]], line);
  const mouth = {
    smile: () => pen(ctx, 'mouth', [m(-0.2, 0), m(0, 0.14), m(0.2, 0)], line, ctx.ink, { smooth: 2 }) + tick(m(-0.2, 0), 1) + tick(m(0.2, 0), -1),
    line: () => pen(ctx, 'mouth', [m(-0.14, 0.02), m(0.14, 0.02)], line),
    grin: () => `<path d="M${num(m(-0.2, 0)[0])} ${num(my)}L${num(m(0.2, 0)[0])} ${num(my)}Q${num(m(0.2, 0.26)[0])} ${num(m(0, 0.26)[1])} ${num(mx)} ${num(m(0, 0.26)[1])}Q${num(m(-0.2, 0)[0])} ${num(m(0, 0.26)[1])} ${num(m(-0.2, 0)[0])} ${num(my)}Z" fill="${ctx.ink}"/>`,
    o: () => ellipse(mx, my + 0.03 * fs * R, 0.055 * fs * v.mouth.width * R, 0.065 * fs * R, 0, ctx.ink),
    gasp: () => ellipse(mx, my + 0.05 * fs * R, 0.1 * fs * v.mouth.width * R, 0.15 * fs * R, 0, ctx.ink),
    wave: () => pen(ctx, 'mouth', [m(-0.17, 0.02), m(-0.085, -0.02), m(0, 0.02), m(0.085, -0.02), m(0.17, 0.02)], line),
    teeth: () => [pen(ctx, 'mouth', [m(-0.17, -0.05), m(0.17, -0.05), m(0.17, 0.08), m(-0.17, 0.08), m(-0.17, -0.05)], line),
      pen(ctx, 'teeth', [m(-0.17, 0.015), m(0.17, 0.015)], line)].join(''),
    smirk: () => pen(ctx, 'mouth', [m(-0.13, 0.03), m(0.05, 0.04), m(0.17, -0.05)], line),
  }[e.mouth];
  if (!mouth) throw new Error(`unknown mouth ${e.mouth}`);
  if (mouthOpen > 0.04) {
    const ls = ctx.manifest.lipsync ?? { open_max: 0.16, width: [0.12, 0.22] };
    const rx = (ls.width[0] + (ls.width[1] - ls.width[0]) * Math.max(0, Math.min(1, mouthWidth))) * fs * R;
    const ry = Math.max(0.03, mouthOpen * ls.open_max) * fs * R;
    parts.push(ellipse(mx, my + 0.04 * fs * R, rx, ry, 0, ctx.ink, ' data-mouth-open="1"'));
  } else {
    parts.push(mouth());
  }
  return parts.join('');
}

// Emotion symbols beside the head; they follow the head but are never mirrored, so a ? still reads as a ?.
function symbol(base, name, [cx, cy], facing) {
  const ctx = { ...base, wobble: base.wobble * 0.2 };
  const R = ctx.R;
  const back = -facing;
  const at = (u, w) => [cx + u * R, cy + w * R];
  const line = ctx.lines.symbol;
  const k = ctx.manifest.figure.symbol_scale ?? 1;
  const grow = ([ax, ay], svg) => (k === 1 ? svg : `<g transform="translate(${num(ax)} ${num(ay)}) scale(${k}) translate(${num(-ax)} ${num(-ay)})">${svg}</g>`);
  switch (name) {
    case 'question': {
      const [x, y] = at(back * 1.3, -0.95);
      const s = 0.45 * R;
      const hook = [[-0.5, -0.35], [-0.35, -0.75], [0, -0.9], [0.4, -0.75], [0.5, -0.4], [0.2, -0.1], [0, 0.1], [0, 0.35]].map(([u, w]) => [x + u * s, y + w * s]);
      return grow([x, y], `<g data-symbol="question">${pen(ctx, 'question', hook, line)}${ellipse(x, y + 0.75 * s, 0.13 * s, 0.13 * s, 0, ctx.ink)}</g>`);
    }
    case 'exclaim':
      return grow([cx, cy], `<g data-symbol="exclaim">${[-125, -90, -55].map((deg, i) => pen(ctx, `exclaim${i}`, [step([cx, cy], deg, 1.25 * R), step([cx, cy], deg, 1.6 * R)], line)).join('')}</g>`);
    case 'sweat': {
      const [x, y] = at(back * 1.05, -0.45);
      const s = 0.28 * R;
      const drop = `M${num(x)} ${num(y - s)}C${num(x + 0.9 * s)} ${num(y + 0.2 * s)} ${num(x + 0.6 * s)} ${num(y + s)} ${num(x)} ${num(y + s)}C${num(x - 0.6 * s)} ${num(y + s)} ${num(x - 0.9 * s)} ${num(y + 0.2 * s)} ${num(x)} ${num(y - s)}Z`;
      return grow([x, y], `<g data-symbol="sweat"><path d="${drop}" fill="${ctx.accent}" stroke="${ctx.ink}" stroke-width="${num(ctx.lines.fine[0])}"/></g>`);
    }
    case 'shake':
      return grow([cx, cy], `<g data-symbol="shake">${[-1, 1].flatMap((side) => [1.25, 1.45].map((r, i) => {
        const pts = [-25, -10, 5].map((deg) => step([cx, cy], side === 1 ? deg : 180 - deg, r * R));
        return pen(ctx, `shake${side}${i}`, pts, line);
      })).join('')}</g>`);
    case 'sparkle': {
      const [x, y] = at(back * 1.15, -0.95);
      const star = Array.from({ length: 8 }, (_, i) => step([x, y], -90 + i * 45, (i % 2 ? 0.1 : 0.34) * R));
      return grow([x, y], `<g data-symbol="sparkle"><path d="${pathData(star, true)}" fill="${ctx.accent}"/></g>`);
    }
    default: throw new Error(`unknown symbol ${name}`);
  }
}

// Props in their own frame: x runs along the hand, the grip (manifest.props[name].grip) is where the hand holds it;
// `angle` is the hand's direction on screen, for marks that must not turn with the hand.
function propShape(ctx, name, angle = 0) {
  const H = ctx.H;
  const u = (v) => v * H;
  const line = ctx.lines.prop;
  const rect = (x0, y0, x1, y1) => [[u(x0), u(y0)], [u(x1), u(y0)], [u(x1), u(y1)], [u(x0), u(y1)], [u(x0), u(y0)]];
  const fill = (pts, color, key) => `<path d="${markerFill(pts, { seed: `${ctx.seed}:${key}`, shift: H * 0.004 })}" fill="${color}"/>`;
  const ring = (cx, cy, r, key) => circlePoints(u(cx), u(cy), u(r), { seed: `${ctx.seed}:${key}`, overdraw: 0.3, count: 32 });
  switch (name) {
    case 'pointer':
      return pen(ctx, 'pointer', [[u(-0.02), 0], [u(0.3), 0]], ctx.lines.fine) + ellipse(u(0.3), 0, u(0.012), u(0.012), 0, ctx.markers.red);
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
    case 'phone':
      return fill(rect(0.012, -0.022, 0.085, 0.022), ctx.markers.teal, 'screen') + pen(ctx, 'phone', rect(0, -0.03, 0.1, 0.03), line);
    case 'doc':
      return pen(ctx, 'doc', [[u(0), u(-0.045)], [u(0.13), u(-0.045)], [u(0.13), u(0.025)], [u(0.11), u(0.045)], [u(0), u(0.045)], [u(0), u(-0.045)]], line)
        + [-0.02, 0, 0.02].map((y, i) => pen(ctx, `doc-line${i}`, [[u(0.03), u(y)], [u(0.1), u(y)]], ctx.lines.fine)).join('');
    case 'bulb':
      return fill(ring(0.1, 0, 0.045, 'bulb-fill'), ctx.markers.yellow, 'glass') + pen(ctx, 'bulb', ring(0.1, 0, 0.047, 'bulb'), line)
        + pen(ctx, 'bulb-base', rect(0.02, -0.02, 0.055, 0.02), line);
    case 'question': {
      const board = rect(0.12, -0.055, 0.23, 0.055);
      const glyph = [[-0.5, -0.35], [-0.35, -0.75], [0, -0.9], [0.4, -0.75], [0.5, -0.4], [0.2, -0.1], [0, 0.1], [0, 0.35]]
        .map(([gx, gy]) => [u(0.175) - gy * u(0.045), gx * u(0.045)]);
      return pen(ctx, 'stick', [[u(-0.01), 0], [u(0.12), 0]], line) + fill(board, ctx.markers.yellow, 'board') + pen(ctx, 'board', board, line)
        + pen(ctx, 'glyph', glyph, line) + ellipse(u(0.175) - 0.75 * u(0.045), 0, u(0.006), u(0.006), 0, ctx.ink);
    }
    default: throw new Error(`unknown prop ${name}`);
  }
}

// Hats in the head frame (R = 1, facing right, −y up); the 呆毛 is drawn after them, out of the crown.
function hatShape(ctx, name) {
  const o = ctx.manifest.outfits[name];
  const P = (pts) => pts.map(([u, v]) => [u * ctx.R, v * ctx.R]);
  const fill = (pts, color, key) => `<path d="${markerFill(P(pts), { seed: `${ctx.seed}:${key}`, shift: ctx.H * 0.003 })}" fill="${color}"/>`;
  const outline = (pts, key) => `<path d="${pathData(P(pts), true)}" fill="none" stroke="${ctx.ink}" stroke-width="${num(ctx.lines.fine[1])}" stroke-linejoin="round" data-part="${key}"/>`;
  if (name === 'hardhat') {
    const dome = Array.from({ length: 13 }, (_, i) => [Math.cos(Math.PI + (i * Math.PI) / 12) * o.half, o.brim + Math.sin(Math.PI + (i * Math.PI) / 12) * (o.brim - o.crown)]);
    return `<g data-outfit="hardhat">${fill(dome, ctx.markers[o.marker], 'hardhat_fill')}${outline(dome, 'hardhat')}`
      + `${pen(ctx, 'hardhat_brim', P([[-o.half - 0.15, o.brim], [o.front, o.brim]]), ctx.width)}${pen(ctx, 'hardhat_ridge', P([[0, o.crown], [0.08, o.brim - 0.08]]), ctx.lines.fine)}</g>`;
  }
  if (name === 'chef_hat') {
    const ring = (u, v) => Array.from({ length: 25 }, (_, j) => [u + Math.cos((j / 24) * 2 * Math.PI) * o.puff, v + Math.sin((j / 24) * 2 * Math.PI) * o.puff]);
    const band = [[-o.half, o.band[0]], [o.half, o.band[0]], [o.half, o.band[1]], [-o.half, o.band[1]]];
    const puffs = o.puffs.map(([u, v], i) => fill(ring(u, v), o.fill, `chef_puff${i}_fill`) + outline(ring(u, v), `chef_puff${i}`)).join('');
    return `<g data-outfit="chef_hat">${puffs}${fill(band, o.fill, 'chef_band_fill')}${outline(band, 'chef_band')}</g>`;
  }
  return '';
}

// The apron hangs from the chest to the thighs along the spine and turns with the torso.
function apronShape(ctx, fk) {
  const o = ctx.manifest.outfits.apron;
  const { points: p, H, view } = fk;
  const len = Math.hypot(p.neck_base[0] - p.pelvis[0], p.neck_base[1] - p.pelvis[1]);
  const a = [(p.neck_base[0] - p.pelvis[0]) / len, (p.neck_base[1] - p.pelvis[1]) / len];
  const n = [-a[1], a[0]];
  const wide = ctx.manifest.views[view].body_width;
  const top = [p.pelvis[0] + a[0] * len * o.from, p.pelvis[1] + a[1] * len * o.from];
  const bottom = [p.pelvis[0] - a[0] * o.below * H, p.pelvis[1] - a[1] * o.below * H];
  const [wt, wb] = o.width.map((w) => w * H * wide);
  const quad = [[top[0] + n[0] * wt, top[1] + n[1] * wt], [top[0] - n[0] * wt, top[1] - n[1] * wt], [bottom[0] - n[0] * wb, bottom[1] - n[1] * wb], [bottom[0] + n[0] * wb, bottom[1] + n[1] * wb]];
  return `<g data-outfit="apron"><path d="${markerFill(quad, { seed: `${ctx.seed}:apron_fill`, shift: H * 0.003 })}" fill="${ctx.markers[o.marker]}"/>`
    + `<path data-part="apron" d="${pathData(quad, true)}" fill="none" stroke="${ctx.ink}" stroke-width="${num(ctx.lines.fine[1])}" stroke-linejoin="round"/>`
    + `${pen(ctx, 'apron_strap', [quad[0], p.neck_base, quad[1]], ctx.lines.fine)}</g>`;
}

// Stretch (k > 1) or squash (k < 1) points along the head's axis, keeping its area.
function squash(points, [cx, cy], headDir, k) {
  if (k === 1) return points;
  const a = (headDir + 90) * RAD;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return points.map(([x, y]) => {
    const [u, w] = [((x - cx) * c + (y - cy) * s) / k, (-(x - cx) * s + (y - cy) * c) * k];
    return [cx + u * c - w * s, cy + u * s + w * c];
  });
}

function heldProp(ctx, fk, prop) {
  const t = propTransform(ctx.manifest, fk, prop);
  return `<g data-prop="${prop}" transform="translate(${num(t.x)} ${num(t.y)}) rotate(${num(t.angle)}) translate(${num(-t.grip[0])} ${num(-t.grip[1])})">${propShape(ctx, prop, t.angle)}</g>`;
}

/**
 * SVG for the host at one moment, as a <g> to place in a 1920×1080 frame (or any frame in px).
 * state: { gesture, expr, view?, facing = 1, x, ground, prop?, blink = 0, theme = 'light', style?, seed, outfit = 'none',
 *   ahoge?: { fromExpr, mix, bend }, headStretch = 0, spark = 0 }
 * view defaults to the pose's own view; seed keeps the ink lines fixed within a shot (use the shot ID).
 */
export function drawHost(manifest, state) {
  const {
    gesture, expr, facing = 1, x = 0, ground = 0, blink = 0, theme = 'light', style = undefined, seed = 'host',
    angles = null, lift = null, seatY = null, mouthOpen = 0, mouthWidth = 0.5, gaze = null, tieAngle = 0, hands = null, symbolOpacity = 1,
    outfit = 'none', ahoge = null, headStretch = 0, spark = 0,
  } = state;
  const prop = state.prop === 'none' ? undefined : state.prop; // the prop cue's none puts the prop down
  if (typeof expr !== 'string' || !manifest.expressions || !Object.hasOwn(manifest.expressions, expr)) throw new Error(`unknown expression ${expr}`);
  if (prop !== undefined && (typeof prop !== 'string' || !manifest.props || !Object.hasOwn(manifest.props, prop))) throw new Error(`unknown prop ${prop}`);
  let resolvedStyle;
  try {
    resolvedStyle = resolveStyle(style ?? theme);
  } catch (err) {
    if (style != null) throw err;
    throw new Error(`unknown theme ${theme}`);
  }
  const bodyInk = manifest.ink.body[resolvedStyle.palette.isDark ? 'dark' : 'light'];
  if (!bodyInk) throw new Error(`unknown theme ${theme}`);
  if (outfit !== 'none' && (typeof outfit !== 'string' || !manifest.outfits || !Object.hasOwn(manifest.outfits, outfit))) throw new Error(`unknown outfit ${outfit}`);
  const pose = resolvePose(manifest, gesture);
  const view = state.view ?? pose.view;
  if (typeof view !== 'string' || !manifest.views || !Object.hasOwn(manifest.views, view)) throw new Error(`unknown view ${view}`);
  const fk = forwardKinematics(manifest, angles ?? poseAngles(manifest, gesture, prop, view), { view, facing, x, ground, lift: lift ?? pose.lift ?? 0, seatY });
  const { points: p, dirs, H, R } = fk;
  const defaultLines = { face: [0.008, 0.011], symbol: [0.009, 0.013], prop: [0.012, 0.016], fine: [0.0075, 0.01], tie: [0.012, 0.012] };
  const rawLines = { ...defaultLines, ...(manifest.ink.lines ?? {}) };
  const ctx = {
    manifest, seed, H, R, ink: bodyInk, paper: resolvedStyle.palette.paper, accent: manifest.ink.accent, tie: manifest.ink.tie, markers: manifest.ink.markers,
    width: manifest.ink.width.map((w) => w * H),
    lines: Object.fromEntries(Object.entries(rawLines).map(([k, w]) => [k, w.map((v) => v * H)])),
    wobble: manifest.ink.wobble * H,
  };
  const [fw, fh] = manifest.figure.foot.map((v) => (v * H) / 2);
  const origin = (pt) => `style="transform-origin:${num(pt[0])}px ${num(pt[1])}px"`;
  const drawHand = (s) => {
    const type = hands?.[s] ?? pose.hands?.[s] ?? (pose.finger && s === ACTING ? 'point' : 'fist');
    const spec = (typeof type === 'string' && manifest.figure.hands && Object.hasOwn(manifest.figure.hands, type))
      ? manifest.figure.hands[type]
      : { size: manifest.figure.hand };
    const [hw, hh] = spec.size.map((v) => (v * H) / 2);
    const center = mid(p[`${s}_wrist`], p[`${s}_hand`]);
    const dir = dirs[`${s}_hand`];
    let extra = '';
    if (type === 'point') {
      extra = pen(ctx, `${s}_finger`, [p[`${s}_hand`], step(p[`${s}_hand`], dir, manifest.figure.finger * H)], ctx.lines.prop);
    } else if (type === 'open') {
      const baseDir = facing === 1 ? dir : 180 - dir;
      const [a, b] = [baseDir - 40, baseDir + 40];
      const sinDiff = Math.sin(a * RAD) - Math.sin(b * RAD);
      const unmirrored = Math.abs(sinDiff) > 1e-6 ? (sinDiff < 0 ? a : b) : (s === ACTING ? a : b);
      const thumbDeg = facing === 1 ? unmirrored : 180 - unmirrored;
      extra = pen(ctx, `${s}_thumb`, [center, step(center, thumbDeg, spec.thumb * H)], ctx.lines.fine);
    }
    return `<g data-hand="${type}">${ellipse(center[0], center[1], hw, hh, dir, ctx.ink)}${extra}</g>`;
  };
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
  // Within 0.04 H of the middle the root slides between the two sides, so a limb crossing over does not jump:
  // -1 is the left side on screen, 1 the right.
  const sideOf = (s, joint, from) => {
    const k = Math.max(0, Math.min(1, (p[`${s}_${joint}`][0] - from[0] + 0.04 * H) / (0.08 * H)));
    return k * k * (3 - 2 * k) * 2 - 1;
  };
  const top = Math.round(spine.length * b.shoulder);
  const shoulders = [edges[0][top], edges[1][top]].sort((u, v) => u[0] - v[0]);
  const arm = (s) => {
    const holds = prop && propTransform(manifest, fk, prop).side === s ? heldProp(ctx, fk, prop) : '';
    const k = (sideOf(s, 'elbow', p.neck_base) + 1) / 2;
    const shoulder = [shoulders[0][0] + (shoulders[1][0] - shoulders[0][0]) * k, shoulders[0][1] + (shoulders[1][1] - shoulders[0][1]) * k];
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
  const tieGeom = tieShape(manifest, fk, tieAngle);
  const tiePiece = (pts, key) => `<path data-part="${key}_fill" d="${markerFill(pts, { seed: `${ctx.seed}:${key}_fill`, shift: H * 0.0015 })}" fill="${ctx.tie}"/>`
    + `<path data-part="${key}" d="${pathData(pts, true)}" fill="none" stroke="${ctx.ink}" stroke-width="${num(ctx.lines.tie[1])}" stroke-linejoin="round"/>`;
  const tie = `<g data-part="tie">${tiePiece(tieGeom.blade, 'tie_blade')}${tiePiece(tieGeom.knot, 'tie_knot')}</g>`;
  const k = 1 + headStretch;
  const headFrame = `translate(${num(p.head_center[0])} ${num(p.head_center[1])}) rotate(${num(dirs.head + 90)}) scale(${facing} 1)`;
  const hat = hatShape(ctx, outfit);
  const hatSvg = hat && k !== 1 ? `<g transform="translate(0 ${num(-(k - 1) * R)})">${hat}</g>` : hat;
  // Three strands as three subpaths of one path (小青新形象设计 §3.7).
  const strands = manifest.ahoge
    ? ahogePoints(manifest, { expr, ...(ahoge ?? {}), outfit }).map((pts, i) => inkStroke(pts.map(([u, v]) => [u * R, (v - (k - 1)) * R]),
      { seed: `${seed}:ahoge${i}`, width: ctx.width, wobble: ctx.wobble, taper: 'none', smooth: 2 }).d).join('')
    : '';
  const hair = manifest.ahoge
    ? `<g data-ahoge="${manifest.ahoge.by_expr[expr]}" transform="${headFrame}">${hatSvg}<path data-part="ahoge" d="${strands}" fill="${ctx.ink}"/></g>`
    : '';
  // The paper head, the 呆毛, the ring and the face; a hat goes on top, with the 呆毛 out of its crown.
  const ring = squash(circlePoints(p.head_center[0], p.head_center[1], R, { seed: `${seed}:head-circle`, overdraw: 0.15 }), p.head_center, dirs.head, k);
  const head = `<g data-joint="head" ${origin(p.head_base)}><path data-part="head_fill" d="${pathData(ring, true)}" fill="${ctx.paper}"/>${hat ? '' : hair}`
    + `${pen(ctx, 'head', ring, ctx.width, ctx.ink, { taper: 'none' })}<g data-face="${expr}" transform="${headFrame}">${face(ctx, expr, view, blink, { mouthOpen, mouthWidth, gaze })}</g>${hat ? hair : ''}</g>`;
  const symName = manifest.expressions[expr].symbol;
  const rawSym = symName && symName !== prop ? symbol(ctx, symName, p.head_center, facing) : '';
  const sym = rawSym && symbolOpacity < 0.999 ? `<g opacity="${num(Math.max(0, symbolOpacity))}">${rawSym}</g>` : rawSym;
  // The snap's sparkle beside the acting hand (小青人设设计 §4.1).
  const sparkAt = step(mid(p[`${ACTING}_wrist`], p[`${ACTING}_hand`]), -90, 0.07 * H);
  const sparkSvg = spark > 0.01
    ? `<g data-spark="1" opacity="${num(Math.min(1, spark))}"><path d="${pathData(Array.from({ length: 8 }, (_, i) => step(sparkAt, -90 + i * 45, (i % 2 ? 0.012 : 0.04) * H)), true)}" fill="${ctx.markers.yellow}" stroke="${ctx.ink}" stroke-width="${num(ctx.lines.fine[0])}"/></g>`
    : '';
  const apron = outfit === 'apron' ? apronShape(ctx, fk) : '';
  // Both legs go under the hem; the far arm is behind the body and the near arm in front, and in the front view both
  // arms are in front. Mirroring keeps the left limbs on the near side whichever way the host faces.
  const body = view === 'front'
    ? [leg('r'), leg('l'), torso, tie, apron, head, arm('r'), arm('l')]
    : [arm('r'), leg('r'), leg('l'), torso, tie, apron, head, arm('l')];
  return `<g data-host="${manifest.host}" data-gesture="${gesture}" data-expr="${expr}" data-view="${view}">${body.join('')}${sym}${sparkSvg}</g>`;
}
