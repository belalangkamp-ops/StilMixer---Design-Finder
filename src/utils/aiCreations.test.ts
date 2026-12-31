import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCanvasAppearanceVariant,
  buildSandboxedCanvasSrcDoc,
  buildStandaloneCanvasHtml,
  EMPTY_AI_CREATIONS,
  hasCanvasAppearanceSupport,
  hasDualCanvasAppearances,
  isSafeHttpsImageUrl,
  resolveEffectiveAiTheme,
  sanitizeAiCustomBlocks,
  sanitizeAiCustomLayout,
  sanitizeAiCustomTheme,
  sanitizeAiFreeCanvas,
  sanitizeAiImageRequests,
  sanitizeAiWebImage,
  sanitizeCssColor,
  sanitizeSlugId,
} from './aiCreations';

describe('isSafeHttpsImageUrl', () => {
  it('allows valid public HTTPS URLs', () => {
    assert.equal(isSafeHttpsImageUrl('https://upload.wikimedia.org/wikipedia/commons/a/ab/Forest.jpg'), true);
    assert.equal(isSafeHttpsImageUrl('https://example.org/image.webp?w=960'), true);
  });

  it('rejects non-HTTPS schemes, credentials, and private/local hosts', () => {
    assert.equal(isSafeHttpsImageUrl('http://upload.wikimedia.org/a.jpg'), false);
    assert.equal(isSafeHttpsImageUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpsImageUrl('data:image/png;base64,AAAA'), false);
    assert.equal(isSafeHttpsImageUrl('https://user:pass@example.org/a.jpg'), false);
    assert.equal(isSafeHttpsImageUrl('https://localhost/a.jpg'), false);
    assert.equal(isSafeHttpsImageUrl('https://127.0.0.1/a.jpg'), false);
    assert.equal(isSafeHttpsImageUrl('https://192.168.1.10/a.jpg'), false);
    assert.equal(isSafeHttpsImageUrl('https://10.0.0.5/a.jpg'), false);
    assert.equal(isSafeHttpsImageUrl('https://172.16.0.1/a.jpg'), false);
    assert.equal(isSafeHttpsImageUrl('https://[::1]/a.jpg'), false);
    assert.equal(isSafeHttpsImageUrl(''), false);
    assert.equal(isSafeHttpsImageUrl(null), false);
  });
});

describe('sanitizeCssColor', () => {
  it('accepts safe color formats', () => {
    assert.equal(sanitizeCssColor('#3b82f6', '#000'), '#3b82f6');
    assert.equal(sanitizeCssColor('#abc', '#000'), '#abc');
    assert.equal(sanitizeCssColor('rgba(255, 255, 255, 0.5)', '#000'), 'rgba(255, 255, 255, 0.5)');
    assert.equal(sanitizeCssColor('hsl(120, 60%, 40%)', '#000'), 'hsl(120, 60%, 40%)');
    assert.equal(sanitizeCssColor('transparent', '#000'), 'transparent');
  });

  it('rejects CSS injection strings and falls back', () => {
    assert.equal(sanitizeCssColor('red; background:url(https://evil.test)', '#112233'), '#112233');
    assert.equal(sanitizeCssColor('expression(alert(1))', '#112233'), '#112233');
    assert.equal(sanitizeCssColor('var(--secret)', '#112233'), '#112233');
    assert.equal(sanitizeCssColor(123, '#112233'), '#112233');
  });
});

describe('sanitizeSlugId', () => {
  it('normalizes names into clean slug IDs', () => {
    assert.equal(sanitizeSlugId('Minecraft Inventar!', 'ki'), 'minecraft-inventar');
  });
});

describe('sanitizeAiCustomTheme', () => {
  it('clamps numeric fields and falls back on unknown enums or bad colors', () => {
    const theme = sanitizeAiCustomTheme({
      name: 'Minecraft Wald',
      bg: 'url(evil)',
      bgSize: 999,
      surfaceBorderWidth: 50,
      cardRadius: -5,
      buttonRadius: 5000,
      windowChrome: 'unknown-chrome',
      bgPattern: 'invalid-pattern',
      fontFamily: 'comic-sans-evil',
      pixelated: true,
    });

    assert.ok(theme);
    assert.equal(theme.name, 'Minecraft Wald');
    assert.equal(theme.bg, '#1e293b');
    assert.equal(theme.bgSize, 160);
    assert.equal(theme.surfaceBorderWidth, 8);
    assert.equal(theme.cardRadius, 0);
    assert.equal(theme.buttonRadius, 999);
    assert.equal(theme.windowChrome, 'default');
    assert.equal(theme.bgPattern, 'none');
    assert.equal(theme.fontFamily, 'sans');
    assert.equal(theme.pixelated, true);
  });

  it('returns null without a valid name', () => {
    assert.equal(sanitizeAiCustomTheme({}), null);
    assert.equal(sanitizeAiCustomTheme(null), null);
  });
});

