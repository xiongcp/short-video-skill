import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FRAMES } from '../skills/topic-to-video/scripts/lib/frame.mjs';
import { reviewFrameTimes, runQa } from '../skills/topic-to-video/scripts/lib/qa.mjs';
import { pngSize } from './helpers/png.mjs';

// 生图背景与看图自查设计 §6.1: 1.2 s after the last cue starts, no later than 0.3 s before the shot ends; 70% without cues.
test('reviewFrameTimes picks 1.2 s after the last cue, stops 0.3 s before the end and uses 70% without cues', () => {
  const plans = [
    { id: 'sh01', frameCount: 600, cues: [{ do: 'reveal', timeMs: 2000 }, { do: 'highlight', timeMs: 5000 }] },
    { id: 'sh02', frameCount: 360, cues: [{ do: 'expr', timeMs: 5000 }] },
    { id: 'sh03', frameCount: 300, cues: [] },
    { id: 'sh04', frameCount: 300 },
  ];
  assert.deepEqual(reviewFrameTimes(plans, 60), [
    { id: 'sh01', frame: 372, sec: 6.2 },
    { id: 'sh02', frame: 942, sec: 15.7 },
    { id: 'sh03', frame: 1170, sec: 19.5 },
    { id: 'sh04', frame: 1470, sec: 24.5 },
  ]);
  assert.deepEqual(reviewFrameTimes([{ id: 'sh01', frameCount: 90, cues: [{ do: 'expr', timeMs: 1000 }] }], 30), [{ id: 'sh01', frame: 66, sec: 2.2 }]);
});

test('reviewFrameTimes uses 70% for a shot too short for the cue rule and ignores the automatic walk back', () => {
  const back = { do: 'move', target: 'left', timeMs: 0, source: 'auto_return' };
  const plans = [
    { id: 'sh01', frameCount: 12, cues: [{ do: 'expr', timeMs: 0 }] },
    { id: 'sh02', frameCount: 300, cues: [back] },
    { id: 'sh03', frameCount: 300, cues: [back, { do: 'expr', timeMs: 1000 }] },
  ];
  assert.deepEqual(reviewFrameTimes(plans, 60), [
    { id: 'sh01', frame: 8, sec: 0.133 },
    { id: 'sh02', frame: 222, sec: 3.7 },
    { id: 'sh03', frame: 444, sec: 7.4 },
  ]);
});

test('every review frame lies inside its own shot, however short the shot or late the cue', () => {
  const plans = [];
  for (const frameCount of [1, 2, 18, 30, 90, 600]) {
    for (const cueMs of [null, 0, 400, 9000]) {
      plans.push({ id: `sh${String(plans.length + 1).padStart(2, '0')}`, frameCount, cues: cueMs === null ? [] : [{ do: 'expr', timeMs: cueMs }] });
    }
  }
  let start = 0;
  reviewFrameTimes(plans, 60).forEach((r, i) => {
    assert.ok(r.frame >= start && r.frame < start + plans[i].frameCount, `${r.id}: frame ${r.frame} is outside ${start}–${start + plans[i].frameCount - 1}`);
    start += plans[i].frameCount;
  });
});

const minimal = () => JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/minimal-project.json'), 'utf8'));
const hasFfmpeg = () => spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;

// A 1 s clip at 60 fps: 0.5 s red, then 0.5 s blue, tagged BT.709 so QA passes it.
const makeTwoColorClip = (dir, size = '320x180') => {
  const file = join(dir, 'clip.mp4');
  const r = spawnSync('ffmpeg', [
    '-v', 'error', '-y',
    '-filter_complex', `color=c=red:s=${size}:r=60:d=0.5[a];color=c=blue:s=${size}:r=60:d=0.5[b];[a][b]concat=n=2:v=1:a=0,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709`,
    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=1',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-shortest', file,
  ]);
  assert.equal(r.status, 0, String(r.stderr));
  return file;
};

// The top-left pixel of a PNG as [r, g, b].
const firstPixel = (png) => [...spawnSync('ffmpeg', ['-v', 'error', '-i', png, '-vf', 'crop=1:1:0:0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1']).stdout.subarray(0, 3)];

