import {
  AiMixSuggestion,
  AppearanceMode,
  BacklogBlockItem,
  DemoTemplateId,
  MissingBlockProposal,
  StyleBlock,
  StyleCategory,
} from '../types/style';
import { sanitizeAiAppActions, sanitizeAiApprovalRequest } from './aiControl';

export const MISSING_BLOCKS_STORAGE_KEY = 'stilmixer.missing-blocks.v1';

const FILLER_SUFFIXES = [
  'hintergrund',
  'oberflache',
  'oberfläche',
  'sticker',
  'muster',
  'effekt',
  'design',
  'modus',
  'optik',
  'look',
  'stil',
  'theme',
  'rahmen',
  'animation',
  'overlay',
];

const VALID_TEMPLATE_IDS = new Set<DemoTemplateId>(['profile', 'club', 'portfolio', 'shop']);

/**
 * Normalisiert einen Baustein-Namen für die Dubletten-Erkennung:
 * Kleinschreibung, Umlaute vereinheitlichen, Satzzeichen/Bindestriche entfernen
 * und typische Nachsilben wie „-Effekt“ oder „-Sticker“ kürzen.
 */
export function normalizeBlockKey(raw: string): string {
  let normalized = raw
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[-_/.,:;!?()[\]{}"'`]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Entferne zusammengesetzte oder getrennte Füllwörter am Ende für Fuzzy-Treffer
  const words = normalized.split(' ').filter(Boolean);
  const cleanedWords = words.map((w) => {
    let curr = w;
    for (const suffix of FILLER_SUFFIXES) {
      const asciiSuffix = suffix
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue');
      if (curr.length > asciiSuffix.length + 2 && curr.endsWith(asciiSuffix)) {
        curr = curr.slice(0, -asciiSuffix.length);
      }
    }
    return curr;
  }).filter((w) => !FILLER_SUFFIXES.includes(w));

  return (cleanedWords.length > 0 ? cleanedWords.join('') : normalized.replace(/\s+/g, ''));
}

/** Tokenisiert einen Namen für einfache Ähnlichkeitsvergleiche. */
function tokenizeName(raw: string): Set<string> {
  const cleaned = raw
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !FILLER_SUFFIXES.includes(t));
  return new Set(cleaned);
}

