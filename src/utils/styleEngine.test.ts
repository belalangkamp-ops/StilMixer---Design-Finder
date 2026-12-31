import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STYLE_BLOCKS, STYLE_BLOCKS_BY_ID } from '../data/blocks';
import { EXTENDED_STYLE_BLOCKS } from '../data/blocksExtended';
import { MEDIUM_MODE_IDS, getMediumModeBlocks } from '../data/mediumMode';
import { SIMPLE_MODE_IDS, getSimpleModeBlocks } from '../data/simpleMode';
import {
  applyAppearanceSwitch,
  buildAiDesignPrompt,
  buildRecipeCss,
  buildRecipeText,
  composeMixStyles,
  computeEffectPalette,
  filterBlocks,
  generateRandomColorFocus,
  generateRandomMix,
  generateSurpriseState,
  hexToHsl,
  hslToHex,
  resolveEffectivePromptMode,
  toggleBlockWithAppearance,
} from './styleEngine';

test('toggleBlockWithAppearance syncs Hellmodus and Dunkelmodus cleanly without contradictions', () => {
  const step1 = toggleBlockWithAppearance(['pat-dot-grid', 'fx-rgb-flow'], 'light', 'col-dark');
  assert.equal(step1.appearance, 'dark');
  assert.ok(step1.activeIds.includes('col-dark'));
  assert.ok(step1.activeIds.includes('fx-rgb-flow'));

  const step2 = toggleBlockWithAppearance(step1.activeIds, step1.appearance, 'col-light');
  assert.equal(step2.appearance, 'light');
  assert.ok(step2.activeIds.includes('col-light'));
  assert.ok(!step2.activeIds.includes('col-dark'));
  assert.ok(step2.activeIds.includes('fx-rgb-flow'));
});

test('applyAppearanceSwitch clears conflicting polarity blocks while preserving the rest of the mix', () => {
  const switchedToLight = applyAppearanceSwitch(
    ['sticker-trampoline', 'surf-liquid-glass', 'fx-rgb-flow', 'col-dark'],
    'light',
  );
  assert.deepEqual(switchedToLight, ['sticker-trampoline', 'surf-liquid-glass', 'fx-rgb-flow']);

  const switchedToDark = applyAppearanceSwitch(
    ['sticker-trampoline', 'surf-liquid-glass', 'col-light'],
    'dark',
  );
  assert.deepEqual(switchedToDark, ['sticker-trampoline', 'surf-liquid-glass']);
});

test('simple mode curates exactly 25 (<= 25) valid unique block IDs from the main catalog', () => {
  assert.ok(SIMPLE_MODE_IDS.length >= 1 && SIMPLE_MODE_IDS.length <= 25, `Expected <= 25, got ${SIMPLE_MODE_IDS.length}`);
  assert.equal(SIMPLE_MODE_IDS.length, 25);
  assert.equal(new Set(SIMPLE_MODE_IDS).size, SIMPLE_MODE_IDS.length);
  for (const id of SIMPLE_MODE_IDS) {
    assert.ok(STYLE_BLOCKS_BY_ID[id], `Simple mode block ${id} missing from STYLE_BLOCKS`);
  }
});

