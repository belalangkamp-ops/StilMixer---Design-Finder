import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAiPromptParts,
  buildCompactAiPayload,
  buildInteractionInput,
  DEFAULT_REFINE_PROMPT,
  formatCompactCatalogText,
  isApiKeyErrorMessage,
  maskApiKeyPreview,
  requestAiRecommendation,
  AiRequestError,
} from './aiRecommend';
import { STYLE_BLOCKS, STYLE_BLOCKS_BY_ID } from '../data/blocks';
import { STYLE_CATEGORIES } from '../data/categories';

test('maskApiKeyPreview hides middle characters and handles short/empty keys safely', () => {
  assert.equal(maskApiKeyPreview(''), '');
  assert.equal(maskApiKeyPreview('   '), '');
  assert.equal(maskApiKeyPreview('short'), '••••••••');
  assert.equal(maskApiKeyPreview('TEST1234567890WXYZ'), 'TEST••••••WXYZ');
});

test('isApiKeyErrorMessage detects missing and invalid API key errors reliably', () => {
  assert.equal(isApiKeyErrorMessage('API_KEY_INVALID'), true);
  assert.equal(isApiKeyErrorMessage('Der Gemini API-Key wurde abgelehnt.'), true);
  assert.equal(isApiKeyErrorMessage('Es ist aktuell kein API-Key hinterlegt.'), true);
  assert.equal(isApiKeyErrorMessage('Status 403 Forbidden'), true);
  assert.equal(isApiKeyErrorMessage('Timeout beim Laden der Vorschau'), false);
});

test('buildAiPromptParts includes user prompt, catalog entries, and categories', () => {
  const { systemInstruction, userMessage } = buildAiPromptParts({
    prompt: 'Dunkle Cyberpunk-Seite',
    catalog: [
      {
        id: 'fx-neon-glow',
        name: 'Neon-Glow',
        categoryId: 'effects',
        subgroupId: 'light-fx',
        description: 'Leuchtende Ränder',
        tags: ['neon'],
      },
    ],
    categories: [
      {
        id: 'effects',
        label: 'Effekte',
        subgroups: [{ id: 'light-fx', label: 'Licht' }],
      },
    ],
    activeIds: ['fx-neon-glow'],
    currentTemplateId: 'profile',
    currentAppearance: 'dark',
  });

  assert.match(systemInstruction, /selectedIds/);
  assert.match(systemInstruction, /missingBlocks/);
  assert.match(userMessage, /Dunkle Cyberpunk-Seite/);
  assert.match(userMessage, /fx-neon-glow/);
  assert.match(userMessage, /Neon-Glow/);
});

test('requestAiRecommendation reports needsApiKey when static host returns HTML 404 (GitHub Pages)', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response('<!doctype html><html>404</html>', {
      status: 404,
      headers: { 'content-type': 'text/html' },
    })) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        requestAiRecommendation(
          {
            prompt: 'Test',
            catalog: [],
            categories: [],
            activeIds: [],
            currentTemplateId: 'profile',
            currentAppearance: 'dark',
          },
          STYLE_BLOCKS_BY_ID,
          '',
        ),
      (err: unknown) => {
        assert.ok(err instanceof AiRequestError);
        assert.equal(err.code, 'MISSING_KEY');
        assert.equal(err.needsApiKey, true);
        return true;
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('requestAiRecommendation reports needsApiKey when server returns 503 MISSING_KEY', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({ code: 'MISSING_KEY', error: 'Kein API-Key vorhanden.' }),
      {
        status: 503,
        headers: { 'content-type': 'application/json' },
      },
    )) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        requestAiRecommendation(
          {
            prompt: 'Test',
            catalog: [],
            categories: [],
            activeIds: [],
            currentTemplateId: 'profile',
            currentAppearance: 'dark',
          },
          STYLE_BLOCKS_BY_ID,
          '',
        ),
      (err: unknown) => {
        assert.ok(err instanceof AiRequestError);
        assert.equal(err.code, 'MISSING_KEY');
        assert.equal(err.needsApiKey, true);
        return true;
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('formatCompactCatalogText preserves all block IDs while shrinking prompt size by over 60%', () => {
  const { catalog } = buildCompactAiPayload(STYLE_BLOCKS, STYLE_CATEGORIES);
  const compact = formatCompactCatalogText(catalog);
  const verbose = STYLE_BLOCKS.map(
    (b) => `- ${b.id} | ${b.categoryId}/${b.subgroupId} | ${b.name} — ${b.description}`,
  ).join('\n');

  for (const b of STYLE_BLOCKS) {
    assert.ok(compact.includes(`${b.id}:`), `Missing block ID in compact catalog: ${b.id}`);
  }
  assert.ok(
    compact.length < verbose.length * 0.4,
    `Expected compact catalog (${compact.length}) to be under 40% of verbose size (${verbose.length})`,
  );
});

test('buildInteractionInput returns plain text without image and multimodal array with image', () => {
  assert.equal(buildInteractionInput('Hallo Welt'), 'Hallo Welt');
  const multimodal = buildInteractionInput('Prüfe das Bild', {
    mimeType: 'image/jpeg',
    data: '/9j/4AAQSkZJRg==',
  });
  assert.ok(Array.isArray(multimodal));
  assert.equal(multimodal.length, 2);
  assert.deepEqual(multimodal[0], {
    type: 'image',
    mime_type: 'image/jpeg',
    data: '/9j/4AAQSkZJRg==',
  });
  assert.deepEqual(multimodal[1], {
    type: 'text',
    text: 'Prüfe das Bild',
  });
});

test('buildAiPromptParts includes anti-clutter rules and visual refinement instructions when requested', () => {
  const { systemInstruction, userMessage } = buildAiPromptParts({
    prompt: DEFAULT_REFINE_PROMPT,
    catalog: [
      { id: 'col-dark', name: 'Dunkel', categoryId: 'colors', subgroupId: 'polarity' },
    ],
    categories: [
      { id: 'colors', label: 'Farben', subgroups: [{ id: 'polarity', label: 'Hell/Dunkel' }] },
    ],
    activeIds: ['col-dark'],
    currentTemplateId: 'profile',
    currentAppearance: 'dark',
    previewImage: { mimeType: 'image/jpeg', data: '/9j/4AAQSkZJRg==' },
    isRefinementPass: true,
  });

  assert.match(systemInstruction, /5–9/);
  assert.match(systemInstruction, /Überladung/);
  assert.match(systemInstruction, /Vorschaubild/);
  assert.match(systemInstruction, /Verbesserungs-Durchlauf/);
  assert.match(userMessage, /Verbesserungs-Auftrag/);
  assert.match(userMessage, /beigefügte Bild/);
});
