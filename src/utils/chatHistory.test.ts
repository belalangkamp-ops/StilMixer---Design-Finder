import assert from 'node:assert/strict';
import test from 'node:test';
import { AiChatSession, AssistantMessage } from '../types/style';
import {
  buildLocalMixNameSuggestion,
  deriveChatTitle,
  pruneChatHistory,
  splitChatSessions,
  toggleChatSessionFavorite,
  upsertChatSession,
} from './chatHistory';

function makeMsg(role: 'user' | 'assistant', text: string, extra?: Partial<AssistantMessage>): AssistantMessage {
  return {
    id: `m-${Math.random().toString(36).slice(2)}`,
    role,
    text,
    createdAt: Date.now(),
    ...extra,
  };
}

function makeSession(id: string, updatedAt: number, isFavorite = false): AiChatSession {
  return {
    id,
    title: `Chat ${id}`,
    messages: [makeMsg('user', `Wunsch ${id}`)],
    isFavorite,
    createdAt: updatedAt,
    updatedAt,
  };
}

test('pruneChatHistory keeps ALL favorite chats and exactly the latest 10 non-favorite chats', () => {
  const sessions: AiChatSession[] = [];
  // 14 recent non-favorite chats
  for (let i = 1; i <= 14; i += 1) {
    sessions.push(makeSession(`recent-${i}`, i * 1000, false));
  }
  // 4 older favorite chats (must ALL survive!)
  for (let i = 1; i <= 4; i += 1) {
    sessions.push(makeSession(`fav-${i}`, i * 10, true));
  }

  const pruned = pruneChatHistory(sessions, 10);
  const { favoriteChats, recentChats } = splitChatSessions(pruned, 10);

  assert.equal(favoriteChats.length, 4);
  assert.equal(recentChats.length, 10);
  assert.equal(pruned.length, 14);
  // Newest 10 non-favorites are recent-14 down to recent-5
  assert.equal(recentChats[0].id, 'recent-14');
  assert.equal(recentChats[9].id, 'recent-5');
  assert.ok(!recentChats.some((c) => c.id === 'recent-4'));
  assert.ok(favoriteChats.some((c) => c.id === 'fav-1'));
});

test('upsertChatSession preserves existing favorite flag and prunes recents', () => {
  const base = [makeSession('c1', 100, true)];
  const updated = upsertChatSession(base, {
    ...base[0],
    title: 'Aktualisiert',
    isFavorite: false, // darf bestehenden Favorit-Status nicht löschen
    updatedAt: 500,
  });
  assert.equal(updated.length, 1);
  assert.equal(updated[0].isFavorite, true);
  assert.equal(updated[0].title, 'Aktualisiert');

  const toggled = toggleChatSessionFavorite(updated, 'c1');
  assert.equal(toggled[0].isFavorite, false);
});

test('deriveChatTitle and buildLocalMixNameSuggestion prioritize AI topic and chat context', () => {
  const messages = [
    makeMsg('user', 'Bau mir eine Webseite für unseren Minecraft-Server mit Pixel-Look'),
    makeMsg('assistant', 'Gerne!', {
      suggestion: {
        reply: 'Gerne!',
        topic: 'Minecraft-Server',
        selectedIds: [],
        droppedInvalidIds: [],
        missingBlocks: [],
      },
    }),
  ];

  assert.equal(deriveChatTitle(messages), 'Minecraft-Server');

  const fromTopic = buildLocalMixNameSuggestion({
    activeIds: [],
    colorFocus: { enabled: true, hex: '#16A34A', name: 'Grün', strength: 80 },
    templateId: 'profile',
    appearance: 'dark',
    messages,
    aiCreations: {
      topic: 'BlockCraft Server',
      themeEnabled: false,
      customTheme: null,
      customLayouts: [],
      activeLayoutId: null,
      freeCanvases: [],
      activeCanvasId: null,
      customBlocks: [],
      webImages: [],
      updatedAt: 1,
    },
  });
  assert.equal(fromTopic, 'BlockCraft Server');

  const fallbackNoChat = buildLocalMixNameSuggestion({
    activeIds: ['surf-liquid-glass'],
    colorFocus: { enabled: true, hex: '#DB2777', name: 'Pink', strength: 75 },
    templateId: 'club',
    appearance: 'dark',
  });
  assert.ok(fallbackNoChat.includes('Verein'));
  assert.ok(fallbackNoChat.includes('Liquid Glass'));
});
