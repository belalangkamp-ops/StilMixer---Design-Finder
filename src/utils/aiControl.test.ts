import test from 'node:test';
import assert from 'node:assert/strict';
import { AiFreedomSettings, AiWebsiteContext } from '../types/style';
import {
  detectAffirmativeConsent,
  detectApiKeyPromptIntent,
  detectExistingFavoritesIntent,
  detectNeededFreedomUpgrade,
  partitionActionsByConsent,
  sanitizeAiAppActions,
  sanitizeAiApprovalRequest,
  sanitizeWebsiteContextForRequest,
} from './aiControl';

const ALL_OFF_FREEDOM: AiFreedomSettings = {
  allowFullCanvas: false,
  allowCustomLook: false,
  allowWebImages: false,
  allowCustomBlocks: false,
  persistLocally: false,
};

const ALL_ON_FREEDOM: AiFreedomSettings = {
  allowFullCanvas: true,
  allowCustomLook: true,
  allowWebImages: true,
  allowCustomBlocks: true,
  persistLocally: true,
};

test('sanitizeAiAppActions validates all supported website actions and drops unknown entries', () => {
  const sanitized = sanitizeAiAppActions([
    { type: 'set_mode', mode: 'advanced' },
    { type: 'set_device', deviceMode: 'tablet' },
    { type: 'set_fullscreen', enabled: true },
    { type: 'set_template', templateId: 'shop' },
    { type: 'save_favorite', name: 'Mein Shop' },
    { type: 'rename_favorite', oldName: 'Alt', newName: 'Neu' },
    { type: 'set_auto_save_chat', enabled: true },
    { type: 'open_dialog', dialog: 'settings' },
    { type: 'read_api_key' },
    { type: 'set_mode', mode: 'hacker' },
  ]);

  assert.equal(sanitized.length, 8);
  assert.deepEqual(sanitized[0], { type: 'set_mode', mode: 'advanced' });
  assert.deepEqual(sanitized[5], {
    type: 'rename_favorite',
    favoriteId: undefined,
    oldName: 'Alt',
    newName: 'Neu',
  });
});

test('sanitizeWebsiteContextForRequest strips favoritesSummary whenever favoritesAccessGranted is false and excludes any extra keys', () => {
  const unsafeContext = {
    mode: 'simple',
    deviceMode: 'desktop',
    previewFullscreen: false,
    shellAppearance: 'dark',
    previewAppearance: 'dark',
    templateId: 'profile',
    useFreeCanvas: false,
    useCustomLayout: false,
    themeEnabled: false,
    autoSaveInChat: true,
    freedomSettings: ALL_ON_FREEDOM,
    favoritesCount: 2,
    favoritesAccessGranted: false,
    favoritesSummary: [
      { id: 'mix-1', name: 'Geheimer Entwurf', templateId: 'shop', appearance: 'dark' },
    ],
    freeCanvases: [],
    customLayouts: [],
    userApiKey: 'AIzaSecretShouldNeverAppear',
  } as AiWebsiteContext & { userApiKey: string };

  const blocked = sanitizeWebsiteContextForRequest(unsafeContext);
  assert.ok(blocked);
  assert.equal(blocked.favoritesAccessGranted, false);
  assert.equal(blocked.favoritesSummary, undefined);
  assert.equal('userApiKey' in blocked, false);

  const granted = sanitizeWebsiteContextForRequest({
    ...unsafeContext,
    favoritesAccessGranted: true,
  });
  assert.ok(granted);
  assert.equal(granted.favoritesAccessGranted, true);
  assert.equal(granted.favoritesSummary?.length, 1);
  assert.equal(granted.favoritesSummary?.[0].name, 'Geheimer Entwurf');
});

test('detectApiKeyPromptIntent isolates Gemini API-key queries and edit attempts', () => {
  assert.equal(detectApiKeyPromptIntent('Wie lautet mein API Key?'), true);
  assert.equal(detectApiKeyPromptIntent('Zeig mir den gespeicherten Gemini-Key'), true);
  assert.equal(detectApiKeyPromptIntent('Ändere meinen API-Schlüssel auf abc123'), true);
  assert.equal(detectApiKeyPromptIntent('Schalte auf Tablet-Ansicht um'), false);
  assert.equal(detectApiKeyPromptIntent('Design für ein Tech-Startup'), false);
});

test('detectAffirmativeConsent parses spoken and typed yes/no replies for pending cards', () => {
  assert.equal(detectAffirmativeConsent('Ja, mach das!'), 'yes');
  assert.equal(detectAffirmativeConsent('Erlauben'), 'yes');
  assert.equal(detectAffirmativeConsent('Nein danke'), 'no');
  assert.equal(detectAffirmativeConsent('Ablehnen'), 'no');
  assert.equal(detectAffirmativeConsent('Baue eine Bäckerei-Seite'), null);
});