describe('sanitizeAiCustomBlocks', () => {
  it('deduplicates IDs and sanitizes cssEffect patches', () => {
    const blocks = sanitizeAiCustomBlocks([
      {
        id: 'pixel-rahmen',
        name: 'Pixel-Rahmen',
        cssEffect: {
          windowChrome: 'minecraft',
          accent: '#22c55e',
          pixelated: true,
        },
      },
      {
        id: 'pixel-rahmen',
        name: 'Duplikat',
      },
      {
        name: 'Falscher Effekt',
        enabled: false,
        cssEffect: {
          accent: 'javascript:bad',
          cardShadow: 'nope',
        },
      },
    ]);

    assert.equal(blocks.length, 2);
    assert.equal(blocks[0].id, 'pixel-rahmen');
    assert.equal(blocks[0].enabled, true);
    assert.equal(blocks[0].cssEffect?.windowChrome, 'minecraft');
    assert.equal(blocks[1].enabled, false);
    assert.equal(blocks[1].cssEffect?.accent, '#22c55e');
    assert.equal(blocks[1].cssEffect?.cardShadow, 'soft');
  });
});

describe('sanitizeAiCustomLayout', () => {
  it('keeps valid sections and drops invalid or empty sections', () => {
    const layout = sanitizeAiCustomLayout({
      tabLabel: 'Minecraft',
      brand: 'BlockWelt',
      navLinks: ['Start', 'Inventar'],
      sections: [
        { type: 'hero', title: 'Willkommen in BlockWelt', subtitle: 'Baue alles', primaryBtn: 'Spielen' },
        {
          type: 'inventory',
          heading: 'Hotbar',
          slots: [
            { icon: '⛏', label: 'Spitzhacke', count: 1, rarity: 'rare', active: true },
            { label: '' },
          ],
        },
        { type: 'cards', items: [] },
        { type: 'unknown-section', title: 'Ignorieren' },
        {
          type: 'form',
          title: 'Server beitreten',
          submitLabel: 'Mitmachen',
        },
      ],
    });

    assert.ok(layout);
    assert.equal(layout.tabLabel, 'Minecraft');
    assert.equal(layout.sections.length, 3);
    assert.equal(layout.sections[0].type, 'hero');
    assert.equal(layout.sections[1].type, 'inventory');
    if (layout.sections[1].type === 'inventory') {
      assert.equal(layout.sections[1].slots.length, 1);
      assert.equal(layout.sections[1].slots[0].rarity, 'rare');
    }
    assert.equal(layout.sections[2].type, 'form');
  });

  it('returns null when tabLabel or valid sections are missing', () => {
    assert.equal(sanitizeAiCustomLayout({ tabLabel: 'Leer', sections: [] }), null);
    assert.equal(sanitizeAiCustomLayout({ tabLabel: '', sections: [{ type: 'hero', title: 'Hi' }] }), null);
  });
});

describe('sanitizeAiImageRequests and sanitizeAiWebImage', () => {
  it('clamps numeric settings and deduplicates image requests', () => {
    const reqs = sanitizeAiImageRequests([
      {
        id: 'wald-bg',
        query: 'forest landscape',
        placement: 'background',
        frame: 'pixel',
        opacity: 0.01,
        blur: 99,
        rotation: -45,
        widthPercent: 5,
      },
      {
        id: 'wald-bg',
        query: 'duplicate forest',
      },
    ]);

    assert.equal(reqs.length, 1);
    assert.equal(reqs[0].opacity, 0.08);
    assert.equal(reqs[0].blur, 20);
    assert.equal(reqs[0].rotation, -12);
    assert.equal(reqs[0].widthPercent, 20);
  });

  it('drops unsafe web image URLs and preserves safe styled images', () => {
    assert.equal(sanitizeAiWebImage({ url: 'http://insecure.test/a.jpg', query: 'x' }), null);
    assert.equal(sanitizeAiWebImage({ url: 'https://127.0.0.1/a.jpg', query: 'x' }), null);

    const img = sanitizeAiWebImage({
      id: 'hero-wald',
      url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Forest.jpg',
      query: 'forest',
      opacity: 2,
      blur: -3,
      rotation: 90,
      frame: 'wooden',
    });

    assert.ok(img);
    assert.equal(img.opacity, 1);
    assert.equal(img.blur, 0);
    assert.equal(img.rotation, 12);
    assert.equal(img.frame, 'wooden');
  });
});