test('medium mode curates exactly 100 (<= 100) valid unique block IDs across all 6 categories including simple mode', () => {
  assert.ok(MEDIUM_MODE_IDS.length <= 100, `Expected <= 100, got ${MEDIUM_MODE_IDS.length}`);
  assert.equal(MEDIUM_MODE_IDS.length, 100);
  assert.equal(new Set(MEDIUM_MODE_IDS).size, MEDIUM_MODE_IDS.length, 'Medium mode IDs must be unique');

  const mediumBlocks = getMediumModeBlocks();
  assert.equal(mediumBlocks.length, 100, 'Every medium mode ID must resolve to a real block');

  for (const simpleId of SIMPLE_MODE_IDS) {
    assert.ok(MEDIUM_MODE_IDS.includes(simpleId), `Medium mode should include simple block ${simpleId}`);
  }

  const categories = new Set(mediumBlocks.map((b) => b.categoryId));
  assert.deepEqual(
    [...categories].sort(),
    ['backgrounds', 'colors', 'effects', 'shapes', 'styles', 'typography'],
    'Medium mode must span all 6 main categories',
  );

  const interactiveCount = mediumBlocks.filter((b) => b.subgroupId === 'interactive-fx').length;
  assert.ok(interactiveCount >= 6, `Expected curated interactive effects in medium mode, got ${interactiveCount}`);

  const extendedIdSet = new Set(EXTENDED_STYLE_BLOCKS.map((b) => b.id));
  const extendedInMedium = MEDIUM_MODE_IDS.filter((id) => extendedIdSet.has(id)).length;
  assert.ok(extendedInMedium >= 20, `Expected rich mix of extended blocks in medium mode, got ${extendedInMedium}`);
});

test('catalog ships with at least 140 distinct style blocks', () => {
  assert.ok(STYLE_BLOCKS.length >= 140, `Expected >= 140 blocks, got ${STYLE_BLOCKS.length}`);
  const uniqueIds = new Set(STYLE_BLOCKS.map((b) => b.id));
  assert.equal(uniqueIds.size, STYLE_BLOCKS.length, 'Block IDs must be unique');
});

test('hexToHsl and hslToHex convert pure colors consistently', () => {
  const green = hexToHsl('#16a34a');
  assert.ok(green.h > 130 && green.h < 155, `Expected green hue, got ${green.h}`);
  assert.equal(hslToHex(0, 100, 50), '#ff0000');
  assert.equal(hslToHex(120, 100, 50), '#00ff00');
});

test('computeEffectPalette keeps full rainbow when color focus is disabled', () => {
  const palette = computeEffectPalette({
    enabled: false,
    hex: '#16A34A',
    name: 'Grün',
    strength: 80,
  });
  assert.equal(palette.isFocused, false);
  const hue1 = hexToHsl(palette.c1).h;
  const hue4 = hexToHsl(palette.c4).h;
  assert.notEqual(hue1, hue4);
});

test('computeEffectPalette shifts RGB spectrum toward green when green focus is strong', () => {
  const palette = computeEffectPalette({
    enabled: true,
    hex: '#16A34A',
    name: 'Grün',
    strength: 100,
  });
  assert.equal(palette.isFocused, true);
  for (const hex of [palette.c1, palette.c2, palette.c3, palette.c4]) {
    const { h } = hexToHsl(hex);
    assert.ok(h >= 95 && h <= 200, `Expected green/cyan/lime nuance for ${hex}, got hue ${h}`);
  }
});

test('composeMixStyles layers contrasting blocks together without dropping any', () => {
  const composed = composeMixStyles(
    ['sticker-trampoline', 'surf-liquid-glass', 'fx-rgb-flow', 'typ-pixel'],
    { enabled: true, hex: '#16A34A', name: 'Grün', strength: 75 },
    STYLE_BLOCKS_BY_ID,
  );
  assert.deepEqual(composed.stickerSetIds, ['trampoline']);
  assert.ok(composed.classNames.includes('sm-surf-liquid-glass'));
  assert.ok(composed.classNames.includes('sm-fx-rgb-flow'));
  assert.ok(composed.classNames.includes('sm-typ-pixel'));
  assert.ok(composed.classNames.includes('sm-has-color-focus'));
  assert.equal(composed.cssVars['--sm-font-display'], '"Silkscreen", monospace');
});

test('filterBlocks supports search, mood, and onlyActive filters', () => {
  const trampolineHits = filterBlocks(STYLE_BLOCKS, { search: 'trampolin' });
  assert.ok(trampolineHits.some((b) => b.id === 'sticker-trampoline'));

  const onlyActiveHits = filterBlocks(STYLE_BLOCKS, {
    onlyActive: true,
    activeIds: ['fx-rgb-flow', 'surf-liquid-glass'],
  });
  assert.equal(onlyActiveHits.length, 2);

  const futuristicHits = filterBlocks(STYLE_BLOCKS, { mood: 'futuristisch' });
  assert.ok(futuristicHits.length >= 10);
});

