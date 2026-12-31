import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canSkipPromo,
  clampAdvanceAtSpeechBoundary,
  clampPromoTime,
  DEFAULT_PROMO_SOUND_ON,
  estimateGermanSpeechMs,
  getActivePromoSceneIndex,
  getMaxAllowedSeekMs,
  getPromoSceneNarration,
  getSceneLocalProgress,
  getSkipCountdownSeconds,
  hasSeenPromo,
  markPromoSeen,
  pickPreferredGermanVoice,
  PROMO_SCENES,
  PROMO_SKIP_LOCK_MS,
  PROMO_STORAGE_KEY,
  PROMO_TOTAL_MS,
} from './promoVideo';

test('promo scenes cover full timeline seamlessly from 0 to PROMO_TOTAL_MS', () => {
  assert.equal(PROMO_SCENES[0].startMs, 0);
  assert.equal(PROMO_SCENES[PROMO_SCENES.length - 1].endMs, PROMO_TOTAL_MS);
  for (let i = 1; i < PROMO_SCENES.length; i += 1) {
    assert.equal(PROMO_SCENES[i].startMs, PROMO_SCENES[i - 1].endMs);
  }
});

test('skip lock blocks skipping strictly until 10 seconds have elapsed', () => {
  assert.equal(PROMO_SKIP_LOCK_MS, 10_000);
  assert.equal(canSkipPromo(0), false);
  assert.equal(canSkipPromo(5_000), false);
  assert.equal(canSkipPromo(9_999), false);
  assert.equal(canSkipPromo(10_000), true);
  assert.equal(canSkipPromo(28_000), true);

  assert.equal(getSkipCountdownSeconds(0), 10);
  assert.equal(getSkipCountdownSeconds(500), 10);
  assert.equal(getSkipCountdownSeconds(9_100), 1);
  assert.equal(getSkipCountdownSeconds(10_000), 0);
  assert.equal(getSkipCountdownSeconds(15_000), 0);
});

test('active scene and local progress calculate cleanly', () => {
  assert.equal(getActivePromoSceneIndex(0), 0);
  assert.equal(getActivePromoSceneIndex(5_000), 0);
  assert.equal(getActivePromoSceneIndex(9_500), 1);
  assert.equal(getActivePromoSceneIndex(15_000), 2);
  assert.equal(getActivePromoSceneIndex(30_000), 3);
  assert.equal(getActivePromoSceneIndex(42_000), 4);
  assert.equal(getActivePromoSceneIndex(55_000), 5);
  assert.equal(getActivePromoSceneIndex(PROMO_TOTAL_MS + 5_000), 5);

  assert.equal(getSceneLocalProgress(0, 0), 0);
  assert.equal(getSceneLocalProgress(4_000, 0), 0.5);
  assert.equal(getSceneLocalProgress(8_000, 0), 1);
  assert.equal(getSceneLocalProgress(8_000, 1), 0);
  assert.equal(clampPromoTime(-100), 0);
  assert.equal(clampPromoTime(Number.NaN), 0);
});

test('timeline seeking cannot bypass the 10-second lock during initial viewing', () => {
  assert.equal(getMaxAllowedSeekMs(25_000, 3_000, true), 9_900);
  assert.equal(getMaxAllowedSeekMs(4_000, 3_000, true), 4_000);
  assert.equal(getMaxAllowedSeekMs(25_000, 10_500, true), 25_000);
  assert.equal(getMaxAllowedSeekMs(25_000, 2_000, false), 25_000);
});

test('promo seen flag persists cleanly via storage interface', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
  assert.equal(hasSeenPromo(mockStorage), false);
  markPromoSeen(mockStorage);
  assert.equal(map.get(PROMO_STORAGE_KEY), '1');
  assert.equal(hasSeenPromo(mockStorage), true);
});

test('promo audio defaults to on and scene durations comfortably fit German speech', () => {
  assert.equal(DEFAULT_PROMO_SOUND_ON, true);
  for (const scene of PROMO_SCENES) {
    const narration = getPromoSceneNarration(scene.id);
    const sceneDuration = scene.endMs - scene.startMs;
    const estimatedSpeech = estimateGermanSpeechMs(narration, 1.05);
    assert.ok(narration.length >= 25, `Narration too short for scene ${scene.id}`);
    assert.ok(
      sceneDuration >= estimatedSpeech,
      `Scene ${scene.id} (${sceneDuration} ms) is shorter than estimated speech (${estimatedSpeech} ms)`,
    );
  }
  const settingsNarration = getPromoSceneNarration('settings').toLowerCase();
  assert.ok(settingsNarration.includes('link'));
  assert.ok(settingsNarration.includes('google ai studio'));
  const privacyNarration = getPromoSceneNarration('privacy').toLowerCase();
  assert.ok(privacyNarration.includes('lokal'));
  assert.ok(privacyNarration.includes('keinen zugriff'));
  assert.ok(privacyNarration.includes('ki-assistenten'));
  const ctaNarration = getPromoSceneNarration('cta').toLowerCase();
  assert.ok(ctaNarration.includes('komplettem umfang'));
  assert.ok(ctaNarration.includes('ki-webseiten-steuerung'));
});

test('clampAdvanceAtSpeechBoundary waits before switching scene while narration is speaking', () => {
  const settingsEnd = PROMO_SCENES[3].endMs;
  const beforeEnd = settingsEnd - 15;
  const held = clampAdvanceAtSpeechBoundary(beforeEnd, settingsEnd + 25, true);
  assert.equal(getActivePromoSceneIndex(held), 3);
  assert.ok(held < settingsEnd);

  const released = clampAdvanceAtSpeechBoundary(held, held + 60, false);
  assert.equal(getActivePromoSceneIndex(released), 4);
});

test('pickPreferredGermanVoice prefers natural German voices and handles missing voices', () => {
  assert.equal(pickPreferredGermanVoice([]), null);
  assert.equal(pickPreferredGermanVoice([{ name: 'Alex', lang: 'en-US' }]), null);

  const voices = [
    { name: 'English Voice', lang: 'en-US' },
    { name: 'Standard DE', lang: 'de-AT' },
    { name: 'Fallback DE-DE', lang: 'de-DE' },
    { name: 'Microsoft Katja Online (Natural) - German', lang: 'de-DE' },
  ];
  assert.equal(pickPreferredGermanVoice(voices)?.name, 'Microsoft Katja Online (Natural) - German');
});
