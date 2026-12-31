import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAiPromptParts,
  buildCanvasVariantPromptParts,
  buildCompactAiPayload,
  buildInteractionInput,
  DEFAULT_REFINE_PROMPT,
  detectPureAppearanceSwitch,
  formatCompactCatalogText,
  isApiKeyErrorMessage,
  maskApiKeyPreview,
  requestAiRecommendation,
  requestFreeCanvasAppearanceVariant,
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

test('AI payload and prompt always grant full extended-mode access to all catalog blocks including advanced-only IDs', () => {
  const { catalog, categories } = buildCompactAiPayload(STYLE_BLOCKS, STYLE_CATEGORIES);
  assert.equal(catalog.length, STYLE_BLOCKS.length);
  assert.equal(catalog.length, 381);

  const { systemInstruction, userMessage } = buildAiPromptParts({
    prompt: 'Moderne Retro-Webseite',
    catalog,
    categories,
    activeIds: [],
    currentTemplateId: 'profile',
    currentAppearance: 'dark',
  });

  assert.match(systemInstruction, /vollständigen erweiterten Modus/);
  assert.match(systemInstruction, new RegExp(`alle ${STYLE_BLOCKS.length} Bausteine`));
  assert.match(userMessage, new RegExp(`Katalog \\(${STYLE_BLOCKS.length} Bausteine`));

  // Sicherstellen, dass auch reine Erweitert-Bausteine (außerhalb Einfach & Mittel) im KI-Katalog stecken
  for (const block of STYLE_BLOCKS) {
    assert.ok(userMessage.includes(`${block.id}:${block.name}`), `Missing block in AI prompt: ${block.id}`);
  }
});

test('buildAiPromptParts requires both light and dark CSS rules for freeCanvas designs', () => {
  const { systemInstruction } = buildAiPromptParts({
    prompt: 'Portfolio für Fotografie',
    catalog: [],
    categories: [],
    activeIds: [],
    currentTemplateId: 'portfolio',
    currentAppearance: 'light',
    freedomSettings: {
      allowFullCanvas: true,
      allowCustomLook: true,
      allowWebImages: true,
      allowCustomBlocks: true,
    },
  });

  assert.match(systemInstruction, /html\[data-appearance="light"\]/);
  assert.match(systemInstruction, /html\[data-appearance="dark"\]/);
});

