import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(import.meta.dirname, 'scenarios');
const specs = readdirSync(DIR).filter((f) => /^\d{2}-.+\.json$/.test(f)).sort();

test('there are twelve scenarios numbered 01–12', () => {
  assert.deepEqual(specs.map((f) => f.slice(0, 2)), ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']);
});

test('scenarios 10 and 11 render an MP4 and check final.mp4, qa.json and the draft flag', () => {
  for (const id of ['10', '11']) {
    const s = JSON.parse(readFileSync(join(DIR, specs.find((f) => f.startsWith(`${id}-`))), 'utf8'));
    assert.equal(s.level, 'L1');
    const checks = s.checks.join('\n');
    for (const word of ['final.mp4', 'qa.json', 'draft']) assert.ok(checks.includes(word), `${id}: ${word}`);
  }
});

for (const file of specs) {
  test(`${file} is well formed`, () => {
    const s = JSON.parse(readFileSync(join(DIR, file), 'utf8'));
    assert.equal(s.id, file.slice(0, 2));
    assert.ok(['L0', 'L1'].includes(s.level));
    assert.ok(s.turns.length >= 1 && s.turns.every((t) => typeof t === 'string' && t.length > 0));
    assert.ok(s.checks.length >= 3);
    if (s.level === 'L0') for (const fixture of s.fixtures) assert.ok(existsSync(join(DIR, 'fixtures', fixture)), fixture);
  });
}

test('scenario 12 renders the review-defects project and checks the review frames, the layout fixes and the label question', () => {
  const s = JSON.parse(readFileSync(join(DIR, '12-review-defects.json'), 'utf8'));
  assert.equal(s.level, 'L1');
  assert.deepEqual(s.fixtures, ['review-defects']);
  const checks = s.checks.join('\n');
  for (const word of ['review_frames', 'sh03', 'sh09', 'sh13', 'revision', 'checkpoints', 'check.mjs', 'shots_cached', 'not_checked']) assert.ok(checks.includes(word), word);
});

test('the review-defects fixture is examples/cache-speed with three planted problems and nothing else changed', () => {
  const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
  const fixtureDir = join(DIR, 'fixtures/review-defects');
  const exampleDir = join(DIR, '../../examples/cache-speed');
  const fixture = json(join(fixtureDir, 'project.json'));
  const example = json(join(exampleDir, 'project.json'));
  const objects = (p, id) => p.shots.find((s) => s.id === id).visual.data.objects;
  assert.deepEqual(objects(fixture, 'sh03')[0], { ...objects(example, 'sh03')[0], at: 0.1, size: 'sm' });
  assert.deepEqual(objects(fixture, 'sh13')[0], { ...objects(example, 'sh13')[0], at: 0.08, size: 'sm' });
  assert.deepEqual(objects(fixture, 'sh09').map((o) => o.label), ['过期包裹', '冰箱']);
  assert.deepEqual(objects(fixture, 'sh09').map(({ label, ...rest }) => rest), objects(example, 'sh09').map(({ label, ...rest }) => rest));
  for (const id of ['sh03', 'sh09', 'sh13']) fixture.shots.find((s) => s.id === id).visual.data.objects = objects(example, id);
  assert.deepEqual(fixture, example);
  assert.equal(readFileSync(join(fixtureDir, '讲稿.md'), 'utf8'), readFileSync(join(exampleDir, '讲稿.md'), 'utf8'));
  assert.ok(readFileSync(join(fixtureDir, '分镜.md'), 'utf8').includes('| stage：过期包裹、冰箱 |'));
});
