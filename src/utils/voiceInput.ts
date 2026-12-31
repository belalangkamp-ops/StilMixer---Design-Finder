/**
 * Sprachaufnahme & intelligente Transkript-Bereinigung für den KI-Assistenten:
 * 1. Erst vollständig sprechen (MediaRecorder), danach als Audio transkribieren.
 * 2. Füllwörter wie „äh“, „ähm“, „hm“ und Stotterer sauber entfernen.
 */

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/aac',
  'audio/flac',
]);

export function normalizeAudioMimeType(rawMime: string): string {
  const base = (rawMime || '').split(';')[0].trim().toLowerCase();
  if (ALLOWED_AUDIO_MIME_TYPES.has(base)) return base;
  if (base === 'audio/x-m4a' || base === 'audio/m4a') return 'audio/mp4';
  if (base === 'audio/x-wav') return 'audio/wav';
  return 'audio/webm';
}

export function pickSupportedAudioMimeType(): string {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return 'audio/webm';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const candidate of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return '';
}

export function formatRecordingDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Lokale Bereinigung gesprochener deutscher Texte:
 * entfernt Füllwörter („äh“, „ähm“, „öhm“, „hm“, „mhm“) und direkte Wortwiederholungen,
 * ohne echte Wörter wie „ähnlich“ oder „Ähre“ anzutasten.
 */
export function cleanSpokenTranscriptLocal(raw: string): string {
  let text = (raw || '').trim();
  if (!text) return '';

  // Isolierte Fülllaute entfernen (inkl. nachfolgendem Komma)
  text = text.replace(
    /(?:^|[\s,;:])(?:ä+h+m*|ö+h+m*|e+h+m*|h+m+|m+h+m+|ü+h+m*)(?=$|[\s,.;:!?])/gi,
    ' ',
  );

  // Direkte Stotter-Wiederholungen einzelner Wörter entfernen (z. B. "ich ich", "und und")
  text = text.replace(/\b([\p{L}]+)\s+\1\b/giu, '$1');

  // Mehrfach-Satzzeichen & Leerzeichen aufräumen
  text = text
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:])\s*\1+/g, '$1')
    .replace(/[,;:]+\s*([.!?])/g, '$1')
    .replace(/^[\s,;:.]+/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const VOICE_CLEANUP_SYSTEM_INSTRUCTION =
  'Bereinige dieses diktierte deutsche Sprach-Transkript für ein Design-Prompt-Feld. ' +
  'Entferne Füllwörter (wie äh, ähm, öhm, hm, mhm, halt, sozusagen), Stotterer und Wortwiederholungen, ' +
  'korrigiere Zeichensetzung und Groß-/Kleinschreibung, aber behalte Bedeutung, Stilwünsche und Fachbegriffe exakt bei. ' +
  'Gib ausschließlich den bereinigten Prompt-Text zurück, ohne Anführungszeichen, Einleitung oder Erklärung.';

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Audio konnte nicht gelesen werden.'));
    reader.readAsDataURL(blob);
  });
}

export interface TranscribeResult {
  ok: true;
  text: string;
  rawText: string;
}

export interface TranscribeError {
  ok: false;
  error: string;
  needsApiKey?: boolean;
}

async function transcribeDirectlyWithUserKey(
  audioBase64: string,
  mimeType: string,
  apiKey: string,
): Promise<TranscribeResult | TranscribeError> {
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';
  const headers = {
    'Content-Type': 'application/json',
    'x-goog-api-key': apiKey,
  };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: 'Transkribiere diese deutsche Sprachaufnahme vollständig und genau.',
          },
        ],
        store: false,
      }),
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403 || res.status === 400) {
        return {
          ok: false,
          needsApiKey: true,
          error: 'Der Gemini API-Key wurde abgelehnt oder ist ungültig. Bitte prüfe deinen Key in den Einstellungen.',
        };
      }
      if (res.status === 429) {
        return {
          ok: false,
          error: 'Das Gemini-Kontingent ist vorübergehend erreicht. Bitte versuche es gleich noch einmal.',
        };
      }
      return {
        ok: false,
        error: `Die Spracheingabe konnte nicht transkribiert werden (HTTP ${res.status}).`,
      };
    }

    const data = (await res.json()) as { output_text?: string };
    const rawText = (data.output_text ?? '').trim();
    if (!rawText) {
      return {
        ok: false,
        error: 'Es wurde keine verständliche Sprache erkannt. Bitte versuche es noch einmal.',
      };
    }

    let cleanedText = cleanSpokenTranscriptLocal(rawText);
    try {
      const cleanRes = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: 'gemini-helium',
          input: rawText,
          system_instruction: VOICE_CLEANUP_SYSTEM_INSTRUCTION,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
      });
      if (cleanRes.ok) {
        const cleanData = (await cleanRes.json()) as { output_text?: string };
        const candidate = (cleanData.output_text ?? '').trim();
        if (candidate) {
          cleanedText = candidate.replace(/^["„](.*)["“]$/s, '$1').trim();
        }
      }
    } catch {
      // Fallback bleibt cleanSpokenTranscriptLocal(rawText)
    }

    return { ok: true, rawText, text: cleanedText };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unbekannter Netzwerkfehler';
    return {
      ok: false,
      error: `Verbindung zur Spracherkennung fehlgeschlagen: ${msg}`,
    };
  }
}

export async function transcribeAudioPrompt(params: {
  blob: Blob;
  userApiKey: string;
}): Promise<TranscribeResult | TranscribeError> {
  const mimeType = normalizeAudioMimeType(params.blob.type);
  const audioBase64 = await blobToBase64(params.blob);
  const trimmedKey = params.userApiKey.trim();

  if (!audioBase64) {
    return { ok: false, error: 'Die Aufnahme ist leer. Bitte sprich kurz ins Mikrofon.' };
  }

  // Bei vorhandenem eigenem Key direkt transkribieren (funktioniert auch auf GitHub Pages)
  if (trimmedKey) {
    return transcribeDirectlyWithUserKey(audioBase64, mimeType, trimmedKey);
  }

  try {
    const res = await fetch('/api/ai/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioBase64, mimeType }),
    });

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        needsApiKey: true,
        error: 'Für die Spracheingabe ohne eigenen Server trage bitte deinen Gemini API-Key in den Einstellungen ein.',
      };
    }

    const payload = (await res.json()) as {
      rawText?: string;
      text?: string;
      error?: string;
      code?: string;
    };

    if (!res.ok) {
      return {
        ok: false,
        needsApiKey: payload.code === 'MISSING_KEY' || payload.code === 'INVALID_KEY',
        error: payload.error || 'Die Spracheingabe konnte nicht verarbeitet werden.',
      };
    }

    const text = (payload.text ?? payload.rawText ?? '').trim();
    if (!text) {
      return {
        ok: false,
        error: 'Es wurde keine verständliche Sprache erkannt. Bitte versuche es noch einmal.',
      };
    }
    return {
      ok: true,
      rawText: (payload.rawText ?? text).trim(),
      text,
    };
  } catch {
    return {
      ok: false,
      needsApiKey: true,
      error: 'Der Sprach-Server ist nicht erreichbar. Bitte trage deinen eigenen Gemini API-Key in den Einstellungen ein.',
    };
  }
}
