import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface CatalogItemInput {
  id: string;
  name: string;
  categoryId: string;
  subgroupId: string;
  description?: string;
  tags?: string[];
}

interface CategoryInput {
  id: string;
  label: string;
  subgroups: { id: string; label: string }[];
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Kurze, freundliche Antwort auf Deutsch an den Nutzer, die den gewählten Mix erklärt und kurz erwähnt, falls Bausteine fehlen.',
    },
    selectedIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Ausschließlich gültige IDs aus dem bereitgestellten Katalog (3 bis 14 Stück). NIEMALS IDs erfinden.',
    },
    templateId: {
      type: 'string',
      description: 'Passende Demo-Webseite: profile, club, portfolio oder shop.',
    },
    appearance: {
      type: 'string',
      description: 'Hell oder Dunkel für die Demo-Webseite: light oder dark.',
    },
    colorFocus: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean' },
        hex: { type: 'string', description: 'Hex-Farbe im Format #RRGGBB' },
        name: { type: 'string', description: 'Kurzer deutscher Farbname' },
        strength: { type: 'number', description: 'Fokus-Stärke zwischen 0 und 100' },
      },
      required: ['enabled', 'hex', 'name', 'strength'],
    },
    missingBlocks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Kurzer deutscher Name für den fehlenden Baustein.' },
          category: { type: 'string', description: 'Passende categoryId: backgrounds, effects, styles, colors, shapes oder typography.' },
          subgroup: { type: 'string', description: 'Passende subgroupId aus der gewählten Kategorie.' },
          description: { type: 'string', description: 'Konkrete visuelle Wirkung des fehlenden Bausteins.' },
          reason: { type: 'string', description: 'Warum dieser Baustein fehlt und wie er den Wunsch verbessert.' },
        },
        required: ['name', 'category', 'subgroup', 'description', 'reason'],
      },
      description: 'Nur echte Lücken im Katalog. Wenn alles im Katalog vorhanden ist, leeres Array [].',
    },
  },
  required: ['reply', 'selectedIds', 'missingBlocks'],
};

function sanitizeCatalog(raw: unknown): CatalogItemInput[] {
  if (!Array.isArray(raw)) return [];
  const out: CatalogItemInput[] = [];
  for (const item of raw.slice(0, 2500)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 80) : '';
    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 100) : '';
    const categoryId = typeof obj.categoryId === 'string' ? obj.categoryId.trim().slice(0, 40) : '';
    const subgroupId = typeof obj.subgroupId === 'string' ? obj.subgroupId.trim().slice(0, 50) : '';
    if (!id || !name || !categoryId) continue;
    const description = typeof obj.description === 'string' ? obj.description.trim().slice(0, 140) : '';
    const tags = Array.isArray(obj.tags)
      ? obj.tags.filter((t): t is string => typeof t === 'string').slice(0, 6).map((t) => t.slice(0, 30))
      : [];
    out.push({ id, name, categoryId, subgroupId, description, tags });
  }
  return out;
}