test('generateRandomMix onePerCategory picks exactly 1 block per main category', () => {
  let seed = 0.25;
  const rng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const ids = generateRandomMix(STYLE_BLOCKS, 'onePerCategory', rng);
  assert.equal(ids.length, 6);
  const categories = new Set(ids.map((id) => STYLE_BLOCKS_BY_ID[id]?.categoryId));
  assert.equal(categories.size, 6);
});

test('buildRecipeText and buildRecipeCss include active blocks and base color info', () => {
  const text = buildRecipeText(
    ['sticker-trampoline', 'fx-rgb-flow'],
    { enabled: true, hex: '#16A34A', name: 'Grün', strength: 80 },
    STYLE_BLOCKS_BY_ID,
  );
  assert.ok(text.includes('Grün'));
  assert.ok(text.includes('80 %'));
  assert.ok(text.includes('Trampolinturnen-Sticker'));

  const css = buildRecipeCss(
    ['fx-rgb-flow'],
    { enabled: true, hex: '#16A34A', name: 'Grün', strength: 80 },
    STYLE_BLOCKS_BY_ID,
  );
  assert.ok(css.includes('--fx-c1:'));
  assert.ok(css.includes('sm-fx-rgb-flow'));
});

test('buildAiDesignPrompt is self-contained with block descriptions, sticker motifs, CSS hints, Pink RGB steering, and protection rules', () => {
  const prompt = buildAiDesignPrompt({
    activeIds: ['sticker-trampoline', 'surf-liquid-glass', 'fx-rgb-flow', 'typ-pixel'],
    colorFocus: { enabled: true, hex: '#DB2777', name: 'Pink', strength: 75 },
    appearance: 'dark',
    mode: 'advanced',
    templateId: 'club',
    includePreviewImage: true,
    includeBriefImage: true,
    referenceImages: [{ name: 'turnhalle-foto.jpg' }],
    lookup: STYLE_BLOCKS_BY_ID,
  });

  // Komplett selbsterklärend – darf kein Vorwissen über StilMixer/StyleMixer voraussetzen
  assert.ok(!/stilmixer|stylemixer/i.test(prompt), 'Prompt must not assume knowledge of StilMixer/StyleMixer');
  assert.ok(prompt.includes('kein Vorwissen'));
  assert.ok(prompt.includes('Detailgrad: Erweitert'));
  assert.ok(prompt.includes('Dunkel (Dark Mode)'));
  assert.ok(prompt.includes('Verein / Sport'));

  // Grundfarbe Pink + klare RGB-Steuerung
  assert.ok(prompt.includes('Pink (#DB2777)'));
  assert.ok(prompt.includes('75 %'));
  assert.ok(prompt.includes('NICHT als wilden Voll-Regenbogen'));
  assert.ok(prompt.includes('Richtung Pink'));

  // Aktive Bausteine mit Beschreibung, Rolle, Stickermotiven & lesbaren Richtwerten
  assert.ok(prompt.includes('Trampolinturnen-Sticker'));
  assert.ok(prompt.includes('Trampolinspringer im Salto'));
  assert.ok(prompt.includes('Sprungtuch'));
  assert.ok(prompt.includes('Sprungfeder'));
  assert.ok(prompt.includes('Liquid Glass'));
  assert.ok(prompt.includes('Backdrop-Blur'));
  assert.ok(prompt.includes('RGB-Flow'));
  assert.ok(prompt.includes('Silkscreen'));

  // Referenzen & verbindlicher Schutz bestehender Inhalte
  assert.ok(prompt.includes('design-beispiel-vorschau.png'));
  assert.ok(prompt.includes('design-steckbrief.png'));
  assert.ok(prompt.includes('turnhalle-foto.jpg'));
  assert.ok(prompt.includes('ALLE bereits vorhandenen Bilder'));
  assert.ok(prompt.includes('Lösche, überschreibe oder ersetze KEINE bestehenden Bilder'));
});

