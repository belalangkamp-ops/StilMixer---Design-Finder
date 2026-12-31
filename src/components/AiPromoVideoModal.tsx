import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Code2,
  ExternalLink,
  Eye,
  HardDrive,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Lock,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import {
  canSkipPromo,
  clampAdvanceAtSpeechBoundary,
  DEFAULT_PROMO_SOUND_ON,
  getActivePromoSceneIndex,
  getMaxAllowedSeekMs,
  getPromoSceneNarration,
  getSceneLocalProgress,
  getSkipCountdownSeconds,
  pickPreferredGermanVoice,
  PROMO_SCENES,
  PROMO_TOTAL_MS,
  type PromoSceneId,
} from '../utils/promoVideo';
import promoHeroAudio from '../assets/audio/promo-hero.mp3';
import promoMorphsAudio from '../assets/audio/promo-morphs.mp3';
import promoFeaturesAudio from '../assets/audio/promo-features.mp3';
import promoSettingsAudio from '../assets/audio/promo-settings.mp3';
import promoPrivacyAudio from '../assets/audio/promo-privacy.mp3';
import promoCtaAudio from '../assets/audio/promo-cta.mp3';

const PROMO_SCENE_AUDIO_URLS: Record<PromoSceneId, string> = {
  hero: promoHeroAudio,
  morphs: promoMorphsAudio,
  features: promoFeaturesAudio,
  settings: promoSettingsAudio,
  privacy: promoPrivacyAudio,
  cta: promoCtaAudio,
};

interface AiPromoVideoModalProps {
  open: boolean;
  /** Erzwingt die 10-Sekunden-Sperre (beim ersten Öffnen aktiv, beim erneuten Abspielen aus den Einstellungen optional deaktiviert). */
  enforceSkipLock?: boolean;
  onClose: () => void;
  onStartAssistant: () => void;
  onStartFullScope?: () => void;
}

const HERO_PROMPT = 'Minecraft-Welt mit Inventar, Holz-Rahmen & Wald-Bild';

function playSubtleChime(ctxRef: React.MutableRefObject<AudioContext | null>, freq: number, duration = 0.28) {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.022, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Web Audio blockiert oder nicht verfügbar
  }
}

