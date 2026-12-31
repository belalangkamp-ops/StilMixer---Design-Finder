import { STYLE_BLOCKS_BY_ID } from '../data/blocks';
import { DEMO_TEMPLATES } from '../data/templates';
import {
  AiChatSession,
  AiCreationsState,
  AppearanceMode,
  AssistantMessage,
  ColorFocusState,
  DemoTemplateId,
  StyleBlock,
} from '../types/style';

export const AI_CHAT_HISTORY_STORAGE_KEY = 'stilmixer.ai-chat-history.v1';
export const MAX_RECENT_CHATS = 10;

function cleanTitle(raw: string, maxLen = 56): string {
  const cleaned = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/^["'„“‚‘`]+|["'„“‚‘`]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned) return '';
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

/**
 * Leitet einen kurzen, sprechenden deutschen Titel für einen KI-Chat her.
 */
export function deriveChatTitle(messages: AssistantMessage[], topic?: string): string {
  const fromTopic = topic ? cleanTitle(topic, 52) : '';
  if (fromTopic) return fromTopic;

  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const sug = messages[i]?.suggestion;
    const candidate =
      sug?.topic || sug?.customTheme?.name || sug?.freeCanvas?.title || sug?.customLayout?.tabLabel;
    if (candidate) {
      const cleaned = cleanTitle(candidate, 52);
      if (cleaned) return cleaned;
    }
  }

  const firstUser = messages.find((m) => m.role === 'user' && m.text.trim().length > 0);
  if (firstUser) {
    const cleaned = cleanTitle(firstUser.text, 48);
    if (cleaned) return cleaned;
  }

  return 'Neuer KI-Chat';
}

/**
 * Behält IMMER alle als Favorit markierten KI-Chats und zusätzlich genau
 * die letzten `maxRecent` (Standard: 10) nicht-favorisierten KI-Chats.
 */
export function pruneChatHistory(
  sessions: AiChatSession[],
  maxRecent = MAX_RECENT_CHATS,
): AiChatSession[] {
  const unique = new Map<string, AiChatSession>();
  for (const session of sessions) {
    if (!session || typeof session.id !== 'string' || !session.id.trim()) continue;
    const prev = unique.get(session.id);
    if (!prev || session.updatedAt >= prev.updatedAt) {
      unique.set(session.id, session);
    }
  }

  const all = Array.from(unique.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  const favorites = all.filter((s) => s.isFavorite);
  const recents = all.filter((s) => !s.isFavorite).slice(0, Math.max(0, maxRecent));

  return [...favorites, ...recents].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function upsertChatSession(
  sessions: AiChatSession[],
  nextSession: AiChatSession,
  maxRecent = MAX_RECENT_CHATS,
): AiChatSession[] {
  const existing = sessions.find((s) => s.id === nextSession.id);
  const merged: AiChatSession = existing
    ? {
        ...existing,
        ...nextSession,
        isFavorite: nextSession.isFavorite || existing.isFavorite,
        favoriteMixId: nextSession.favoriteMixId ?? existing.favoriteMixId,
        createdAt: existing.createdAt,
      }
    : nextSession;

  return pruneChatHistory(
    [merged, ...sessions.filter((s) => s.id !== merged.id)],
    maxRecent,
  );
}

export function toggleChatSessionFavorite(
  sessions: AiChatSession[],
  sessionId: string,
  favoriteMixId?: string,
  maxRecent = MAX_RECENT_CHATS,
): AiChatSession[] {
  const updated = sessions.map((s) =>
    s.id === sessionId
      ? {
          ...s,
          isFavorite: !s.isFavorite,
          favoriteMixId: favoriteMixId ?? s.favoriteMixId,
          updatedAt: s.updatedAt,
        }
      : s,
  );
  return pruneChatHistory(updated, maxRecent);
}

export function markChatSessionFavorite(
  sessions: AiChatSession[],
  sessionId: string,
  favoriteMixId?: string,
  maxRecent = MAX_RECENT_CHATS,
): AiChatSession[] {
  const updated = sessions.map((s) =>
    s.id === sessionId
      ? {
          ...s,
          isFavorite: true,
          favoriteMixId: favoriteMixId ?? s.favoriteMixId,
        }
      : s,
  );
  return pruneChatHistory(updated, maxRecent);
}

export function deleteChatSession(
  sessions: AiChatSession[],
  sessionId: string,
): AiChatSession[] {
  return sessions.filter((s) => s.id !== sessionId);
}

export function splitChatSessions(
  sessions: AiChatSession[],
  maxRecent = MAX_RECENT_CHATS,
): { favoriteChats: AiChatSession[]; recentChats: AiChatSession[] } {
  const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
  return {
    favoriteChats: sorted.filter((s) => s.isFavorite),
    recentChats: sorted.filter((s) => !s.isFavorite).slice(0, Math.max(0, maxRecent)),
  };
}

export function loadChatHistory(): AiChatSession[] {
  try {
    const raw = window.localStorage.getItem(AI_CHAT_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter(
      (item): item is AiChatSession =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        Array.isArray(item.messages) &&
        typeof item.updatedAt === 'number',
    );
    return pruneChatHistory(valid, MAX_RECENT_CHATS);
  } catch {
    return [];
  }
}

export function saveChatHistory(sessions: AiChatSession[]): void {
  try {
    const pruned = pruneChatHistory(sessions, MAX_RECENT_CHATS);
    window.localStorage.setItem(AI_CHAT_HISTORY_STORAGE_KEY, JSON.stringify(pruned));
  } catch {
    // Speicher voll oder blockiert
  }
}

export interface LocalMixNameInput {
  activeIds: string[];
  colorFocus: ColorFocusState;
  templateId: DemoTemplateId;
  appearance: AppearanceMode;
  messages?: AssistantMessage[];
  aiCreations?: AiCreationsState;
  lookup?: Record<string, StyleBlock>;
}

/**
 * Erzeugt sofort ohne Netzwerk/API einen passenden Namensvorschlag für einen Favoriten.
 * Priorisiert KI-Thema / KI-Chat-Kontext und nutzt sonst Template + prägnanten Baustein.
 */
export function buildLocalMixNameSuggestion(input: LocalMixNameInput): string {
  const lookup = input.lookup ?? STYLE_BLOCKS_BY_ID;

  // 1. Explizites Thema aus KI-Assistent
  const topic = input.aiCreations?.topic?.trim();
  if (topic) return cleanTitle(topic, 48);

  // 2. Aktive KI-Kreationen
  const canvasTitle = input.aiCreations?.freeCanvases[0]?.title?.trim();
  if (canvasTitle) return cleanTitle(canvasTitle, 48);
  const layoutLabel = input.aiCreations?.customLayouts[0]?.tabLabel?.trim();
  if (layoutLabel) return cleanTitle(layoutLabel, 48);
  const themeName = input.aiCreations?.themeEnabled ? input.aiCreations.customTheme?.name?.trim() : '';
  if (themeName) return cleanTitle(themeName, 48);

  // 3. KI-Chat-Verlauf auswerten
  const messages = input.messages ?? [];
  if (messages.length > 0) {
    const fromChat = deriveChatTitle(messages);
    if (fromChat && fromChat !== 'Neuer KI-Chat') {
      return cleanTitle(fromChat, 48);
    }
  }

  // 4. Lokaler Fallback aus Template, prägnantem Baustein und Erscheinungsbild
  const tplLabel = DEMO_TEMPLATES[input.templateId]?.label ?? 'Webseite';
  const shortTpl = tplLabel.split('/')[0]?.trim() || 'Webseite';
  const firstBlocks = input.activeIds
    .map((id) => lookup[id]?.name)
    .filter((n): n is string => Boolean(n));

  if (firstBlocks.length > 0) {
    return cleanTitle(`${shortTpl} – ${firstBlocks[0]}`, 48);
  }
  if (input.colorFocus.enabled && input.colorFocus.name) {
    return cleanTitle(`${shortTpl} ${input.appearance === 'dark' ? 'Dunkel' : 'Hell'} (${input.colorFocus.name})`, 48);
  }
  return cleanTitle(`${shortTpl} ${input.appearance === 'dark' ? 'Dunkel' : 'Hell'}`, 48);
}
