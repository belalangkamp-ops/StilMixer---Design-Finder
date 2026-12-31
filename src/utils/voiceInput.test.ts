import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanSpokenTranscriptLocal,
  formatRecordingDuration,
  normalizeAudioMimeType,
} from './voiceInput';

test('cleanSpokenTranscriptLocal strips German fillers without corrupting real words', () => {
  assert.equal(
    cleanSpokenTranscriptLocal('ähm, bau mir mal eine äh coole Minecraft Webseite, hm?'),
    'Bau mir mal eine coole Minecraft Webseite?',
  );
  assert.equal(
    cleanSpokenTranscriptLocal('ich ich hätte gerne einen ähnlichen Look mit und und Neon'),
    'Ich hätte gerne einen ähnlichen Look mit und Neon',
  );
  assert.equal(cleanSpokenTranscriptLocal('äh äääh hm'), '');
});

test('normalizeAudioMimeType strips codecs and handles aliases', () => {
  assert.equal(normalizeAudioMimeType('audio/webm;codecs=opus'), 'audio/webm');
  assert.equal(normalizeAudioMimeType('audio/x-m4a'), 'audio/mp4');
  assert.equal(normalizeAudioMimeType('audio/x-wav'), 'audio/wav');
  assert.equal(normalizeAudioMimeType('application/octet-stream'), 'audio/webm');
});

test('formatRecordingDuration formats seconds as m:ss', () => {
  assert.equal(formatRecordingDuration(0), '0:00');
  assert.equal(formatRecordingDuration(7), '0:07');
  assert.equal(formatRecordingDuration(65), '1:05');
});