test('buildCanvasVariantPromptParts targets requested appearance while preserving design structure', () => {
  const { systemInstruction, userMessage } = buildCanvasVariantPromptParts({
    title: 'Neon Bistro',
    html: '<main class="card"><h1>Bistro</h1></main>',
    css: '.card { background: #ffffff; color: #111827; }',
    targetAppearance: 'dark',
  });

  assert.match(systemInstruction, /Dunkelmodus/);
  assert.match(userMessage, /html\[data-appearance="dark"\]/);
  assert.match(userMessage, /Neon Bistro/);
  assert.match(userMessage, /\.card \{ background: #ffffff/);
});

test('requestFreeCanvasAppearanceVariant returns generated CSS from backend and surfaces MISSING_KEY', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({ css: 'body { background: #0f172a; color: #f8fafc; }' }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    )) as typeof fetch;

  try {
    const res = await requestFreeCanvasAppearanceVariant(
      {
        title: 'Test Seite',
        html: '<main><h1>Test</h1></main>',
        css: 'body { background: #fff; color: #111; }',
        targetAppearance: 'dark',
      },
      '',
    );
    assert.equal(res.css, 'body { background: #0f172a; color: #f8fafc; }');

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ code: 'MISSING_KEY', error: 'Kein Key.' }),
        { status: 503, headers: { 'content-type': 'application/json' } },
      )) as typeof fetch;

    await assert.rejects(
      () =>
        requestFreeCanvasAppearanceVariant(
          {
            title: 'Test Seite',
            html: '<main><h1>Test</h1></main>',
            css: 'body { background: #fff; }',
            targetAppearance: 'dark',
          },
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

test('detectPureAppearanceSwitch recognizes pure Light/Dark switch phrases and skips creative prompts', () => {
  assert.deepEqual(detectPureAppearanceSwitch('ich möchte doch im hellen Modus'), { appearance: 'light' });
  assert.deepEqual(detectPureAppearanceSwitch('Wechsle bitte auf Dark Mode'), { appearance: 'dark' });
  assert.deepEqual(detectPureAppearanceSwitch('Schalte die Webseite auf hell'), { appearance: 'light' });
  assert.deepEqual(detectPureAppearanceSwitch('App-Oberfläche auf dunkel schalten'), { shellAppearance: 'dark' });
  assert.deepEqual(detectPureAppearanceSwitch('Alles im hellen Modus bitte'), {
    appearance: 'light',
    shellAppearance: 'light',
  });

  // Kreative Anfragen oder Neudesign dürfen NICHT als reiner Schalter-Wechsel abgefangen werden
  assert.equal(detectPureAppearanceSwitch('Mach mir eine Pizza-Webseite im Dark Mode'), null);
  assert.equal(detectPureAppearanceSwitch('Baue eine helle Bäckerei-Seite mit Glas-Karten'), null);
  assert.equal(detectPureAppearanceSwitch('Füge goldene Sterne hinzu und mach es dunkel'), null);
});

test('buildAiPromptParts documents non-destructive Light/Dark mode switch and shellAppearance setting', () => {
  const { systemInstruction } = buildAiPromptParts({
    prompt: 'doch lieber im hellen Modus',
    catalog: [],
    categories: [],
    activeIds: [],
    currentTemplateId: 'profile',
    currentAppearance: 'dark',
  });

  assert.match(systemInstruction, /REINER MODUS-WECHSEL OHNE NEUDESIGN/);
  assert.match(systemInstruction, /shellAppearance/);
});

test('buildAiPromptParts respects favorites privacy, includes API-key isolation rules, and exposes actions/approval schema', () => {
  const hiddenFavsPrompt = buildAiPromptParts({
    prompt: 'Wechsle zu Favorit Urlaub',
    catalog: [],
    categories: [],
    activeIds: [],
    currentTemplateId: 'profile',
    currentAppearance: 'dark',
    websiteContext: {
      mode: 'simple',
      deviceMode: 'desktop',
      previewFullscreen: false,
      shellAppearance: 'dark',
      previewAppearance: 'dark',
      templateId: 'profile',
      useFreeCanvas: false,
      useCustomLayout: false,
      themeEnabled: false,
      autoSaveInChat: false,
      freedomSettings: {
        allowFullCanvas: false,
        allowCustomLook: false,
        allowWebImages: false,
        allowCustomBlocks: false,
        persistLocally: true,
      },
      favoritesCount: 1,
      favoritesAccessGranted: false,
      favoritesSummary: [
        { id: 'fav-1', name: 'Urlaub Privat', templateId: 'portfolio', appearance: 'light' },
      ],
      freeCanvases: [],
      customLayouts: [],
    },
  });

  assert.match(hiddenFavsPrompt.systemInstruction, /API-KEY-SCHUTZ/);
  assert.match(hiddenFavsPrompt.systemInstruction, /favoritesAccessGranted/);
  assert.equal(hiddenFavsPrompt.userMessage.includes('Urlaub Privat'), false);
  assert.match(hiddenFavsPrompt.userMessage, /favoritesAccessGranted=false/);

  const grantedFavsPrompt = buildAiPromptParts({
    prompt: 'Wechsle zu Favorit Urlaub',
    catalog: [],
    categories: [],
    activeIds: [],
    currentTemplateId: 'profile',
    currentAppearance: 'dark',
    websiteContext: {
      mode: 'simple',
      deviceMode: 'desktop',
      previewFullscreen: false,
      shellAppearance: 'dark',
      previewAppearance: 'dark',
      templateId: 'profile',
      useFreeCanvas: false,
      useCustomLayout: false,
      themeEnabled: false,
      autoSaveInChat: false,
      freedomSettings: {
        allowFullCanvas: true,
        allowCustomLook: true,
        allowWebImages: true,
        allowCustomBlocks: true,
        persistLocally: true,
      },
      favoritesCount: 1,
      favoritesAccessGranted: true,
      favoritesSummary: [
        { id: 'fav-1', name: 'Urlaub Privat', templateId: 'portfolio', appearance: 'light' },
      ],
      freeCanvases: [],
      customLayouts: [],
    },
  });
  assert.match(grantedFavsPrompt.userMessage, /Urlaub Privat/);
});
