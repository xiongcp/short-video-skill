import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewFrameTimes } from '../skills/topic-to-video/scripts/lib/qa.mjs';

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