describe('resolveEffectiveAiTheme', () => {
  it('applies enabled custom block cssEffect patches and ignores disabled ones', () => {
    const baseTheme = sanitizeAiCustomTheme({
      name: 'Basis',
      windowChrome: 'default',
      accent: '#06b6d4',
      pixelated: false,
    });
    assert.ok(baseTheme);

    const effective = resolveEffectiveAiTheme({
      ...EMPTY_AI_CREATIONS,
      themeEnabled: true,
      customTheme: baseTheme,
      customBlocks: [
        {
          id: 'b1',
          name: 'Minecraft Chrome',
          description: 'Pixel-Fenster',
          category: 'KI',
          enabled: true,
          accentColor: '#22c55e',
          cssEffect: { windowChrome: 'minecraft', pixelated: true },
        },
        {
          id: 'b2',
          name: 'Deaktiviert',
          description: 'Soll ignoriert werden',
          category: 'KI',
          enabled: false,
          accentColor: '#ef4444',
          cssEffect: { accent: '#ef4444', windowChrome: 'comic' },
        },
      ],
    });

    assert.ok(effective);
    assert.equal(effective.windowChrome, 'minecraft');
    assert.equal(effective.pixelated, true);
    assert.equal(effective.accent, '#06b6d4');
  });

  it('returns null when themeEnabled is false', () => {
    const baseTheme = sanitizeAiCustomTheme({ name: 'Basis' });
    assert.equal(
      resolveEffectiveAiTheme({
        ...EMPTY_AI_CREATIONS,
        themeEnabled: false,
        customTheme: baseTheme,
      }),
      null,
    );
  });
});

describe('sanitizeAiFreeCanvas and sandbox srcDoc builder', () => {
  it('sanitizes free canvas, auto-detects features, and strips unsafe Google Font names', () => {
    const canvas = sanitizeAiFreeCanvas({
      tabLabel: 'Minecraft-Welt',
      title: 'Interaktive Block-Welt',
      html: '<main><svg></svg><img src="{{IMG:wald}}" /></main>',
      css: '@keyframes float { from { transform: translateY(0); } to { transform: translateY(-4px); } }',
      js: 'document.body.dataset.ready = "1";',
      googleFonts: ['Silkscreen', 'Evil;url(x)', 'JetBrains Mono'],
    });

    assert.ok(canvas);
    assert.equal(canvas.tabLabel, 'Minecraft-Welt');
    assert.ok(canvas.features.includes('HTML+CSS'));
    assert.ok(canvas.features.includes('Interaktiv'));
    assert.ok(canvas.features.includes('SVG'));
    assert.ok(canvas.features.includes('Animation'));
    assert.deepEqual(canvas.googleFonts, ['Silkscreen', 'JetBrains Mono']);
    assert.equal(sanitizeAiFreeCanvas({ title: 'Leer', html: '   ' }), null);
  });

  it('builds CSP-hardened srcDoc, replaces safe image placeholders, and neutralizes tag breakouts', () => {
    const canvas = sanitizeAiFreeCanvas({
      id: 'test-canvas',
      tabLabel: 'Demo',
      title: 'Test <World>',
      html: '<div style="color:red"><img src="{{IMG:wald}}" /><img src="{{IMG:evil}}" /></div>',
      css: 'body { background: #111; } </style><script>alert(1)</script>',
      js: 'console.log("ok"); </script><script>alert(2)',
      googleFonts: ['Orbitron'],
    });
    assert.ok(canvas);

    const safeImg = sanitizeAiWebImage({
      id: 'wald',
      url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Forest.jpg',
      query: 'forest',
      placement: 'hero',
    });
    assert.ok(safeImg);

    const srcDoc = buildSandboxedCanvasSrcDoc(
      canvas,
      [
        safeImg,
        {
          ...safeImg,
          id: 'evil',
          url: 'http://insecure.example/evil.jpg',
        },
      ],
      'dark',
    );

    assert.ok(srcDoc.includes('Content-Security-Policy'));
    assert.ok(srcDoc.includes("connect-src 'none'"));
    assert.ok(srcDoc.includes('data-appearance="dark"'));
    assert.ok(srcDoc.includes('https://upload.wikimedia.org/wikipedia/commons/a/ab/Forest.jpg'));
    assert.ok(!srcDoc.includes('http://insecure.example/evil.jpg'));
    assert.ok(srcDoc.includes('fonts.googleapis.com'));
    assert.ok(!srcDoc.includes('</style><script>alert(1)'));
    assert.ok(srcDoc.includes('<\\/style'));
    assert.ok(srcDoc.includes('<\\/script'));

    const standalone = buildStandaloneCanvasHtml(canvas, [safeImg], 'light');
    assert.ok(standalone.includes('data-appearance="light"'));
    assert.ok(!standalone.includes('Content-Security-Policy'));
  });
});

