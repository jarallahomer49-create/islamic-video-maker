import test from 'node:test';
import assert from 'node:assert/strict';
import { filterMaleArabicWebVoices, MALE_ARABIC_VOICES } from './voiceFilter';

test('MALE_ARABIC_VOICES strictly contains only approved male voices', () => {
  assert.ok(MALE_ARABIC_VOICES.length >= 4);
  for (const v of MALE_ARABIC_VOICES) {
    assert.ok(!v.edgeVoice.toLowerCase().includes('zariyah'));
    assert.ok(!v.edgeVoice.toLowerCase().includes('salma'));
    assert.ok(!v.edgeVoice.toLowerCase().includes('laila'));
  }
});

test('filterMaleArabicWebVoices excludes all female and non-Arabic voices', () => {
  const mockSystemVoices = [
    { name: 'Microsoft Hamed Online (Natural) - Arabic (Saudi Arabia)', lang: 'ar-SA' },
    { name: 'Microsoft Zariyah Online (Natural) - Arabic (Saudi Arabia)', lang: 'ar-SA' },
    { name: 'Microsoft Salma Online (Natural) - Arabic (Egypt)', lang: 'ar-EG' },
    { name: 'Tarik', lang: 'ar-SA' },
    { name: 'Laila', lang: 'ar-SA' },
    { name: 'Maged', lang: 'ar-SA' },
    { name: 'Google US English', lang: 'en-US' },
  ];

  const filtered = filterMaleArabicWebVoices(mockSystemVoices);
  assert.equal(filtered.length, 3);
  assert.deepEqual(
    filtered.map((f) => f.name),
    [
      'Microsoft Hamed Online (Natural) - Arabic (Saudi Arabia)',
      'Tarik',
      'Maged',
    ]
  );
});
