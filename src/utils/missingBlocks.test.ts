import test from 'node:test';
import assert from 'node:assert/strict';
import { STYLE_BLOCKS, STYLE_BLOCKS_BY_ID } from '../data/blocks';
import { STYLE_CATEGORIES } from '../data/categories';
import {
  buildMissingBlocksCodingPrompt,
  buildMissingBlocksJson,
  mergeMissingBlocks,
  normalizeBlockKey,
  sanitizeAiMixResponse,
} from './missingBlocks';

test('normalizeBlockKey unifies casing, umlauts, separators, and common suffixes', () => {
  assert.equal(normalizeBlockKey('Regen-Effekt'), normalizeBlockKey('regen effekt'));
  assert.equal(normalizeBlockKey('Regen-Effekt'), normalizeBlockKey('RegenEffekt'));
  assert.equal(normalizeBlockKey('Kaffee-Sticker'), normalizeBlockKey('Kaffee Sticker'));
  assert.equal(normalizeBlockKey('Seestern-Muster'), normalizeBlockKey('seestern'));
});

test('mergeMissingBlocks deduplicates similar names, increments count, and keeps done status', () => {
  const first = mergeMissingBlocks(
    [],
    [
      {
        name: 'Regen-Effekt',
        category: 'effects',
        subgroup: 'interactive-fx',
        description: 'Sanfte Tropfen laufen über Glas-Karten.',
        reason: 'Es gibt bisher nur Regen-Streifen als Muster, keine Tropfen-Animation.',
      },
      {
        name: 'Brot-Sticker',
        category: 'backgrounds',
        subgroup: 'hobby-stickers',
        description: 'Kleine Croissant- und Baguette-Sticker.',
        reason: 'Passend für Bäckerei-Seiten.',
      },
    ],
    'Cozy Bäckerei im Regen',
    1000,
  );
  assert.equal(first.items.length, 2);
  assert.equal(first.added.length, 2);
  assert.equal(first.incremented.length, 0);

  // Mark one item as done manually
  const withDone = first.items.map((item) =>
    item.name === 'Regen-Effekt' ? { ...item, status: 'done' as const } : item,
  );

  // Report similar duplicate + brand new item
  const second = mergeMissingBlocks(
    withDone,
    [
      {
        name: 'Regen Effekt',
        category: 'effects',
        subgroup: 'interactive-fx',
        description: 'Sanfte, realistische Regentropfen laufen langsam über Glas-Karten hinab.',
        reason: 'Fehlt noch als animierter Effekt.',
      },
      {
        name: 'Seestern-Sticker',
        category: 'backgrounds',
        subgroup: 'hobby-stickers',
        description: 'Verstreute Seesterne und Muscheln mit weißem Rand.',
        reason: 'Für Unterwasser-Designs.',
      },
    ],
    'Unterwasser-Seite im Regen',
    2000,
  );

  assert.equal(second.items.length, 3, 'Duplicate should merge instead of creating a 4th item');
  assert.equal(second.added.length, 1);
  assert.equal(second.incremented.length, 1);

  const regen = second.items.find((i) => i.name === 'Regen-Effekt');
  assert.ok(regen);
  assert.equal(regen.count, 2);
  assert.equal(regen.status, 'done', 'Existing done status should be preserved');
  assert.ok(regen.description.includes('realistische'), 'Longer description enriches existing item');
  assert.equal(regen.lastSeenAt, 2000);
});

test('sanitizeAiMixResponse strictly drops invented block IDs while preserving valid IDs and missingBlocks', () => {
  const sanitized = sanitizeAiMixResponse(
    {
      reply: 'Hier ist dein Mix!',
      selectedIds: ['pat-dot-grid', 'fake-hallucinated-id', 'surf-liquid-glass', 'pat-dot-grid', 'nonexistent-999'],
      templateId: 'shop',
      appearance: 'dark',
      colorFocus: { enabled: true, hex: '#0ea5e9', name: 'Himmelblau', strength: 72 },
      missingBlocks: [
        {
          name: 'Dampf-Animation',
          category: 'effects',
          subgroup: 'light-fx',
          description: 'Zarte Dampfschwaden über der Hero-Karte.',
          reason: 'Perfekt für Café- und Tee-Seiten.',
        },
        {
          name: 'Dampf Animation',
          category: 'effects',
          subgroup: 'light-fx',
          description: 'Duplikat innerhalb derselben Antwort.',
          reason: 'Sollte gefiltert werden.',
        },
      ],
    },
    STYLE_BLOCKS_BY_ID,
  );

  assert.deepEqual(sanitized.selectedIds, ['pat-dot-grid', 'surf-liquid-glass']);
  assert.deepEqual(sanitized.droppedInvalidIds, ['fake-hallucinated-id', 'nonexistent-999']);
  assert.equal(sanitized.templateId, 'shop');
  assert.equal(sanitized.appearance, 'dark');
  assert.equal(sanitized.shellAppearance, undefined);
  assert.equal(sanitized.colorFocus?.hex, '#0EA5E9');
  assert.equal(sanitized.colorFocus?.strength, 70);
  assert.equal(sanitized.missingBlocks.length, 1);
  assert.equal(sanitized.missingBlocks[0].name, 'Dampf-Animation');

  const withShell = sanitizeAiMixResponse(
    {
      reply: 'Oberfläche umgeschaltet.',
      selectedIds: [],
      appearance: 'light',
      shellAppearance: 'dark',
      missingBlocks: [],
      actions: [
        { type: 'set_device', deviceMode: 'mobile' },
        { type: 'set_auto_save_chat', enabled: true },
        { type: 'unknown_action' },
      ],
      approvalRequest: {
        kind: 'favorites_access',
        title: 'Favoriten freigeben?',
        description: 'Darf ich auf gespeicherte Favoriten zugreifen?',
      },
    },
    STYLE_BLOCKS_BY_ID,
  );
  assert.equal(withShell.appearance, 'light');
  assert.equal(withShell.shellAppearance, 'dark');
  assert.equal(withShell.actions?.length, 2);
  assert.equal(withShell.approvalRequest?.kind, 'favorites_access');
  assert.equal(withShell.approvalRequest?.status, 'pending');
});

test('buildMissingBlocksCodingPrompt and buildMissingBlocksJson include all required fields and StyleMixer format', () => {
  const { items } = mergeMissingBlocks(
    [],
    [
      {
        name: 'Kaffee-Sticker',
        category: 'backgrounds',
        subgroup: 'hobby-stickers',
        description: 'Tassen, Bohnen und Dampf-Sticker.',
        reason: 'Bisher fehlen Café-Sticker komplett.',
      },
    ],
    'Café',
    1700000000000,
  );

  const prompt = buildMissingBlocksCodingPrompt(items, STYLE_CATEGORIES, STYLE_BLOCKS.length);
  assert.ok(prompt.includes('StyleMixer'));
  assert.ok(prompt.includes('Kaffee-Sticker'));
  assert.ok(prompt.includes('hobby-stickers'));
  assert.ok(prompt.includes('Tassen, Bohnen und Dampf-Sticker.'));
  assert.ok(prompt.includes('StyleBlock'));
  assert.ok(prompt.includes(`${STYLE_BLOCKS.length} Bausteine`));

  const json = buildMissingBlocksJson(items);
  const parsed = JSON.parse(json);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].name, 'Kaffee-Sticker');
  assert.equal(parsed[0].category, 'backgrounds');
  assert.equal(parsed[0].subgroup, 'hobby-stickers');
  assert.equal(parsed[0].count, 1);
  assert.equal(parsed[0].status, 'open');
});