describe('automatic prompt explanations for AI creations', () => {
  it('generates readable German fallback explanations for custom layouts and themes', () => {
    const layout = sanitizeAiCustomLayout({
      tabLabel: 'Minecraft-Welt',
      brand: 'BlockCraft',
      sections: [
        { type: 'hero', title: 'Willkommen', subtitle: 'Spiele jetzt', primaryBtn: 'Start' },
        { type: 'inventory', slots: [{ icon: 'pickaxe', label: 'Werkzeug' }] },
      ],
    });
    assert.ok(layout?.summary);
    assert.ok(layout.summary.includes('Minecraft-Welt'));
    assert.ok(layout.summary.includes('Startbereich'));
    assert.ok(layout.summary.includes('Inventar-Raster'));

    const explicitLayout = sanitizeAiCustomLayout({
      tabLabel: 'Shop',
      brand: 'Goldkruste',
      summary: 'Übersichtlicher Bäckerei-Shop mit Produktkarten.',
      sections: [{ type: 'banner', title: 'Frisch', text: 'Täglich ab 6 Uhr' }],
    });
    assert.equal(explicitLayout?.summary, 'Übersichtlicher Bäckerei-Shop mit Produktkarten.');

    const theme = sanitizeAiCustomTheme({
      name: 'Block-Optik',
      windowChrome: 'minecraft',
      bgPattern: 'pixel-grass',
      fontFamily: 'pixel',
    });
    assert.ok(theme?.summary.includes('minecraft'));
    assert.ok(theme?.summary.includes('pixel-grass'));
  });
});

describe('free canvas dual Light/Dark appearance support and variant persistence', () => {
  it('recognizes dual-mode CSS rules and detects missing opposite mode on single-mode canvases', () => {
    const dualCssCanvas = sanitizeAiFreeCanvas({
      id: 'dual-css',
      tabLabel: 'Dual',
      title: 'Dual CSS Seite',
      html: '<main><h1>Hallo</h1></main>',
      css: 'html[data-appearance="light"] { --bg: #fff; } html[data-appearance="dark"] { --bg: #0f172a; } body { background: var(--bg); }',
      sourceAppearance: 'dark',
    });
    assert.ok(dualCssCanvas);
    assert.equal(hasCanvasAppearanceSupport(dualCssCanvas, 'light'), true);
    assert.equal(hasCanvasAppearanceSupport(dualCssCanvas, 'dark'), true);
    assert.equal(hasDualCanvasAppearances(dualCssCanvas), true);

    const singleModeCanvas = sanitizeAiFreeCanvas({
      id: 'single-light',
      tabLabel: 'Nur Hell',
      title: 'Reines Hell-Design',
      html: '<main><h1>Hell</h1></main>',
      css: 'body { background: #fdfbf7; color: #1f2937; }',
      sourceAppearance: 'light',
    });
    assert.ok(singleModeCanvas);
    assert.equal(hasCanvasAppearanceSupport(singleModeCanvas, 'light'), true);
    assert.equal(hasCanvasAppearanceSupport(singleModeCanvas, 'dark'), false);
    assert.equal(hasDualCanvasAppearances(singleModeCanvas), false);
  });

  it('stores both original and generated appearance variants and renders the matching variant per mode', () => {
    const original = sanitizeAiFreeCanvas({
      id: 'studio-site',
      tabLabel: 'Studio',
      title: 'Studio Seite',
      html: '<main><h1>Studio</h1></main>',
      css: 'body { background: #fef2e4; color: #1c1917; }',
      sourceAppearance: 'light',
    });
    assert.ok(original);

    const updated = applyCanvasAppearanceVariant(
      original,
      'dark',
      {
        css: 'body { background: #090d16; color: #e2e8f0; }',
      },
      'light',
    );

    assert.equal(hasCanvasAppearanceSupport(updated, 'light'), true);
    assert.equal(hasCanvasAppearanceSupport(updated, 'dark'), true);
    assert.equal(hasDualCanvasAppearances(updated), true);
    assert.ok(updated.appearanceVariants?.light?.css.includes('#fef2e4'));
    assert.ok(updated.appearanceVariants?.dark?.css.includes('#090d16'));

    // Round-trip über sanitizeAiFreeCanvas (z. B. nach localStorage/Favoriten-Laden)
    const rehydrated = sanitizeAiFreeCanvas(updated);
    assert.ok(rehydrated);
    assert.equal(hasDualCanvasAppearances(rehydrated), true);

    const lightDoc = buildSandboxedCanvasSrcDoc(rehydrated, [], 'light');
    const darkDoc = buildSandboxedCanvasSrcDoc(rehydrated, [], 'dark');
    assert.ok(lightDoc.includes('#fef2e4'));
    assert.ok(!lightDoc.includes('#090d16'));
    assert.ok(darkDoc.includes('#090d16'));
    assert.ok(!darkDoc.includes('#fef2e4'));

    const standaloneDark = buildStandaloneCanvasHtml(rehydrated, [], 'dark');
    assert.ok(standaloneDark.includes('#090d16'));
  });
});