function sanitizeCategories(raw: unknown): CategoryInput[] {
  if (!Array.isArray(raw)) return [];
  const out: CategoryInput[] = [];
  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 40) : '';
    const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 80) : '';
    if (!id || !label) continue;
    const subgroups = Array.isArray(obj.subgroups)
      ? obj.subgroups
          .slice(0, 30)
          .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
          .map((s) => ({
            id: typeof s.id === 'string' ? s.id.trim().slice(0, 50) : '',
            label: typeof s.label === 'string' ? s.label.trim().slice(0, 80) : '',
          }))
          .filter((s) => s.id && s.label)
      : [];
    out.push({ id, label, subgroups });
  }
  return out;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '768kb' }));

  app.post('/api/ai/recommend', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          error: 'Der Gemini API-Schlüssel ist auf dem Server nicht hinterlegt. Bitte prüfe die Einstellungen unter Settings > Secrets.',
        });
      }

      const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
      if (!prompt) {
        return res.status(400).json({ error: 'Bitte beschreibe kurz dein gewünschtes Design.' });
      }

      const catalog = sanitizeCatalog(body.catalog);
      if (catalog.length === 0) {
        return res.status(400).json({ error: 'Der Baustein-Katalog konnte nicht übergeben werden.' });
      }

      const categories = sanitizeCategories(body.categories);
      const activeIds = Array.isArray(body.activeIds)
        ? body.activeIds.filter((id): id is string => typeof id === 'string').slice(0, 100)
        : [];
      const currentTemplateId = typeof body.currentTemplateId === 'string' ? body.currentTemplateId : 'profile';
      const currentAppearance = body.currentAppearance === 'light' ? 'light' : 'dark';

      const validIdSet = new Set(catalog.map((c) => c.id));

      // Kompakte Darstellung, damit auch 500+ Bausteine mühelos in den Kontext passen
      const catalogText = catalog
        .map((b) => `- ${b.id} | ${b.categoryId}/${b.subgroupId} | ${b.name}${b.description ? ` — ${b.description}` : ''}`)
        .join('\n');

      const categoriesText = categories
        .map((c) => `- ${c.id} (${c.label}): ${c.subgroups.map((s) => `${s.id} (${s.label})`).join(', ')}`)
        .join('\n');

      const systemInstruction = [
        'Du bist der freundliche Design-Assistent von „StyleMixer“ (StilMixer), einer Web-App zum freien Kombinieren von Design-Bausteinen.',
        'DEINE WICHTIGSTEN REGELN:',
        '1. Prüfe ZUERST den gesamten bereitgestellten Baustein-Katalog sorgfältig (egal wie groß er ist) und stelle aus den vorhandenen Bausteinen den bestmöglichen, harmonischen Mix (3 bis 14 Bausteine) für den Wunsch des Nutzers zusammen.',
        '2. Wähle in `selectedIds` AUSSCHLIESSLICH exakte IDs aus der Katalog-Liste. ERFINDE NIEMALS falsche oder nicht vorhandene IDs.',
        '3. Prüfe gleichzeitig, ob der Nutzer sich etwas wünscht, das im Katalog wirklich FEHLT (z. B. ein fehlendes Sticker-Thema, ein bestimmter Hintergrund, ein spezieller Maus-Effekt, eine Oberfläche, Epoche oder Schriftwirkung) oder ob ein fehlender Baustein das Ergebnis deutlich verbessern würde.',
        '4. Trage solche echten Lücken separat in `missingBlocks` ein – mit `name`, `category` (categoryId), `subgroup` (subgroupId), `description` (klare visuelle Wirkung) und `reason` (warum es fehlt / was es verbessert). Wenn der Katalog bereits alles Gewünschte abdeckt, lasse `missingBlocks` leer (`[]`).',
        '5. Wenn es Einträge in `missingBlocks` gibt, erwähne diese kurz und freundlich in `reply` (z. B. dass sie automatisch auf die Ideen-Liste gesetzt wurden).',
        '6. Halte `appearance` (nur für die Demo-Webseite: `light` oder `dark`) konsistent zu deinen gewählten Polaritäts-Bausteinen (`col-light` vs. `col-dark`/`col-oled`). Wähle eine passende `templateId` (`profile`, `club`, `portfolio`, `shop`) und optional `colorFocus`.',
        '7. Antworte immer auf Deutsch, locker, klar und verständlich.',
      ].join('\n');

      const userMessage = [
        `Wunsch des Nutzers:\n"${prompt}"`,
        '',
        `Aktueller Stand: Vorlage="${currentTemplateId}", Demo-Webseite="${currentAppearance}", aktive IDs=[${activeIds.join(', ')}]`,
        '',
        `Verfügbare Kategorien & Untergruppen:\n${categoriesText}`,
        '',
        `Gesamter Baustein-Katalog (${catalog.length} Einträge):\n${catalogText}`,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: userMessage,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Die KI hat keine auswertbare Antwort geliefert. Bitte versuche es erneut.' });
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return res.status(502).json({ error: 'Die KI-Antwort konnte nicht als JSON gelesen werden.' });
      }

      // Serverseitiger ID-Schutz: unbekannte IDs strikt aussortieren
      const rawSelected = Array.isArray(parsed.selectedIds) ? parsed.selectedIds : [];
      const validSelectedIds = rawSelected
        .filter((id): id is string => typeof id === 'string')
        .map((id) => id.trim())
        .filter((id, idx, arr) => validIdSet.has(id) && arr.indexOf(id) === idx);

      return res.json({
        reply: parsed.reply,
        selectedIds: validSelectedIds,
        templateId: parsed.templateId,
        appearance: parsed.appearance,
        colorFocus: parsed.colorFocus,
        missingBlocks: Array.isArray(parsed.missingBlocks) ? parsed.missingBlocks : [],
      });
    } catch (err: unknown) {
      console.error('[/api/ai/recommend] error:', err);
      const message = err instanceof Error ? err.message : 'Unbekannter Serverfehler';
      if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(message)) {
        return res.status(403).json({
          error: 'Der Gemini API-Schlüssel wurde abgelehnt. Bitte prüfe deinen Schlüssel unter Settings > Secrets.',
        });
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        return res.status(429).json({
          error: 'Das Anfrage-Kontingent für Gemini ist vorübergehend erreicht. Bitte versuche es gleich noch einmal.',
        });
      }
      return res.status(500).json({
        error: `Die KI-Anfrage konnte nicht abgeschlossen werden: ${message}`,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      if (fs.existsSync(indexHtml)) {
        return res.sendFile(indexHtml);
      }
      return res.status(404).send('Build output not found.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StyleMixer server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