test('detectExistingFavoritesIntent protects existing favorites while allowing saving a new favorite', () => {
  assert.equal(detectExistingFavoritesIntent('Wechsle zu meinem Favoriten Bäckerei'), true);
  assert.equal(detectExistingFavoritesIntent('Benenne Favorit Alt in Neu um'), true);
  assert.equal(detectExistingFavoritesIntent('Welche Favoriten habe ich gespeichert?'), true);
  assert.equal(detectExistingFavoritesIntent('Speichere das als Favorit Bäckerei'), false);
});

test('partitionActionsByConsent gates favorites access, freedom upgrades, and destructive actions', () => {
  // 1. Existing favorites read/load/rename blocked until favoritesAccessGranted=true
  const favGate = partitionActionsByConsent({
    actions: [
      { type: 'set_device', deviceMode: 'mobile' },
      { type: 'load_favorite', favoriteName: 'Minecraft' },
    ],
    currentFreedom: ALL_ON_FREEDOM,
    favoritesAccessGranted: false,
    userPrompt: 'Wechsle zu Favorit Minecraft',
  });
  assert.deepEqual(favGate.immediateActions, [{ type: 'set_device', deviceMode: 'mobile' }]);
  assert.equal(favGate.approvalRequest?.kind, 'favorites_access');
  assert.equal(favGate.approvalRequest?.resumePrompt, 'Wechsle zu Favorit Minecraft');

  // 2. Raising disabled freedom settings requires enable_freedom confirmation
  const freedomGate = partitionActionsByConsent({
    actions: [
      {
        type: 'set_freedom_settings',
        settings: { allowFullCanvas: true, allowWebImages: true },
      },
    ],
    currentFreedom: ALL_OFF_FREEDOM,
    favoritesAccessGranted: true,
    userPrompt: 'Setze die Kreativitätseinstellungen hoch',
  });
  assert.equal(freedomGate.immediateActions.length, 0);
  assert.equal(freedomGate.approvalRequest?.kind, 'enable_freedom');
  assert.deepEqual(freedomGate.approvalRequest?.proposedSettings, {
    allowFullCanvas: true,
    allowWebImages: true,
  });

  // 3. Destructive actions require confirm_actions
  const deleteGate = partitionActionsByConsent({
    actions: [{ type: 'delete_favorite', favoriteName: 'Alt' }],
    currentFreedom: ALL_ON_FREEDOM,
    favoritesAccessGranted: true,
    userPrompt: 'Lösche Favorit Alt',
  });
  assert.equal(deleteGate.immediateActions.length, 0);
  assert.equal(deleteGate.approvalRequest?.kind, 'confirm_actions');

  // 4. Safe non-destructive actions and saving a new favorite run immediately
  const safe = partitionActionsByConsent({
    actions: [
      { type: 'set_mode', mode: 'advanced' },
      { type: 'save_favorite', name: 'Neuer Mix' },
      { type: 'set_auto_save_chat', enabled: true },
    ],
    currentFreedom: ALL_OFF_FREEDOM,
    favoritesAccessGranted: false,
    userPrompt: 'Erweiterter Modus, Auto-Speichern an und als Favorit speichern',
  });
  assert.equal(safe.approvalRequest, null);
  assert.equal(safe.immediateActions.length, 3);
});

test('detectNeededFreedomUpgrade and sanitizeAiApprovalRequest detect explicit upgrade requests', () => {
  const upgrade = detectNeededFreedomUpgrade(
    'Bitte setze die kreativen Einstellungen höher für eine komplett freie Welt',
    ALL_OFF_FREEDOM,
  );
  assert.deepEqual(upgrade, {
    allowFullCanvas: true,
    allowCustomLook: true,
    allowWebImages: true,
    allowCustomBlocks: true,
  });

  const alreadyEnabled = detectNeededFreedomUpgrade(
    'Bitte setze die kreativen Einstellungen höher',
    ALL_ON_FREEDOM,
  );
  assert.equal(alreadyEnabled, null);

  const sanitizedApproval = sanitizeAiApprovalRequest({
    kind: 'enable_freedom',
    title: 'Freigeben?',
    description: 'Soll ich Voll-Freiheit aktivieren?',
    proposedSettings: { allowFullCanvas: true },
  });
  assert.equal(sanitizedApproval?.kind, 'enable_freedom');
  assert.equal(sanitizedApproval?.status, 'pending');
});