/** Prüft, ob zwei Baustein-Ideen als Dublette gelten sollen. */
export function isSimilarProposal(
  existing: Pick<BacklogBlockItem, 'name' | 'category'>,
  incoming: Pick<MissingBlockProposal, 'name' | 'category'>,
): boolean {
  const keyA = normalizeBlockKey(existing.name);
  const keyB = normalizeBlockKey(incoming.name);
  if (!keyA || !keyB) return false;
  if (keyA === keyB) return true;

  // Bei starker Überschneidung in derselben Kategorie ebenfalls zusammenführen
  const sameCategory =
    existing.category.trim().toLowerCase() === incoming.category.trim().toLowerCase();
  if (sameCategory) {
    const tokensA = tokenizeName(existing.name);
    const tokensB = tokenizeName(incoming.name);
    if (tokensA.size > 0 && tokensB.size > 0) {
      let overlap = 0;
      for (const t of tokensA) {
        if (tokensB.has(t)) overlap += 1;
      }
      const minSize = Math.min(tokensA.size, tokensB.size);
      const maxSize = Math.max(tokensA.size, tokensB.size);
      if (overlap >= minSize && overlap / maxSize >= 0.6) {
        return true;
      }
    }
  }

  return false;
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

/**
 * Validiert und bereinigt eine strukturierte KI-Antwort strikt gegen den echten Katalog.
 * Erfundene oder unbekannte Baustein-IDs werden zuverlässig entfernt.
 */
export function sanitizeAiMixResponse(
  raw: unknown,
  catalogLookup: Record<string, StyleBlock>,
): AiMixSuggestion {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const reply = cleanString(obj.reply, 1200) || 'Ich habe deinen Wunsch geprüft und den passenden Mix zusammengestellt.';

  const rawIds = Array.isArray(obj.selectedIds) ? obj.selectedIds : [];
  const selectedIds: string[] = [];
  const droppedInvalidIds: string[] = [];
  const seen = new Set<string>();

  for (const item of rawIds) {
    if (typeof item !== 'string') continue;
    const id = item.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (catalogLookup[id]) {
      selectedIds.push(id);
    } else {
      droppedInvalidIds.push(id);
    }
  }

  const templateIdRaw = typeof obj.templateId === 'string' ? obj.templateId.trim() : '';
  const templateId = VALID_TEMPLATE_IDS.has(templateIdRaw as DemoTemplateId)
    ? (templateIdRaw as DemoTemplateId)
    : undefined;

  const appearanceRaw = typeof obj.appearance === 'string' ? obj.appearance.trim() : '';
  const appearance: AppearanceMode | undefined =
    appearanceRaw === 'light' || appearanceRaw === 'dark' ? appearanceRaw : undefined;

  const shellAppearanceRaw = typeof obj.shellAppearance === 'string' ? obj.shellAppearance.trim() : '';
  const shellAppearance: AppearanceMode | undefined =
    shellAppearanceRaw === 'light' || shellAppearanceRaw === 'dark' ? shellAppearanceRaw : undefined;

  let colorFocus: AiMixSuggestion['colorFocus'];
  if (obj.colorFocus && typeof obj.colorFocus === 'object') {
    const cf = obj.colorFocus as Record<string, unknown>;
    const hex = cleanString(cf.hex, 7);
    const isValidHex = /^#[0-9a-fA-F]{6}$/.test(hex);
    if (typeof cf.enabled === 'boolean' && (isValidHex || !cf.enabled)) {
      const strengthNum = typeof cf.strength === 'number' && Number.isFinite(cf.strength)
        ? Math.max(0, Math.min(100, Math.round(cf.strength / 5) * 5))
        : 75;
      colorFocus = {
        enabled: cf.enabled,
        hex: isValidHex ? hex.toUpperCase() : '#16A34A',
        name: cleanString(cf.name, 40) || (cf.enabled ? 'Eigene Farbe' : 'Aus'),
        strength: strengthNum,
      };
    }
  }

  const rawMissing = Array.isArray(obj.missingBlocks) ? obj.missingBlocks : [];
  const missingBlocks: MissingBlockProposal[] = [];
  const seenMissingKeys = new Set<string>();
  for (const entry of rawMissing) {
    if (!entry || typeof entry !== 'object') continue;
    const m = entry as Record<string, unknown>;
    const name = cleanString(m.name, 80);
    const category = cleanString(m.category, 60) || 'effects';
    const subgroup = cleanString(m.subgroup, 60) || 'light-fx';
    const description = cleanString(m.description, 320);
    const reason = cleanString(m.reason, 320);
    if (!name || !description) continue;
    const key = normalizeBlockKey(name);
    if (!key || seenMissingKeys.has(key)) continue;
    seenMissingKeys.add(key);
    missingBlocks.push({
      name,
      category,
      subgroup,
      description,
      reason: reason || 'Erweitert den Katalog gezielt für diesen Nutzer-Wunsch.',
    });
  }

  const topic = cleanString(obj.topic, 80) || undefined;
  const actions = sanitizeAiAppActions(obj.actions);
  const approvalRequest = sanitizeAiApprovalRequest(obj.approvalRequest);

  return {
    reply,
    topic,
    selectedIds,
    droppedInvalidIds,
    templateId,
    appearance,
    shellAppearance,
    colorFocus,
    missingBlocks,
    ...(actions.length > 0 ? { actions } : {}),
    ...(approvalRequest ? { approvalRequest } : {}),
  };
}

/**
 * Fügt neu gemeldete fehlende Bausteine ohne Dubletten in das Backlog ein.
 * Existiert ein gleicher oder sehr ähnlicher Eintrag bereits, wird nur der Zähler erhöht
 * und der bestehende Status („open“ / „done“) beibehalten.
 */
export function mergeMissingBlocks(
  existing: BacklogBlockItem[],
  incoming: MissingBlockProposal[],
  lastPrompt?: string,
  now = Date.now(),
): { items: BacklogBlockItem[]; added: BacklogBlockItem[]; incremented: BacklogBlockItem[] } {
  const nextItems = existing.map((item) => ({ ...item }));
  const added: BacklogBlockItem[] = [];
  const incremented: BacklogBlockItem[] = [];

  for (const proposal of incoming) {
    const cleanName = proposal.name.trim();
    if (!cleanName) continue;

    const matchIndex = nextItems.findIndex((item) => isSimilarProposal(item, proposal));
    if (matchIndex >= 0) {
      const current = nextItems[matchIndex];
      const updated: BacklogBlockItem = {
        ...current,
        count: current.count + 1,
        description:
          proposal.description.length > current.description.length
            ? proposal.description
            : current.description,
        reason:
          proposal.reason.length > current.reason.length
            ? proposal.reason
            : current.reason,
        lastPrompt: lastPrompt?.trim() || current.lastPrompt,
        lastSeenAt: now,
      };
      nextItems[matchIndex] = updated;
      incremented.push(updated);
    } else {
      const slug = normalizeBlockKey(cleanName).slice(0, 28) || 'idea';
      const created: BacklogBlockItem = {
        id: `wish-${slug}-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        category: proposal.category.trim() || 'effects',
        subgroup: proposal.subgroup.trim() || 'light-fx',
        description: proposal.description.trim(),
        reason: proposal.reason.trim() || 'Verbessert das gewünschte Design-Ergebnis.',
        count: 1,
        status: 'open',
        lastPrompt: lastPrompt?.trim(),
        firstSeenAt: now,
        lastSeenAt: now,
      };
      nextItems.unshift(created);
      added.push(created);
    }
  }

  return { items: nextItems, added, incremented };
}

/** Lädt gespeicherte Backlog-Einträge sicher aus localStorage. */
export function loadMissingBlocks(): BacklogBlockItem[] {
  try {
    const raw = window.localStorage.getItem(MISSING_BLOCKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const fallbackNow = Date.now();
    return parsed
      .filter(
        (x): x is BacklogBlockItem =>
          Boolean(x) &&
          typeof x === 'object' &&
          typeof x.id === 'string' &&
          typeof x.name === 'string' &&
          typeof x.count === 'number',
      )
      .map((x) => ({
        ...x,
        status: x.status === 'done' ? 'done' : 'open',
        firstSeenAt: typeof x.firstSeenAt === 'number' && Number.isFinite(x.firstSeenAt) ? x.firstSeenAt : fallbackNow,
        lastSeenAt: typeof x.lastSeenAt === 'number' && Number.isFinite(x.lastSeenAt) ? x.lastSeenAt : fallbackNow,
      }));
  } catch {
    return [];
  }
}

/** Speichert Backlog-Einträge sicher in localStorage. */
export function saveMissingBlocks(items: BacklogBlockItem[]): void {
  try {
    window.localStorage.setItem(MISSING_BLOCKS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Speicher voll oder blockiert
  }
}

/** Formatiert Kategorie-/Untergruppen-IDs lesbar auf Deutsch (falls bekannt). */
export function resolveCategoryLabels(
  categoryId: string,
  subgroupId: string,
  categories: StyleCategory[],
): { categoryLabel: string; subgroupLabel: string } {
  const cat = categories.find(
    (c) =>
      c.id === categoryId ||
      c.label.toLowerCase() === categoryId.toLowerCase() ||
      c.shortLabel.toLowerCase() === categoryId.toLowerCase(),
  );
  const sub = cat?.subgroups.find(
    (s) => s.id === subgroupId || s.label.toLowerCase() === subgroupId.toLowerCase(),
  );
  return {
    categoryLabel: cat ? `${cat.label} (${cat.id})` : categoryId,
    subgroupLabel: sub ? `${sub.label} (${sub.id})` : subgroupId,
  };
}

/**
 * Erzeugt einen fertigen Coding-KI-Prompt, der die gesammelten fehlenden Bausteine
 * sauber in das bestehende Datenformat von StyleMixer einbaut.
 */
export function buildMissingBlocksCodingPrompt(
  items: BacklogBlockItem[],
  categories: StyleCategory[],
  totalExistingBlocks: number,
  options?: { onlyOpen?: boolean },
): string {
  const onlyOpen = options?.onlyOpen ?? true;
  const targetItems = (onlyOpen ? items.filter((i) => i.status === 'open') : items).sort(
    (a, b) => b.count - a.count || b.lastSeenAt - a.lastSeenAt,
  );

  if (targetItems.length === 0) {
    return 'Es sind aktuell keine offenen Baustein-Wünsche auf der Ideen-Liste vorhanden.';
  }

  const lines: string[] = [
    'Bitte erweitere meine Web-App „StyleMixer“ (StilMixer) um die folgenden fehlenden Design-Bausteine aus dem Nutzer-Backlog.',
    `Der bestehende Katalog umfasst aktuell ${totalExistingBlocks} Bausteine. Verändere keine vorhandenen Bausteine, den Hell-/Dunkelmodus oder die Live-Vorschau.`,
    '',
    '### Neue Bausteine (bitte alle sauber ergänzen):',
  ];

  targetItems.forEach((item, index) => {
    const { categoryLabel, subgroupLabel } = resolveCategoryLabels(
      item.category,
      item.subgroup,
      categories,
    );
    lines.push(
      `${index + 1}. **${item.name}** (${item.count}× gewünscht)`,
      `   - Kategorie: ${categoryLabel}`,
      `   - Untergruppe: ${subgroupLabel}`,
      `   - Visuelle Wirkung: ${item.description}`,
      `   - Begründung / Nutzen: ${item.reason}`,
    );
  });

  lines.push(
    '',
    '### Technisches Datenformat & Einbau-Vorgaben:',
    '- Füge alle neuen Einträge mit eindeutiger ID (z. B. `pat-...`, `fx-...`, `surf-...`, `era-...`, `col-...`, `shp-...`, `typ-...`, `sticker-...`) in `src/data/blocksExtended.ts` (oder ein neues Datenmodul, das in `src/data/blocks.ts` eingebunden wird) ein.',
    '- Jeder Eintrag muss dem TypeScript-Typ `StyleBlock` in `src/types/style.ts` entsprechen:',
    '  `{ id, name, categoryId, subgroupId, description, tags, moods, effectClasses, cssVars?, swatchStyle: { background, border?, color?, label? }, layer?, featured? }`',
    '- Ergänze die zugehörigen CSS-Regeln (`.sm-...`) sauber in `src/index.css` – kompatibel mit `.sm-appearance-light` und `.sm-appearance-dark` sowie dem optionalen Farb-Fokus (`--fx-c1`..`--fx-c4`, `--sm-accent`).',
    '- Falls ein Baustein ein Sticker-Set oder interaktiver Maus-/Klick-/Scroll-Effekt ist, ergänze ihn entsprechend in `src/data/stickers.ts` bzw. `src/components/InteractiveFxLayer.tsx`.',
    '- Prüfe abschließend mit den bestehenden Unit-Tests (`npm test`), `npm run lint` und `npm run build`, dass alle IDs eindeutig sind und für jede `effectClass` eine CSS-Regel existiert.',
  );

  return lines.join('\n');
}

function safeIsoTimestamp(value: unknown): string {
  const date = typeof value === 'number' || typeof value === 'string' ? new Date(value) : new Date(NaN);
  return Number.isNaN(date.getTime()) ? new Date(0).toISOString() : date.toISOString();
}

/** Exportiert die fehlenden Bausteine als sauber formatiertes JSON für die Weiterverarbeitung. */
export function buildMissingBlocksJson(
  items: BacklogBlockItem[],
  options?: { onlyOpen?: boolean },
): string {
  const onlyOpen = options?.onlyOpen ?? false;
  const target = onlyOpen ? items.filter((i) => i.status === 'open') : items;
  const payload = target.map((item) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    subgroup: item.subgroup,
    description: item.description,
    reason: item.reason,
    count: item.count,
    status: item.status,
    firstSeenAt: safeIsoTimestamp(item.firstSeenAt),
    lastSeenAt: safeIsoTimestamp(item.lastSeenAt),
  }));
  return JSON.stringify(payload, null, 2);
}
