import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectMigrationCases } from './migrationParityCases.js';
import { scenarioBreathPreview } from './index.js';

function normalizeFloatingPointNoise(value) {
  if (typeof value === 'number') return Number(value.toFixed(10));
  if (Array.isArray(value)) return value.map(normalizeFloatingPointNoise);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeFloatingPointNoise(item)]));
  }
  return value;
}

test('migrated scenario and teaching outputs match the pre-migration baseline', () => {
  const baseline = JSON.parse(readFileSync(new URL('./migration-baseline.json', import.meta.url), 'utf8'));
  const actual = JSON.parse(JSON.stringify(collectMigrationCases()));
  assert.deepEqual(normalizeFloatingPointNoise(actual), normalizeFloatingPointNoise(baseline));
});

test('scenario preview preserves all recorded legacy rate and volume cases', () => {
  const cases = JSON.parse(readFileSync(new URL('./scenario-preview-baseline.json', import.meta.url), 'utf8'));
  for (const { input, expected } of cases) assert.deepEqual(scenarioBreathPreview(input), expected, JSON.stringify(input));
});