test('buildAiDesignPrompt reflects simple mode, light appearance, and free rainbow spectrum when base color is off', () => {
  const prompt = buildAiDesignPrompt({
    activeIds: ['pat-dot-grid'],
    colorFocus: { enabled: false, hex: '#16A34A', name: 'Grün', strength: 75 },
    appearance: 'light',
    mode: 'simple',
    includePreviewImage: false,
    includeBriefImage: false,
    lookup: STYLE_BLOCKS_BY_ID,
  });

  assert.ok(!/stilmixer|stylemixer/i.test(prompt));
  assert.ok(prompt.includes('Detailgrad: Einfach'));
  assert.ok(prompt.includes('Hell (Light Mode)'));
  assert.ok(prompt.includes('volles, lebendiges Farbspektrum'));
  assert.ok(prompt.includes('Punktraster (Dot Grid)'));
  assert.ok(prompt.includes('Seitenhintergrund-Muster'));
  assert.ok(!prompt.includes('design-beispiel-vorschau.png'));
  assert.ok(prompt.includes('ALLE bereits vorhandenen Bilder'));
});

test('buildAiDesignPrompt explains neutral grayscale focus for multicolor effects', () => {
  const prompt = buildAiDesignPrompt({
    activeIds: ['fx-rgb-flow'],
    colorFocus: { enabled: true, hex: '#18181B', name: 'Schwarz/Weiß', strength: 90 },
    appearance: 'dark',
    mode: 'advanced',
    includePreviewImage: true,
    lookup: STYLE_BLOCKS_BY_ID,
  });

  assert.ok(prompt.includes('Silber-, Grau- und Graphit-Nuancen'));
  assert.ok(prompt.includes('design-beispiel-vorschau.png'));
});

test('catalog ships 20 distinct interactive cursor/click/hover/scroll effects under effects / interactive-fx', () => {
  const interactiveBlocks = STYLE_BLOCKS.filter(
    (b) => b.categoryId === 'effects' && b.subgroupId === 'interactive-fx',
  );
  assert.equal(interactiveBlocks.length, 20, `Expected 20 interactive effects, got ${interactiveBlocks.length}`);
  const uniqueFxIds = new Set(interactiveBlocks.map((b) => b.interactiveEffectId).filter(Boolean));
  assert.equal(uniqueFxIds.size, 20, 'Each interactive block must have a unique interactiveEffectId');

  const composed = composeMixStyles(
    ['fx-cursor-particles', 'fx-click-confetti', 'fx-card-3d-tilt', 'fx-scroll-progress'],
    { enabled: true, hex: '#DB2777', name: 'Pink', strength: 80 },
    STYLE_BLOCKS_BY_ID,
    'dark',
  );
  assert.deepEqual(composed.interactiveEffectIds, [
    'cursor-particles',
    'click-confetti',
    'card-3d-tilt',
    'scroll-progress',
  ]);
  assert.ok(composed.classNames.includes('sm-ifx-cursor-particles'));
  assert.ok(composed.classNames.includes('sm-ifx-card-3d-tilt'));

  const prompt = buildAiDesignPrompt({
    activeIds: ['fx-cursor-particles', 'fx-click-confetti', 'fx-card-3d-tilt'],
    colorFocus: { enabled: true, hex: '#DB2777', name: 'Pink', strength: 80 },
    appearance: 'dark',
    mode: 'advanced',
    templateId: 'shop',
    lookup: STYLE_BLOCKS_BY_ID,
  });
  assert.ok(prompt.includes('Partikel-Spur'));
  assert.ok(prompt.includes('Klick-Konfetti'));
  assert.ok(prompt.includes('3D-Karten-Neigung'));
  assert.ok(prompt.includes('Mausbewegung'));
  assert.ok(prompt.includes('Pink'));
  assert.ok(!/stilmixer|stylemixer/i.test(prompt));
});