/** Miniatur-Vorschauen für die schnellen Verwandlungen zwischen Sekunde 5,5 und 10 */
const MorphWorldPreview: React.FC<{ worldIndex: number }> = ({ worldIndex }) => {
  if (worldIndex === 0) {
    // Minecraft-Welt
    return (
      <div className="h-full w-full flex flex-col justify-between bg-gradient-to-b from-sky-400 via-sky-300 to-emerald-200 p-4 text-left font-mono-ui overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="px-2.5 py-1 bg-[#4b4b4b] border-2 border-[#1e1e1e] text-[#f9fafb] text-[11px] font-bold tracking-wider shadow-[3px_3px_0_#1e1e1e]">
            BLOCKWELT CRAFT
          </div>
          <div className="flex gap-1">
            {['bg-red-500', 'bg-red-500', 'bg-red-500', 'bg-amber-400'].map((c, idx) => (
              <span key={idx} className={`w-3.5 h-3.5 ${c} border-2 border-[#1e1e1e] inline-block`} />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 my-2">
          {[
            { title: 'Werkbank', color: 'bg-[#a16207]', accent: 'bg-[#facc15]' },
            { title: 'Wald-Biom', color: 'bg-[#15803d]', accent: 'bg-[#4ade80]' },
            { title: 'Schatzkarte', color: 'bg-[#0369a1]', accent: 'bg-[#38bdf8]' },
          ].map((card) => (
            <div
              key={card.title}
              className="bg-[#c6c6c6] border-4 border-t-[#f5f5f5] border-l-[#f5f5f5] border-r-[#555] border-b-[#555] p-2.5 shadow-[4px_4px_0_rgba(0,0,0,0.4)]"
            >
              <div className={`w-7 h-7 ${card.color} border-2 border-[#1e1e1e] mb-1.5 flex items-center justify-center`}>
                <span className={`w-3 h-3 ${card.accent}`} />
              </div>
              <div className="text-[11px] font-bold text-[#1f2937]">{card.title}</div>
              <div className="mt-1.5 h-2 bg-[#555]/40 w-4/5" />
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex justify-center gap-1 bg-[#3b3b3b]/90 p-1.5 border-2 border-[#1e1e1e] mx-auto">
            {['bg-emerald-500', 'bg-amber-700', 'bg-stone-400', 'bg-cyan-400', 'bg-amber-400', 'bg-rose-500'].map(
              (c, idx) => (
                <div
                  key={idx}
                  className={`w-6 h-6 bg-[#8b8b8b] border-2 ${
                    idx === 3 ? 'border-white scale-110' : 'border-[#373737]'
                  } flex items-center justify-center`}
                >
                  <span className={`w-3.5 h-3.5 ${c} border border-black/40`} />
                </div>
              ),
            )}
          </div>
          <div className="h-3 bg-gradient-to-b from-[#4ade80] via-[#16a34a] to-[#78350f] border-t-2 border-[#14532d] -mx-4 -mb-4" />
        </div>
      </div>
    );
  }

  if (worldIndex === 1) {
    // Retro Windows 95 OS
    return (
      <div className="h-full w-full flex flex-col justify-between bg-[#008080] p-3 text-left font-mono-ui overflow-hidden">
        <div className="flex gap-3 items-start flex-1">
          <div className="flex flex-col gap-2.5 text-white text-[9.5px] items-center shrink-0">
            <div className="flex flex-col items-center gap-0.5">
              <div className="w-7 h-6 bg-amber-200 border border-black shadow-[1px_1px_0_#000]" />
              <span>Ordner</span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <div className="w-7 h-6 bg-slate-200 border border-black shadow-[1px_1px_0_#000]" />
              <span>Diskette</span>
            </div>
          </div>

          <div className="flex-1 bg-[#c0c0c0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-r from-[#000080] to-[#1084d0] text-white px-2 py-1 flex items-center justify-between text-[11px] font-bold">
              <span>StilMixer_95.exe</span>
              <span className="flex gap-1">
                {['_', '□', '×'].map((s) => (
                  <span
                    key={s}
                    className="w-4 h-3.5 bg-[#c0c0c0] text-black text-[9px] leading-none flex items-center justify-center border border-t-white border-l-white border-r-black border-b-black"
                  >
                    {s}
                  </span>
                ))}
              </span>
            </div>
            <div className="p-3 text-black text-[11px] space-y-2">
              <p className="font-bold">Willkommen in deinem Retro-Desktop!</p>
              <div className="bg-white border-2 border-t-[#404040] border-l-[#404040] border-r-white border-b-white p-2 text-[10px]">
                ✓ Eigene Fensterrahmen
                <br />✓ Klassische Taskleiste unten
              </div>
              <div className="flex gap-2">
                <span className="px-3 py-1 bg-[#c0c0c0] border-2 border-t-white border-l-white border-r-black border-b-black font-bold text-[10px]">
                  OK
                </span>
                <span className="px-3 py-1 bg-[#c0c0c0] border-2 border-t-white border-l-white border-r-black border-b-black text-[10px]">
                  Optionen
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#c0c0c0] border-t-2 border-white -mx-3 -mb-3 px-2 py-1 flex items-center justify-between text-black text-[10px]">
          <span className="px-2 py-0.5 border-2 border-t-white border-l-white border-r-black border-b-black font-bold">
            Start
          </span>
          <span className="px-2 py-0.5 border border-t-[#404040] border-l-[#404040] border-r-white border-b-white bg-[#dfdfdf]">
            22:48
          </span>
        </div>
      </div>
    );
  }

  if (worldIndex === 2) {
    // Raumschiff-HUD
    return (
      <div className="h-full w-full flex flex-col justify-between bg-[#030712] p-4 text-cyan-200 font-mono-ui relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 50%, rgba(6,182,212,0.35), transparent 60%), linear-gradient(rgba(34,211,238,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.14) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 24px 24px, 24px 24px',
          }}
        />
        <div className="relative z-10 flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-[0.2em] text-cyan-300">ORION // KOMMANDOBRÜCKE</span>
          <span className="px-2 py-0.5 border border-emerald-400/60 bg-emerald-500/15 text-emerald-300 text-[10px]">
            SYSTEME BEREIT
          </span>
        </div>
        <div className="relative z-10 grid grid-cols-3 gap-3 items-center my-1">
          <div className="col-span-1 aspect-square max-h-[120px] rounded-full border-2 border-cyan-400/60 bg-cyan-500/10 flex items-center justify-center relative">
            <div className="w-2/3 h-2/3 rounded-full border border-cyan-300/40 flex items-center justify-center">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-300 shadow-[0_0_12px_#22d3ee]" />
            </div>
            <div className="absolute top-3 right-5 w-1.5 h-1.5 rounded-full bg-pink-400 animate-ping" />
          </div>
          <div className="col-span-2 space-y-2">
            {[
              { label: 'SCHILD', val: '94%', w: '94%', color: 'bg-cyan-400' },
              { label: 'REAKTOR', val: '78%', w: '78%', color: 'bg-violet-400' },
              { label: 'WARP-KURS', val: '100%', w: '100%', color: 'bg-emerald-400' },
            ].map((bar) => (
              <div key={bar.label} className="bg-slate-900/80 border border-cyan-500/35 px-2.5 py-1.5">
                <div className="flex justify-between text-[10px] mb-1">
                  <span>{bar.label}</span>
                  <span className="text-white font-bold">{bar.val}</span>
                </div>
                <div className="h-1.5 bg-slate-800 overflow-hidden">
                  <div className={`h-full ${bar.color}`} style={{ width: bar.w }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 flex justify-between text-[10px] text-cyan-400/80">
          <span>SEKTOR 07-ALPHA</span>
          <span>KI-KODIERUNG AKTIV</span>
        </div>
      </div>
    );
  }

  // Bäckerei-Shop
  return (
    <div className="h-full w-full flex flex-col justify-between bg-gradient-to-br from-[#fff8ee] via-[#fef2df] to-[#fde6c4] p-4 text-[#3b2314] text-left overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#b45309]/20 pb-2">
        <span className="font-display-ui font-bold text-sm tracking-tight text-[#7c2d12]">Goldkruste Bäckerei</span>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#b45309]/10 text-[#92400e]">
          Täglich ab 06:00
        </span>
      </div>
      <div className="my-auto py-2">
        <div className="text-[10px] uppercase tracking-[0.18em] text-[#b45309] font-bold">Handwerklich &amp; warm</div>
        <h4 className="font-display-ui text-xl font-extrabold leading-tight text-[#431407] mt-0.5">
          Knusprig aus dem Steinofen
        </h4>
        <div className="grid grid-cols-3 gap-2 mt-3">
          {[
            { name: 'Sauerteig', price: '4,90 €' },
            { name: 'Croissant', price: '2,20 €' },
            { name: 'Zimtschnecke', price: '3,10 €' },
          ].map((item) => (
            <div key={item.name} className="rounded-xl bg-white/85 border border-[#b45309]/20 p-2 shadow-xs">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 mb-1.5" />
              <div className="text-[10.5px] font-bold">{item.name}</div>
              <div className="text-[10px] text-[#b45309] font-semibold">{item.price}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-end">
        <span className="px-3 py-1 rounded-full bg-[#9a3412] text-white text-[10.5px] font-bold shadow-sm">
          Vorbestellen →
        </span>
      </div>
    </div>
  );
};

export const AiPromoVideoModal: React.FC<AiPromoVideoModalProps> = ({
  open,
  enforceSkipLock = true,
  onClose,
  onStartAssistant,
  onStartFullScope,
}) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [soundOn, setSoundOn] = useState(DEFAULT_PROMO_SOUND_ON);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const prevSceneRef = useRef<number>(-1);
  const prevWorldRef = useRef<number>(-1);
  const lastSpokenSceneRef = useRef<number>(-1);
  const speechBlockedRef = useRef<boolean>(false);
  const speechBusyRef = useRef<boolean>(false);
  const speechSceneIndexRef = useRef<number>(-1);
  const speechStartedAtRef = useRef<number>(0);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const synthActiveRef = useRef<boolean>(false);

  const stopSpeech = useCallback(() => {
    speechBusyRef.current = false;
    speechSceneIndexRef.current = -1;
    synthActiveRef.current = false;
    const audio = audioElRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignorieren
      }
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Sprachausgabe im Browser nicht verfügbar
    }
  }, []);

  const speakFallbackSynthesis = useCallback((sceneId: PromoSceneId, sceneIndex: number) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const text = getPromoSceneNarration(sceneId);
      if (!text) return;

      const synth = window.speechSynthesis;
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'de-DE';
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const preferredVoice = pickPreferredGermanVoice(synth.getVoices());
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onstart = () => {
        speechBlockedRef.current = false;
        speechBusyRef.current = true;
        synthActiveRef.current = true;
        speechSceneIndexRef.current = sceneIndex;
        speechStartedAtRef.current = performance.now();
      };
      utterance.onend = () => {
        if (speechSceneIndexRef.current === sceneIndex) {
          speechBusyRef.current = false;
          synthActiveRef.current = false;
        }
      };
      utterance.onerror = (ev) => {
        if (speechSceneIndexRef.current === sceneIndex) {
          speechBusyRef.current = false;
          synthActiveRef.current = false;
        }
        if (ev.error === 'not-allowed') {
          speechBlockedRef.current = true;
        }
      };

      lastSpokenSceneRef.current = sceneIndex;
      speechSceneIndexRef.current = sceneIndex;
      speechBusyRef.current = true;
      synthActiveRef.current = true;
      speechStartedAtRef.current = performance.now();
      synth.speak(utterance);
    } catch {
      speechBusyRef.current = false;
      synthActiveRef.current = false;
    }
  }, []);

  const speakScene = useCallback(
    (sceneId: PromoSceneId, sceneIndex: number) => {
      const audioSrc = PROMO_SCENE_AUDIO_URLS[sceneId];
      if (!audioSrc || typeof Audio === 'undefined') {
        speakFallbackSynthesis(sceneId, sceneIndex);
        return;
      }

      try {
        try {
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
        } catch {
          // Ignorieren
        }
        synthActiveRef.current = false;

        const audio = audioElRef.current ?? new Audio();
        audioElRef.current = audio;
        audio.onended = null;
        audio.onerror = null;
        audio.onplaying = null;
        audio.pause();
        audio.preload = 'auto';
        audio.volume = 1.0;
        audio.src = audioSrc;
        audio.currentTime = 0;

        lastSpokenSceneRef.current = sceneIndex;
        speechSceneIndexRef.current = sceneIndex;
        speechBusyRef.current = true;
        speechStartedAtRef.current = performance.now();

        audio.onplaying = () => {
          speechBlockedRef.current = false;
        };
        audio.onended = () => {
          if (speechSceneIndexRef.current === sceneIndex) {
            speechBusyRef.current = false;
          }
        };
        audio.onerror = () => {
          if (speechSceneIndexRef.current === sceneIndex) {
            speechBusyRef.current = false;
            speakFallbackSynthesis(sceneId, sceneIndex);
          }
        };

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch((err: unknown) => {
            const name = err instanceof Error ? err.name : '';
            if (name === 'NotAllowedError') {
              speechBlockedRef.current = true;
              speechBusyRef.current = false;
              return;
            }
            if (name === 'AbortError') {
              return;
            }
            speechBusyRef.current = false;
            speakFallbackSynthesis(sceneId, sceneIndex);
          });
        }
      } catch {
        speakFallbackSynthesis(sceneId, sceneIndex);
      }
    },
    [speakFallbackSynthesis],
  );

  useEffect(() => {
    if (!open) {
      stopSpeech();
      lastSpokenSceneRef.current = -1;
      speechBlockedRef.current = false;
      return;
    }
    setElapsedMs(0);
    setPlaying(true);
    setSoundOn(DEFAULT_PROMO_SOUND_ON);
    prevSceneRef.current = -1;
    prevWorldRef.current = -1;
    lastSpokenSceneRef.current = -1;
    speechBlockedRef.current = false;
    speechBusyRef.current = false;
    speechSceneIndexRef.current = -1;
    lastFrameRef.current = null;
    return () => {
      stopSpeech();
    };
  }, [open, stopSpeech]);

  const activeSceneIndex = getActivePromoSceneIndex(elapsedMs);
  const activeScene = PROMO_SCENES[activeSceneIndex];
  const sceneProgress = getSceneLocalProgress(elapsedMs, activeSceneIndex);
  const skipUnlocked = !enforceSkipLock || canSkipPromo(elapsedMs);
  const skipCountdown = enforceSkipLock ? getSkipCountdownSeconds(elapsedMs) : 0;
  const videoFinished = elapsedMs >= PROMO_TOTAL_MS;

  const morphWorldIndex = useMemo(() => {
    if (activeScene.id !== 'morphs') return 0;
    return Math.min(3, Math.floor(sceneProgress * 4));
  }, [activeScene.id, sceneProgress]);

  const morphKeywords = ['Pixel.', 'Retro.', 'Sci-Fi.', 'Alles.'];

  // Sanfte Fortschritts-Animation via requestAnimationFrame
  useEffect(() => {
    if (!open || !playing || videoFinished) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = Math.min(120, Math.max(0, now - lastFrameRef.current));
      lastFrameRef.current = now;
      setElapsedMs((prev) => {
        const currIdx = getActivePromoSceneIndex(prev);
        const audio = audioElRef.current;
        const audioPlaying = Boolean(audio && !audio.paused && !audio.ended);
        const synth =
          typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
        const synthPlaying = synthActiveRef.current && Boolean(synth?.speaking);

        const speechStillRunning =
          soundOn &&
          !speechBlockedRef.current &&
          speechBusyRef.current &&
          speechSceneIndexRef.current === currIdx &&
          (audioPlaying || synthPlaying) &&
          now - speechStartedAtRef.current < 22_000;

        const next = clampAdvanceAtSpeechBoundary(prev, prev + delta, speechStillRunning);
        if (next >= PROMO_TOTAL_MS) {
          setPlaying(false);
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [open, playing, videoFinished, soundOn]);

  // Dezente Sound-Effekte beim Szenenwechsel (standardmäßig aktiv)
  useEffect(() => {
    if (!open || !soundOn || !playing) return;
    if (prevSceneRef.current !== activeSceneIndex) {
      prevSceneRef.current = activeSceneIndex;
      const tones = [330, 440, 523.25, 493.88, 587.33, 659.25];
      playSubtleChime(audioCtxRef, tones[activeSceneIndex] ?? 440, 0.34);
    }
  }, [open, soundOn, playing, activeSceneIndex]);

  useEffect(() => {
    if (!open || !soundOn || !playing || activeScene.id !== 'morphs') return;
    if (prevWorldRef.current !== morphWorldIndex) {
      prevWorldRef.current = morphWorldIndex;
      const notes = [392, 493.88, 587.33, 698.46];
      playSubtleChime(audioCtxRef, notes[morphWorldIndex] ?? 440, 0.16);
    }
  }, [open, soundOn, playing, activeScene.id, morphWorldIndex]);

  // Studio-Audio (oder Fallback-Sprachausgabe) passend zur jeweiligen Szene abspielen
  useEffect(() => {
    if (!open || !soundOn) {
      stopSpeech();
      lastSpokenSceneRef.current = -1;
      return;
    }
    if (!playing) {
      const audio = audioElRef.current;
      if (audio && !audio.paused) {
        audio.pause();
      }
      if (synthActiveRef.current) {
        stopSpeech();
        lastSpokenSceneRef.current = -1;
      }
      return;
    }
    if (videoFinished) return;
    if (lastSpokenSceneRef.current !== activeSceneIndex) {
      speakScene(activeScene.id, activeSceneIndex);
    } else {
      const audio = audioElRef.current;
      if (audio && audio.paused && !audio.ended && audio.src) {
        speechBusyRef.current = true;
        void audio.play().catch(() => {
          speechBusyRef.current = false;
        });
      }
    }
  }, [open, soundOn, playing, videoFinished, activeSceneIndex, activeScene.id, speakScene, stopSpeech]);

  // Falls Browser-Autoplay den Ton beim ersten Laden blockiert, bei der ersten Interaktion sanft starten
  const handleUnlockAudio = useCallback(() => {
    if (!open || !soundOn || !playing || videoFinished) return;
    if (!speechBlockedRef.current) return;
    speechBlockedRef.current = false;
    speakScene(activeScene.id, activeSceneIndex);
  }, [open, soundOn, playing, videoFinished, activeScene.id, activeSceneIndex, speakScene]);

  // Escape-Taste beachtet exakt die 10-Sekunden-Sperre
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && skipUnlocked) {
        onClose();
      } else if (e.key === ' ' && (e.target as HTMLElement)?.tagName !== 'BUTTON') {
        e.preventDefault();
        if (videoFinished) {
          stopSpeech();
          lastSpokenSceneRef.current = -1;
          prevSceneRef.current = -1;
          setElapsedMs(0);
          setPlaying(true);
        } else {
          setPlaying((p) => !p);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, skipUnlocked, onClose, videoFinished, stopSpeech]);

  const handleRestart = useCallback(() => {
    stopSpeech();
    lastSpokenSceneRef.current = -1;
    prevSceneRef.current = -1;
    prevWorldRef.current = -1;
    setElapsedMs(0);
    setPlaying(true);
    lastFrameRef.current = null;
  }, [stopSpeech]);

  const handleSeek = useCallback(
    (targetMs: number) => {
      stopSpeech();
      lastSpokenSceneRef.current = -1;
      prevSceneRef.current = -1;
      setElapsedMs((curr) => getMaxAllowedSeekMs(targetMs, curr, enforceSkipLock));
      lastFrameRef.current = null;
    },
    [enforceSkipLock, stopSpeech],
  );

  if (!open) return null;

  // Live getippter Prompt in Szene 1
  const typedLength = Math.floor(Math.min(1, Math.max(0, (sceneProgress - 0.14) / 0.62)) * HERO_PROMPT.length);
  const typedPrompt = HERO_PROMPT.slice(0, typedLength);

  // Einstellungen-Zeiger & Schalter-Status in Szene 4
  const settingStep = sceneProgress < 0.34 ? 0 : sceneProgress < 0.68 ? 1 : 2;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Werbevideo zum StilMixer KI-Assistenten"
      data-testid="ai-promo-video-modal"
      onPointerDownCapture={handleUnlockAudio}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-5"
    >
      <div className="relative w-full max-w-5xl h-[min(92vh,680px)] rounded-3xl overflow-hidden border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.85)] sm-promo-stage flex flex-col text-white">
        {/* Animiertes Hintergrund-Raster & Aurora-Licht */}
        <div className="pointer-events-none absolute inset-0 sm-promo-grid opacity-55" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-fuchsia-500/25 blur-3xl sm-promo-aurora-blob"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-24 w-[28rem] h-[28rem] rounded-full bg-cyan-500/25 blur-3xl sm-promo-aurora-blob"
          style={{ animationDelay: '-3.2s' }}
          aria-hidden="true"
        />

        {/* Obere Leiste: Label, Ton & Überspringen (10 s Sperre) */}
        <div className="relative z-20 flex items-center justify-between gap-3 px-4 sm:px-6 pt-4 pb-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-white/90">
              StilMixer KI · Trailer
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSoundOn((prev) => {
                  const next = !prev;
                  if (!next) {
                    stopSpeech();
                    lastSpokenSceneRef.current = -1;
                  } else {
                    speechBlockedRef.current = false;
                    lastSpokenSceneRef.current = -1;
                    prevSceneRef.current = -1;
                  }
                  return next;
                });
              }}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Ton & Sprachausgabe ausschalten' : 'Ton & Sprachausgabe einschalten'}
              title={soundOn ? 'Ton & Sprachausgabe ausschalten' : 'Ton & Sprachausgabe einschalten'}
              data-testid="promo-audio-toggle-btn"
              className={`h-9 w-9 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                soundOn
                  ? 'bg-cyan-400/20 hover:bg-cyan-400/30 border-cyan-300/55 shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                  : 'bg-white/10 hover:bg-white/20 border-white/15'
              }`}
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4 text-cyan-200" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-white/65" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={!skipUnlocked}
              data-testid="promo-skip-btn"
              className={`h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition-all ${
                skipUnlocked
                  ? 'bg-white text-slate-950 border-white hover:bg-cyan-100 cursor-pointer shadow-[0_0_20px_rgba(34,211,238,0.45)]'
                  : 'bg-white/10 text-white/70 border-white/20 cursor-not-allowed'
              }`}
            >
              {skipUnlocked ? (
                <>
                  <span>Überspringen</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span className="font-mono-ui">Überspringen in {skipCountdown} s</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Hauptbühne: 5 choreografierte Szenen */}
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-5 sm:px-10 py-3 overflow-hidden">
          {/* SZENE 1: Der Funke (0 - 5.5s) */}
          {activeScene.id === 'hero' && (
            <div key="hero" className="w-full max-w-3xl text-center flex flex-col items-center gap-5">
              <div className="sm-promo-pop inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gradient-to-r from-fuchsia-500/25 via-violet-500/25 to-cyan-500/25 border border-white/20 text-xs font-semibold text-cyan-200">
                <Wand2 className="w-3.5 h-3.5 text-pink-300" aria-hidden="true" />
                <span>Die Zukunft von StilMixer ist da</span>
              </div>

              <div className="space-y-1.5">
                <h2 className="sm-promo-pop font-display-ui text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.04]">
                  Ein Satz genügt.
                </h2>
                {sceneProgress > 0.24 && (
                  <p className="sm-promo-pop font-display-ui text-2xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-pink-400 via-violet-300 to-cyan-300 bg-clip-text text-transparent">
                    Das Design für deine Webseite entsteht live.
                  </p>
                )}
              </div>

              {/* Live getippte Prompt-Leiste */}
              <div
                className={`sm-promo-card-in w-full max-w-2xl rounded-2xl p-1.5 bg-gradient-to-r from-pink-500/70 via-violet-500/70 to-cyan-400/70 shadow-[0_18px_50px_rgba(139,92,246,0.45)] transition-transform duration-300 ${
                  sceneProgress > 0.8 ? 'scale-105' : 'scale-100'
                }`}
              >
                <div className="rounded-xl bg-[#0b1020]/95 px-4 py-3.5 flex items-center gap-3 text-left">
                  <Sparkles className="w-5 h-5 text-cyan-300 shrink-0" aria-hidden="true" />
                  <div className="flex-1 font-mono-ui text-xs sm:text-sm text-white/95 truncate min-h-[1.25rem]">
                    {typedPrompt || <span className="text-white/40">Beschreibe dein Wunsch-Design…</span>}
                    <span className="inline-block w-0.5 h-4 bg-cyan-300 align-middle ml-0.5 sm-promo-caret" />
                  </div>
                  <span
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition-all ${
                      sceneProgress > 0.78
                        ? 'bg-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.85)]'
                        : 'bg-white/10 text-white/75'
                    }`}
                  >
                    Stylen
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-[11.5px] text-white/65 sm-promo-pop">
                <span>✦ Voll-Freiheit HTML/CSS/JS</span>
                <span>✦ Echte Web-Bilder</span>
                <span>✦ 381+ Design-Bausteine</span>
              </div>
            </div>
          )}

          {/* SZENE 2: Blitz-Verwandlungen (5.5 - 10s) */}
          {activeScene.id === 'morphs' && (
            <div key="morphs" className="w-full max-w-4xl flex flex-col items-center gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs uppercase tracking-[0.18em] text-white/60 font-semibold">
                  Aus einem einzigen Wunsch wird:
                </span>
                <span
                  key={morphWorldIndex}
                  className="sm-promo-pop font-display-ui text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-pink-400 via-amber-200 to-cyan-300 bg-clip-text text-transparent"
                >
                  {morphKeywords[morphWorldIndex]}
                </span>
              </div>

              {/* 3D-Bühne mit Browser-Rahmen */}
              <div className="w-full max-w-2xl aspect-[16/10] rounded-2xl border border-white/25 bg-slate-900/90 shadow-[0_26px_70px_rgba(6,182,212,0.3)] overflow-hidden flex flex-col sm-promo-float">
                <div className="h-7 bg-slate-900 border-b border-white/10 px-3 flex items-center gap-1.5 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-[10px] font-mono-ui text-white/55 truncate">
                    stilmixer.live/design-vorschau — {['minecraft-look', 'retro-os-look', 'orion-ui-stil', 'baeckerei-look'][morphWorldIndex]}
                  </span>
                </div>
                <div key={morphWorldIndex} className="flex-1 min-h-0 sm-promo-card-in">
                  <MorphWorldPreview worldIndex={morphWorldIndex} />
                </div>
              </div>

              {/* Welt-Indikator */}
              <div className="flex items-center gap-2">
                {['Minecraft', 'Retro-OS', 'Raumschiff', 'Bäckerei'].map((name, idx) => (
                  <span
                    key={name}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border ${
                      idx === morphWorldIndex
                        ? 'bg-white text-slate-950 border-white scale-105'
                        : 'bg-white/10 text-white/60 border-white/15'
                    }`}
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* SZENE 3: Was du alles kannst (10 - 18s) */}
          {activeScene.id === 'features' && (
            <div key="features" className="w-full max-w-4xl flex flex-col gap-5">
              <div className="text-center space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                  KI-Power im Überblick
                </span>
                <h2 className="sm-promo-pop font-display-ui text-3xl sm:text-4xl font-extrabold tracking-tight">
                  Volle kreative Freiheit — nicht nur Farben.
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {[
                  {
                    icon: Code2,
                    color: 'from-pink-500/30 to-violet-500/20 border-pink-400/35',
                    iconColor: 'text-pink-300',
                    title: 'Komplette Freiheit (Design-Entwürfe)',
                    desc: 'Die KI entwirft völlig freie Design-Vorlagen mit eigenem Look & Animationen in einer Sandbox — bereit für den Export.',
                    badge: '✦ Frei: Tab',
                    delay: 0,
                  },
                  {
                    icon: ImageIcon,
                    color: 'from-cyan-500/30 to-blue-500/20 border-cyan-400/35',
                    iconColor: 'text-cyan-300',
                    title: 'Echte Web-Bilder als Stil-Element',
                    desc: 'Passende Fotos aus dem Netz werden automatisch gesucht und mit Rahmen, Durchsichtigkeit oder Pixel-Look eingesetzt.',
                    badge: 'Auto-Bildsuche',
                    delay: 0.14,
                  },
                  {
                    icon: Layers,
                    color: 'from-violet-500/30 to-fuchsia-500/20 border-violet-400/35',
                    iconColor: 'text-violet-300',
                    title: 'Webseite komplett per Chat steuern',
                    desc: 'Steuere Modus, Vorlagen, Favoriten, Auto-Speichern und Einstellungen direkt aus dem Chat oder per Sprache.',
                    badge: 'Volle Cockpit-Kontrolle',
                    delay: 0.28,
                  },
                  {
                    icon: Eye,
                    color: 'from-emerald-500/30 to-cyan-500/20 border-emerald-400/35',
                    iconColor: 'text-emerald-300',
                    title: 'Sieht das Design & verbessert es',
                    desc: 'Schickt ein echtes Bild der Design-Vorschau mit und optimiert deinen Look mit dem 2-Stufen „Verbessern“-Knopf.',
                    badge: '2-Stufen-Check',
                    delay: 0.42,
                  },
                ].map((feat) => {
                  const Icon = feat.icon;
                  const visible = sceneProgress >= feat.delay * 0.72;
                  return (
                    <div
                      key={feat.title}
                      className={`rounded-2xl border bg-gradient-to-br ${feat.color} backdrop-blur-md p-4 text-left transition-all duration-500 ${
                        visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="w-9 h-9 rounded-xl bg-black/35 border border-white/15 flex items-center justify-center">
                          <Icon className={`w-4.5 h-4.5 ${feat.iconColor}`} aria-hidden="true" />
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-white/90">
                          {feat.badge}
                        </span>
                      </div>
                      <h3 className="font-display-ui text-sm sm:text-base font-bold text-white">{feat.title}</h3>
                      <p className="text-[11.5px] sm:text-xs text-white/75 leading-relaxed mt-1">{feat.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SZENE 4: Einstellungen & Startklar (18 - 26s) */}
          {activeScene.id === 'settings' && (
            <div key="settings" className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-5 gap-5 items-center">
              <div className="md:col-span-2 text-left space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
                  Wichtiges Setup
                </span>
                <h2 className="sm-promo-pop font-display-ui text-3xl font-extrabold tracking-tight leading-tight">
                  So klappt es sofort perfekt.
                </h2>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                  Öffne oben rechts die <strong className="text-white">Einstellungen</strong> und prüfe diese drei Punkte — fertig!
                </p>
                <div className="space-y-1.5 text-xs pt-1">
                  {[
                    '1. Direkt über den Link in den Einstellungen den API-Key holen',
                    '2. KI-Kreativ-Freiheit aktivieren',
                    '3. Modus & Hell/Dunkel direkt in der Hauptansicht wählen',
                  ].map((line, i) => (
                    <div
                      key={line}
                      className={`px-3 py-1.5 rounded-lg border transition-all ${
                        settingStep === i
                          ? 'bg-white/15 border-cyan-400/60 text-white font-semibold'
                          : 'bg-white/5 border-white/10 text-white/55'
                      }`}
                    >
                      {line}
                    </div>
                  ))}
                </div>
              </div>

              {/* Animierte Einstellungen-Vorschau */}
              <div className="md:col-span-3 rounded-2xl bg-slate-950/90 border border-white/20 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)] space-y-3 text-left relative">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-bold text-white">Einstellungen (Beispiel)</span>
                  <span className="text-[10px] text-cyan-300 font-mono-ui">Schritt {settingStep + 1} / 3</span>
                </div>

                {/* Punkt 1: API-Key */}
                <div
                  className={`p-3 rounded-xl border transition-all duration-300 ${
                    settingStep === 0
                      ? 'border-cyan-400 bg-cyan-500/12 ring-2 ring-cyan-400/35 scale-[1.01]'
                      : 'border-white/10 bg-white/5 opacity-75'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <KeyRound className="w-4 h-4 text-amber-300" aria-hidden="true" />
                    <span>Eigener Gemini API-Key</span>
                    <span className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-400/20 border border-cyan-300/45 text-[10px] font-bold text-cyan-200">
                      <span>API-Key holen (Link)</span>
                      <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="mt-2 px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 font-mono-ui text-[11px] text-cyan-200 flex items-center justify-between">
                    <span>{settingStep >= 0 && sceneProgress > 0.1 ? 'AIzaSy•••••••••••••8xQ' : 'Key aus Google AI Studio einfügen…'}</span>
                    <span className="text-emerald-300 text-[10px] font-bold">Lokal ✓</span>
                  </div>
                </div>

                {/* Punkt 2: KI-Kreativ-Freiheit */}
                <div
                  className={`p-3 rounded-xl border transition-all duration-300 space-y-2 ${
                    settingStep === 1
                      ? 'border-violet-400 bg-violet-500/15 ring-2 ring-violet-400/35 scale-[1.01]'
                      : 'border-white/10 bg-white/5 opacity-75'
                  }`}
                >
                  <div className="text-xs font-semibold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-violet-300" aria-hidden="true" />
                    <span>KI-Kreativ-Freiheit</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                    {[
                      { label: 'Web-Bilder', on: sceneProgress > 0.36 },
                      { label: 'Eigener Look', on: sceneProgress > 0.44 },
                      { label: 'Eigene Bausteine', on: sceneProgress > 0.5 },
                      { label: 'Voll-Freiheit', on: sceneProgress > 0.56 },
                    ].map((sw) => (
                      <div key={sw.label} className="flex items-center justify-between bg-black/35 px-2.5 py-1.5 rounded-lg border border-white/10">
                        <span>{sw.label}</span>
                        <span
                          className={`w-7 h-4 rounded-full p-0.5 transition-colors flex ${
                            sw.on ? 'bg-cyan-400 justify-end' : 'bg-slate-600 justify-start'
                          }`}
                        >
                          <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Punkt 3: Modus */}
                <div
                  className={`p-3 rounded-xl border transition-all duration-300 ${
                    settingStep === 2
                      ? 'border-pink-400 bg-pink-500/15 ring-2 ring-pink-400/35 scale-[1.01]'
                      : 'border-white/10 bg-white/5 opacity-75'
                  }`}
                >
                  <div className="text-xs font-semibold mb-2">Arbeitsmodus &amp; Design getrennt</div>
                  <div className="flex gap-2">
                    {['Einfach', 'Mittel', 'Erweitert'].map((m, idx) => (
                      <span
                        key={m}
                        className={`flex-1 text-center py-1.5 rounded-lg text-[11px] font-bold border ${
                          (settingStep === 2 && idx === 2) || (settingStep !== 2 && idx === 0)
                            ? 'bg-gradient-to-r from-pink-500 to-cyan-500 text-white border-white/40'
                            : 'bg-white/5 text-white/65 border-white/10'
                        }`}
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SZENE 5: Sicherheit & Datenschutz (26 - 36s) */}
          {activeScene.id === 'privacy' && (
            <div key="privacy" className="w-full max-w-4xl flex flex-col items-center gap-5">
              <div className="text-center space-y-2">
                <div className="sm-promo-pop inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sicherheit &amp; Datenschutz</span>
                </div>
                <h2 className="sm-promo-pop font-display-ui text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  Alles bleibt{' '}
                  <span className="bg-gradient-to-r from-emerald-300 via-cyan-300 to-violet-300 bg-clip-text text-transparent">
                    nur lokal bei dir.
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-white/75 max-w-2xl mx-auto leading-relaxed">
                  Ich habe keinen Zugriff auf deinen API-Key oder deine gespeicherten Daten — die Webseite läuft sicher direkt in deinem Browser.
                </p>
              </div>

              <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-3.5 text-left">
                {[
                  {
                    icon: HardDrive,
                    border: 'border-emerald-400/40 from-emerald-500/20 to-cyan-500/10',
                    iconColor: 'text-emerald-300',
                    title: 'API-Key & Daten lokal',
                    desc: 'Dein API-Key, Favoriten, KI-Chats und Einstellungen liegen ausschließlich lokal in deinem Browser.',
                    badge: 'Nur auf deinem Gerät',
                    threshold: 0,
                  },
                  {
                    icon: ShieldCheck,
                    border: 'border-cyan-400/40 from-cyan-500/20 to-blue-500/10',
                    iconColor: 'text-cyan-300',
                    title: 'Kein Zugriff durch mich',
                    desc: 'Weder ich noch die Webseite greifen auf deinen Key oder deine gespeicherten Projekte zu.',
                    badge: 'Sicher & privat',
                    threshold: 0.22,
                  },
                  {
                    icon: MessageSquare,
                    border: 'border-amber-400/40 from-amber-500/20 to-rose-500/10',
                    iconColor: 'text-amber-300',
                    title: 'Hinweis zum KI-Chat',
                    desc: 'Nur Inhalte, die du selbst im KI-Assistenten schreibst, werden direkt an Gemini übermittelt.',
                    badge: 'Gut zu wissen',
                    threshold: 0.44,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  const visible = sceneProgress >= card.threshold;
                  return (
                    <div
                      key={card.title}
                      className={`rounded-2xl border bg-gradient-to-br ${card.border} backdrop-blur-md p-4 transition-all duration-500 ${
                        visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-black/35 border border-white/15 flex items-center justify-center">
                          <Icon className={`w-5 h-5 ${card.iconColor}`} aria-hidden="true" />
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-white/90 whitespace-nowrap">
                          {card.badge}
                        </span>
                      </div>
                      <h3 className="font-display-ui text-sm sm:text-base font-bold text-white">{card.title}</h3>
                      <p className="text-[11.5px] sm:text-xs text-white/75 leading-relaxed mt-1.5">{card.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SZENE 6: Finale & Start (36 - 44s) */}
          {activeScene.id === 'cta' && (
            <div key="cta" className="w-full max-w-3xl text-center flex flex-col items-center gap-5">
              <div className="sm-promo-pop w-16 h-16 rounded-2xl sm-ai-hero-btn flex items-center justify-center shadow-2xl">
                <Sparkles className="w-8 h-8 text-white sm-ai-sparkle" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <h2 className="sm-promo-pop font-display-ui text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                  Bereit für dein erstes{' '}
                  <span className="bg-gradient-to-r from-pink-400 via-violet-300 to-cyan-300 bg-clip-text text-transparent">
                    Webseiten-Design?
                  </span>
                </h2>
                <p className="sm-promo-pop text-xs sm:text-sm text-white/75 max-w-xl mx-auto leading-relaxed">
                  Nur mit <strong className="text-white">komplettem Umfang</strong> sind alle im Intro gezeigten Freiheiten direkt aktiv. Dieses Intro kannst du jederzeit in den Einstellungen erneut abspielen.
                </p>
              </div>

              <div className="sm-promo-pop flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 pt-1">
                {onStartFullScope && (
                  <button
                    type="button"
                    onClick={onStartFullScope}
                    data-testid="promo-start-full-scope-btn"
                    className="sm-ai-hero-btn px-6 py-3 rounded-2xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Wand2 className="w-4.5 h-4.5 sm-ai-sparkle" aria-hidden="true" />
                    <span>Jetzt mit komplettem Umfang starten</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onStartAssistant}
                  data-testid="promo-start-ai-btn"
                  className={
                    onStartFullScope
                      ? 'px-5 py-3 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/25 text-white transition-colors cursor-pointer'
                      : 'sm-ai-hero-btn px-6 py-3 rounded-2xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer'
                  }
                >
                  <Sparkles className="w-4 h-4 text-cyan-200" aria-hidden="true" />
                  <span>Jetzt KI-Assistent starten</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  data-testid="promo-explore-app-btn"
                  className="px-4 py-3 rounded-2xl text-sm font-medium bg-white/5 hover:bg-white/15 border border-white/15 text-white/85 transition-colors cursor-pointer"
                >
                  App entdecken
                </button>
              </div>

              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 text-xs text-white/60 hover:text-white transition-colors cursor-pointer mt-1"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Video nochmal ansehen</span>
              </button>
            </div>
          )}
        </div>

        {/* Untere Video-Steuerung: Kapitel-Zeitleiste + Play/Pause */}
        <div className="relative z-20 px-4 sm:px-6 pb-4 pt-2 bg-gradient-to-t from-black/75 via-black/40 to-transparent space-y-2.5">
          {/* Segmentierte Fortschrittsleiste */}
          <div className="grid grid-cols-6 gap-1.5">
            {PROMO_SCENES.map((scene, idx) => {
              const fill =
                idx < activeSceneIndex
                  ? 1
                  : idx === activeSceneIndex
                    ? getSceneLocalProgress(elapsedMs, idx)
                    : 0;
              const lockBlocked = enforceSkipLock && !skipUnlocked && scene.startMs >= 10_000;
              return (
                <button
                  key={scene.id}
                  type="button"
                  disabled={lockBlocked}
                  onClick={() => handleSeek(scene.startMs)}
                  title={lockBlocked ? 'Nach 10 Sekunden frei wählbar' : scene.label}
                  className={`group text-left space-y-1 ${lockBlocked ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'}`}
                >
                  <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-pink-400 via-violet-400 to-cyan-300 transition-[width] duration-75"
                      style={{ width: `${Math.round(fill * 100)}%` }}
                    />
                  </div>
                  <div
                    className={`text-[10px] font-medium truncate ${
                      idx === activeSceneIndex ? 'text-white' : 'text-white/50 group-hover:text-white/80'
                    }`}
                  >
                    {scene.label}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-white/70">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (videoFinished) {
                    handleRestart();
                  } else {
                    setPlaying((p) => !p);
                  }
                }}
                aria-label={videoFinished ? 'Erneut abspielen' : playing ? 'Pausieren' : 'Abspielen'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer transition-colors"
              >
                {videoFinished ? (
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                ) : playing ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{videoFinished ? 'Nochmal' : playing ? 'Pause' : 'Weiter'}</span>
              </button>
              <span className="font-mono-ui">
                {String(Math.floor(elapsedMs / 1000)).padStart(2, '0')}s / {Math.round(PROMO_TOTAL_MS / 1000)}s
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!skipUnlocked ? (
                <span className="text-[10.5px] text-amber-200/90 hidden sm:inline">
                  Überspringen wird nach 10 Sekunden freigeschaltet
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-[11px] text-white/65 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Schließen</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
