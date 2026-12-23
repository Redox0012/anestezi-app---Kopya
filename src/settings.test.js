import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, getSettings, resetSettings, updateSettings } from './settings.js';
import { spo2Frequency } from './monitorSound.js';

test('ayarlar geçersiz değerleri varsayılana veya sınıra çeker', () => {
  updateSettings({ masterVolume: 9, pulseVolume: -2, alarmVolume: 'abc', pulseSource: 'x', alarmStyle: 'y', defaultSpeed: 3 });
  const s = getSettings();
  assert.equal(s.masterVolume, 1);
  assert.equal(s.pulseVolume, 0);
  assert.equal(s.alarmVolume, DEFAULT_SETTINGS.alarmVolume);
  assert.equal(s.pulseSource, DEFAULT_SETTINGS.pulseSource);
  assert.equal(s.alarmStyle, DEFAULT_SETTINGS.alarmStyle);
  assert.equal(s.defaultSpeed, 1);
});

test('geçerli ayar değişikliği korunur ve varsayılana dönülebilir', () => {
  updateSettings({ pulseSource: 'ecg', defaultSpeed: 4, reduceMotion: true });
  assert.deepEqual([getSettings().pulseSource, getSettings().defaultSpeed, getSettings().reduceMotion], ['ecg', 4, true]);
  resetSettings();
  assert.deepEqual(getSettings(), DEFAULT_SETTINGS);
});

test('SpO₂ tonu saturasyon düştükçe alçalır, takip kapalıyken sabit kalır', () => {
  assert.equal(Math.round(spo2Frequency(100)), 880);
  assert.ok(spo2Frequency(92) < spo2Frequency(100));
  assert.ok(spo2Frequency(80) < spo2Frequency(92));
  assert.equal(spo2Frequency(80, false), 880);
  assert.ok(spo2Frequency(10) >= spo2Frequency(60) - 0.001);
});