test('extended catalog adds exactly 200 unique blocks across all 6 categories with CSS selectors for every effectClass', () => {
  assert.equal(EXTENDED_STYLE_BLOCKS.length, 200, `Expected 200 extended blocks, got ${EXTENDED_STYLE_BLOCKS.length}`);
  assert.equal(STYLE_BLOCKS.length, 381, `Expected 381 total blocks, got ${STYLE_BLOCKS.length}`);
  assert.equal(new Set(STYLE_BLOCKS.map((b) => b.id)).size, STYLE_BLOCKS.length, 'All 381 block IDs must be unique');

  const categories = new Set(EXTENDED_STYLE_BLOCKS.map((b) => b.categoryId));
  assert.deepEqual(
    [...categories].sort(),
    ['backgrounds', 'colors', 'effects', 'shapes', 'styles', 'typography'],
    'All 6 main categories must receive new blocks',
  );

  const cssContent = fs.readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  const missingClasses: string[] = [];
  for (const block of EXTENDED_STYLE_BLOCKS) {
    for (const cls of block.effectClasses ?? []) {
      const selectorPattern = new RegExp(`\\.${cls}(?![\\w-])`);
      if (!selectorPattern.test(cssContent)) {
        missingClasses.push(`${block.id}: .${cls}`);
      }
    }
  }
  assert.deepEqual(missingClasses, [], `Missing CSS rules for extended blocks: ${missingClasses.join(', ')}`);

  const prompt = buildAiDesignPrompt({
    activeIds: ['era-frutiger-aero', 'surf-clay-3d', 'col-tokyo-night', 'pat-seigaiha'],
    colorFocus: { enabled: false, hex: '#16A34A', name: 'Grün', strength: 70 },
    appearance: 'dark',
    mode: 'advanced',
    templateId: 'portfolio',
    lookup: STYLE_BLOCKS_BY_ID,
  });
  assert.ok(prompt.includes('Frutiger Aero'));
  assert.ok(prompt.includes('Knet-Optik'));
  assert.ok(prompt.includes('Tokio-Nacht'));
  assert.ok(prompt.includes('Seigaiha-Wellen'));
  assert.ok(!/stilmixer|stylemixer/i.test(prompt));
});