test('runQa cuts one 960×540 review frame per shot, drops stale ones, skips frames past the end and lists them', async (t) => {
  if (!hasFfmpeg()) {
    t.skip('ffmpeg unavailable');
    return;
  }
  const dir = mkdtempSync(join(tmpdir(), 'svs-review-'));
  try {
    writeFileSync(join(dir, 'project.json'), JSON.stringify(minimal(), null, 2));
    const videoPath = makeTwoColorClip(dir);
    mkdirSync(join(dir, 'out/review'), { recursive: true });
    writeFileSync(join(dir, 'out/review/sh09.png'), 'stale');
    writeFileSync(join(dir, 'out/review/notes.txt'), 'keep');
    const shotPlans = [
      { id: 'sh01', frameCount: 30, cues: [{ do: 'expr', timeMs: 100 }] },
      { id: 'sh02', frameCount: 30, cues: [] },
      { id: 'sh03', frameCount: 30, cues: [] }, // starts where the 1 s clip ends: no frame to cut
    ];
    const report = await runQa(dir, { videoPath, timeline: { shots: [] }, shotPlans, audio: null });
    assert.deepEqual(report.review_frames, [
      { id: 'sh01', file: 'review/sh01.png', sec: 0.2 },
      { id: 'sh02', file: 'review/sh02.png', sec: 0.85 },
    ]);
    assert.equal(report.ok, true, JSON.stringify(report.issues));
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'out/qa.json'), 'utf8')).review_frames, report.review_frames);
    assert.deepEqual(pngSize(readFileSync(join(dir, 'out/review/sh01.png'))), { width: 960, height: 540 });
    const [r1, , b1] = firstPixel(join(dir, 'out/review/sh01.png'));
    const [r2, , b2] = firstPixel(join(dir, 'out/review/sh02.png'));
    assert.ok(r1 > 200 && b1 < 60, `sh01 is cut from the red half: ${r1},${b1}`);
    assert.ok(b2 > 200 && r2 < 60, `sh02 is cut from the blue half: ${r2},${b2}`);
    assert.ok(!existsSync(join(dir, 'out/review/sh03.png')), 'no empty file for a frame past the end');
    assert.ok(!existsSync(join(dir, 'out/review/sh09.png')), 'stale shot frame removed');
    assert.equal(readFileSync(join(dir, 'out/review/notes.txt'), 'utf8'), 'keep');
    assert.match(readFileSync(join(dir, 'out/qa.md'), 'utf8'), /- 画面审美与排版平衡：`not_checked`（请看 `out\/review\/` 的逐镜检查帧、`out\/contact\.png`、`out\/transitions\.png`）/);

    // Without a timeline there are no shots to cut: review/ follows this qa.json and the line drops the folder.
    const none = await runQa(dir, { videoPath, audio: null });
    assert.deepEqual(none.review_frames, []);
    assert.ok(!existsSync(join(dir, 'out/review/sh01.png')));
    assert.match(readFileSync(join(dir, 'out/qa.md'), 'utf8'), /- 画面审美与排版平衡：`not_checked`（请看 `out\/contact\.png`、`out\/transitions\.png`）/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('portrait review frames are 540×960, and without shot plans each timeline shot is cut at 70%', async (t) => {
  if (!hasFfmpeg()) {
    t.skip('ffmpeg unavailable');
    return;
  }
  const dir = mkdtempSync(join(tmpdir(), 'svs-review-portrait-'));
  try {
    writeFileSync(join(dir, 'project.json'), JSON.stringify(minimal(), null, 2));
    const videoPath = makeTwoColorClip(dir, '180x320');
    const timeline = { shots: [{ id: 'sh01', frameCount: 30 }, { id: 'sh02', frameCount: 30 }] };
    const report = await runQa(dir, { videoPath, frame: FRAMES['9:16'], timeline, audio: null });
    assert.deepEqual(report.review_frames.map((r) => [r.id, r.sec]), [['sh01', 0.35], ['sh02', 0.85]]);
    for (const id of ['sh01', 'sh02']) assert.deepEqual(pngSize(readFileSync(join(dir, `out/review/${id}.png`))), { width: 540, height: 960 });
    assert.ok(firstPixel(join(dir, 'out/review/sh01.png'))[0] > 200);
    assert.ok(firstPixel(join(dir, 'out/review/sh02.png'))[2] > 200);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
