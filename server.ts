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
      description: 'Kurze, freundliche deutsche Antwort (Mix erklärt + ggf. fehlende Ideen erwähnt).',
    },
    selectedIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Nur exakte IDs aus dem Katalog (3–14 Stück). Nie erfinden.',
    },
    templateId: {
      type: 'string',
      description: 'profile | club | portfolio | shop',
    },
    appearance: {
      type: 'string',
      description: 'light | dark (nur Demo-Webseite)',
    },
    colorFocus: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean' },
        hex: { type: 'string', description: '#RRGGBB' },
        name: { type: 'string', description: 'Farbname auf Deutsch' },
        strength: { type: 'number', description: '0–100' },
      },
      required: ['enabled', 'hex', 'name', 'strength'],
    },
    missingBlocks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          category: { type: 'string', description: 'categoryId' },
          subgroup: { type: 'string', description: 'subgroupId' },
          description: { type: 'string', description: 'Visuelle Wirkung' },
          reason: { type: 'string', description: 'Warum es fehlt / Nutzen' },
        },
        required: ['name', 'category', 'subgroup', 'description', 'reason'],
      },
      description: 'Nur echte Lücken im Katalog, sonst [].',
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

  app.get('/api/ai/status', (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const hasServerKey = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
    return res.json({ hasServerKey });
  });

  app.post('/api/ai/recommend', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          code: 'MISSING_KEY',
          error: 'Es ist aktuell kein Gemini API-Key hinterlegt. Bitte trage deinen eigenen API-Key in den Einstellungen ein.',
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

      // Gruppierte Kompakt-Darstellung: ~70 % weniger Eingabe-Tokens bei 100 % aller Bausteine
      const groupedCatalog = new Map<string, string[]>();
      for (const b of catalog) {
        const groupKey = `${b.categoryId}/${b.subgroupId}`;
        const list = groupedCatalog.get(groupKey);
        const entry = `${b.id}:${b.name}`;
        if (list) {
          list.push(entry);
        } else {
          groupedCatalog.set(groupKey, [entry]);
        }
      }
      const catalogText = Array.from(groupedCatalog.entries())
        .map(([groupKey, entries]) => `[${groupKey}] ${entries.join('|')}`)
        .join('\n');

      const categoriesText = categories
        .map((c) => `${c.id}(${c.label}):${c.subgroups.map((s) => s.id).join(',')}`)
        .join('\n');

      const systemInstruction = [
        'Du bist der freundliche Design-Assistent von StyleMixer (StilMixer).',
        'Regeln:',
        '1. Prüfe den gesamten Katalog und baue einen harmonischen Mix (3–14 Bausteine) für den Nutzerwunsch.',
        '2. `selectedIds` darf NUR exakte IDs aus dem Katalog enthalten. Niemals IDs erfinden.',
        '3. Echte Lücken (fehlende Sticker, Effekte, Hintergründe, Stile, Schriften) separat in `missingBlocks` eintragen (name, category=categoryId, subgroup=subgroupId, description, reason). Sonst `[]`.',
        '4. Falls `missingBlocks` nicht leer ist, erwähne sie kurz in `reply` (auf die Ideen-Liste gesetzt).',
        '5. `appearance` (light|dark, nur Demo-Webseite) konsistent zu Polaritäts-Bausteinen (`col-light` vs. `col-dark`/`col-oled`). Passende `templateId` und optional `colorFocus`.',
        '6. Antworte kurz, freundlich und auf Deutsch.',
      ].join('\n');

      const userMessage = [
        `Wunsch: "${prompt}"`,
        `Aktuell: tpl=${currentTemplateId}, mode=${currentAppearance}, ids=[${activeIds.join(',')}]`,
        `Kategorien:\n${categoriesText}`,
        `Katalog (${catalog.length} Bausteine, Format [kat/sub] id:Name|...):\n${catalogText}`,
      ].join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: userMessage,
        system_instruction: systemInstruction,
        store: false,
        generation_config: { thinking_level: 'low' },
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
          code: 'INVALID_KEY',
          error: 'Der Gemini API-Key wurde abgelehnt oder ist ungültig. Bitte prüfe deinen Key oder trage einen eigenen API-Key in den Einstellungen ein.',
        });
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        return res.status(429).json({
          code: 'QUOTA',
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