test('generateSurpriseState rotates demo template, base color, focus strength, appearance, and blocks on every click', () => {
  let seed = 0.137;
  const rng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  let state = {
    templateId: 'profile' as const,
    appearance: 'dark' as const,
    colorFocus: { enabled: true, hex: '#DB2777', name: 'Pink', strength: 75 },
    activeIds: ['pat-dot-grid'],
  };

  const seenTemplates = new Set<string>([state.templateId]);
  const seenHexes = new Set<string>([state.colorFocus.hex]);
  const seenStrengths = new Set<number>([state.colorFocus.strength]);
  const seenAppearances = new Set<string>([state.appearance]);
  const seenEnabledStates = new Set<boolean>();

  for (let i = 0; i < 24; i++) {
    const next = generateSurpriseState({
      blocks: STYLE_BLOCKS,
      currentTemplateId: state.templateId,
      currentAppearance: state.appearance,
      currentColorFocus: state.colorFocus,
      mode: 'advanced',
      rng,
    });

    assert.notEqual(next.templateId, state.templateId, 'Template must switch every single surprise click');
    assert.ok(next.activeIds.length >= 4, `Expected rich random mix, got ${next.activeIds.length} blocks`);
    assert.ok(next.colorFocus.strength >= 20 && next.colorFocus.strength <= 100);
    assert.equal(next.colorFocus.strength % 5, 0);
    assert.ok(/^#[0-9A-Fa-f]{6}$/.test(next.colorFocus.hex));
    assert.ok(
      !(next.activeIds.includes('col-dark') && next.activeIds.includes('col-light')),
      'Surprise mix must never mix conflicting light and dark polarity blocks',
    );
    if (next.activeIds.includes('col-dark') || next.activeIds.includes('col-oled')) {
      assert.equal(next.appearance, 'dark');
    }
    if (next.activeIds.includes('col-light')) {
      assert.equal(next.appearance, 'light');
    }

    seenTemplates.add(next.templateId);
    seenHexes.add(next.colorFocus.hex);
    seenStrengths.add(next.colorFocus.strength);
    seenAppearances.add(next.appearance);
    seenEnabledStates.add(next.colorFocus.enabled);
    state = next as typeof state;
  }

  assert.equal(seenTemplates.size, 4, 'All 4 demo templates should be visited across surprise clicks');
  assert.ok(seenHexes.size >= 5, 'Base color should vary widely across surprise clicks');
  assert.ok(seenStrengths.size >= 5, 'Focus strength should vary widely across surprise clicks');
  assert.equal(seenAppearances.size, 2, 'Both light and dark appearances should occur');
  assert.equal(seenEnabledStates.size, 2, 'Base color focus should sometimes toggle on and off');

  // Simple mode also spins template, color focus, and appearance
  const simpleNext = generateSurpriseState({
    blocks: getSimpleModeBlocks(),
    currentTemplateId: 'shop',
    currentAppearance: 'light',
    currentColorFocus: { enabled: false, hex: '#16A34A', name: 'Grün', strength: 75 },
    mode: 'simple',
    rng,
  });
  assert.notEqual(simpleNext.templateId, 'shop');
  assert.ok(simpleNext.activeIds.length >= 3 && simpleNext.activeIds.length <= 6);
  for (const id of simpleNext.activeIds) {
    assert.ok(SIMPLE_MODE_IDS.includes(id), `Simple mode surprise must stay within SIMPLE_MODE_IDS, got ${id}`);
  }

  const cf = generateRandomColorFocus({ enabled: true, hex: '#16A34A', name: 'Grün', strength: 75 }, () => 0.5);
  assert.notEqual(cf.hex.toLowerCase(), '#16a34a');

  // Medium mode surprise stays inside MEDIUM_MODE_IDS and rotates template/color/appearance
  const mediumNext = generateSurpriseState({
    blocks: getMediumModeBlocks(),
    currentTemplateId: 'club',
    currentAppearance: 'dark',
    currentColorFocus: { enabled: true, hex: '#DB2777', name: 'Pink', strength: 75 },
    mode: 'medium',
    rng,
  });
  assert.notEqual(mediumNext.templateId, 'club');
  assert.ok(mediumNext.activeIds.length >= 4);
  for (const id of mediumNext.activeIds) {
    assert.ok(MEDIUM_MODE_IDS.includes(id), `Medium mode surprise must stay within MEDIUM_MODE_IDS, got ${id}`);
  }

  // AI prompt reflects medium mode explicitly
  const mediumPrompt = buildAiDesignPrompt({
    activeIds: mediumNext.activeIds,
    colorFocus: mediumNext.colorFocus,
    appearance: mediumNext.appearance,
    mode: 'medium',
    templateId: mediumNext.templateId,
    lookup: STYLE_BLOCKS_BY_ID,
  });
  assert.ok(mediumPrompt.includes('Detailgrad: Mittel'));
  assert.ok(!/stilmixer|stylemixer/i.test(mediumPrompt));
});

test('buildAiDesignPrompt includes KI-Assistent topic, custom look, layout explanation, custom blocks, web images, and optional free-canvas code', () => {
  const prompt = buildAiDesignPrompt({
    activeIds: ['typ-pixel'],
    colorFocus: { enabled: true, hex: '#16A34A', name: 'Grün', strength: 80 },
    appearance: 'dark',
    mode: 'advanced',
    templateId: 'profile',
    lookup: STYLE_BLOCKS_BY_ID,
    useCustomLayout: true,
    useFreeCanvas: false,
    aiCreations: {
      topic: 'Minecraft-Server',
      themeEnabled: true,
      customTheme: {
        name: 'Minecraft-Blockwelt',
        summary: 'Alle Karten und Fenster wirken wie echte Pixel-Blöcke mit Gras-Muster und 3D-Kanten.',
        bg: '#1c2b1e',
        bgPattern: 'pixel-grass',
        bgPatternColor: 'rgba(0,0,0,0.2)',
        bgSize: 32,
        surface: '#3b3b3b',
        surfaceAlt: '#4f4f4f',
        surfaceBorder: '#111111',
        surfaceBorderWidth: 3,
        surfaceBorderStyle: 'solid',
        windowChrome: 'minecraft',
        cardShadow: 'minecraft-bevel',
        cardRadius: 0,
        buttonRadius: 0,
        buttonStyle: 'minecraft',
        text: '#f8fafc',
        muted: '#cbd5e1',
        accent: '#22c55e',
        accent2: '#38bdf8',
        accentText: '#052e16',
        fontFamily: 'pixel',
        headingTransform: 'uppercase',
        pixelated: true,
        letterSpacing: 0.04,
        navStyle: 'minecraft-hotbar',
        extraEffect: 'floating-pixels',
      },
      customLayouts: [
        {
          id: 'mc-server',
          tabLabel: 'Minecraft-Welt',
          summary: 'Startseite für einen Community-Server mit Hero, Inventar-Leiste und Beitritts-Formular.',
          brand: 'BlockCraft',
          navLinks: ['Server', 'Regeln'],
          navCta: 'Beitreten',
          footerNote: 'BlockCraft Server',
          sections: [
            {
              type: 'inventory',
              heading: 'Server-Features',
              slots: [{ icon: 'pickaxe', label: 'Survival', count: 64 }],
            },
          ],
          createdAt: 1,
        },
      ],
      activeLayoutId: 'mc-server',
      freeCanvases: [],
      activeCanvasId: null,
      customBlocks: [
        {
          id: 'hotbar-nav',
          name: 'Hotbar-Navigation',
          description: 'Ersetzt die normale Menüleiste durch eine echte Minecraft-Hotbar mit Rahmen-Slots.',
          category: 'Navigation',
          replaces: 'Standard-Header',
          enabled: true,
          accentColor: '#22c55e',
          cssEffect: { windowChrome: 'minecraft', pixelated: true },
        },
        {
          id: 'disabled-block',
          name: 'Ausgeschalteter Block',
          description: 'Darf nicht im Prompt auftauchen.',
          category: 'Test',
          enabled: false,
          accentColor: '#ef4444',
        },
      ],
      webImages: [
        {
          id: 'forest',
          url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Forest.jpg',
          alt: 'Nadelwald bei Sonnenuntergang',
          query: 'pine forest',
          placement: 'hero',
          frame: 'pixel',
          borderColor: '#22c55e',
          borderRadius: 0,
          opacity: 0.85,
          blur: 0,
          grayscale: 0,
          saturate: 110,
          contrast: 105,
          brightness: 100,
          objectFit: 'cover',
          pixelated: true,
          shadow: 'hard-pixel',
          rotation: 0,
          widthPercent: 100,
        },
      ],
      updatedAt: 1,
    },
  });

  assert.ok(!/stilmixer|stylemixer/i.test(prompt), 'Prompt must stay self-contained without tool name');
  assert.ok(prompt.includes('Thema / Projekt-Ausrichtung: Minecraft-Server'));
  assert.ok(prompt.includes('Minecraft-Blockwelt'));
  assert.ok(prompt.includes('Pixel-Gras-Muster'));
  assert.ok(prompt.includes('Startseite für einen Community-Server'));
  assert.ok(prompt.includes('Inventar- / Slot-Raster'));
  assert.ok(prompt.includes('Hotbar-Navigation'));
  assert.ok(prompt.includes('Ersetzt die normale Menüleiste'));
  assert.ok(!prompt.includes('Ausgeschalteter Block'));
  assert.ok(prompt.includes('Nadelwald bei Sonnenuntergang'));
  assert.ok(prompt.includes('eckiger Pixel-Rahmen'));
  assert.ok(prompt.includes('Deckkraft: 85 %'));
  assert.ok(prompt.includes('5. Beigefügte Beispielbilder'));
  assert.ok(prompt.includes('6. Verbindlicher Schutz bestehender Inhalte'));

  // Free canvas code is included only when explicitly toggled on
  const baseCanvasState = {
    topic: 'Retro-OS-Desktop',
    themeEnabled: false,
    customTheme: null,
    customLayouts: [],
    activeLayoutId: null,
    freeCanvases: [
      {
        id: 'retro-os',
        tabLabel: 'Retro-OS',
        title: 'Retro-OS-Desktop',
        summary: 'Ein kompletter Desktop mit ziehbaren Fenstern und Taskleiste.',
        features: ['HTML+CSS', 'Interaktiv'],
        html: '<div class="win">Hallo Welt</div>',
        css: '.win { border: 2px outset #fff; }',
        js: 'console.log("retro");',
        createdAt: 1,
      },
    ],
    activeCanvasId: 'retro-os',
    customBlocks: [],
    webImages: [],
    updatedAt: 1,
  };

  const withoutCode = buildAiDesignPrompt({
    activeIds: [],
    colorFocus: { enabled: false, hex: '#16A34A', name: 'Grün', strength: 75 },
    appearance: 'light',
    mode: 'advanced',
    aiCreations: baseCanvasState,
    useFreeCanvas: true,
    includeFreeCanvasCode: false,
  });
  assert.ok(withoutCode.includes('Ein kompletter Desktop mit ziehbaren Fenstern'));
  assert.ok(!withoutCode.includes('<div class="win">Hallo Welt</div>'));

  const withCode = buildAiDesignPrompt({
    activeIds: [],
    colorFocus: { enabled: false, hex: '#16A34A', name: 'Grün', strength: 75 },
    appearance: 'light',
    mode: 'advanced',
    aiCreations: baseCanvasState,
    useFreeCanvas: true,
    includeFreeCanvasCode: true,
  });
  assert.ok(withCode.includes('<div class="win">Hallo Welt</div>'));
  assert.ok(withCode.includes('.win { border: 2px outset #fff; }'));
  assert.ok(withCode.includes('console.log("retro");'));
});

test('resolveEffectivePromptMode and buildAiDesignPrompt upgrade simple/medium UI modes to Erweitert when advanced blocks or AI creations are active', () => {
  const advancedOnlyBlock = STYLE_BLOCKS.find((b) => !MEDIUM_MODE_IDS.includes(b.id));
  assert.ok(advancedOnlyBlock, 'Expected at least one advanced-only block');

  assert.equal(resolveEffectivePromptMode('simple', ['pat-dot-grid'], false), 'simple');
  assert.equal(resolveEffectivePromptMode('medium', ['pat-dot-grid'], false), 'medium');
  assert.equal(resolveEffectivePromptMode('simple', [advancedOnlyBlock.id], false), 'advanced');
  assert.equal(resolveEffectivePromptMode('medium', [advancedOnlyBlock.id], false), 'advanced');
  assert.equal(resolveEffectivePromptMode('simple', ['pat-dot-grid'], true), 'advanced');

  const upgradedPrompt = buildAiDesignPrompt({
    activeIds: [advancedOnlyBlock.id],
    colorFocus: { enabled: false, hex: '#16A34A', name: 'Grün', strength: 75 },
    appearance: 'dark',
    mode: 'simple',
    lookup: STYLE_BLOCKS_BY_ID,
  });
  assert.ok(upgradedPrompt.includes('Detailgrad: Erweitert'));
  assert.ok(upgradedPrompt.includes(advancedOnlyBlock.name));
});


