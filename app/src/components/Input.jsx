// Input card: KZNO-inspired split-stage editorial layout with marquee ribbon and staggered reveals.
// Voice uses the browser Web Speech API. The microphone stays on after a pause until the user presses Stop.
import { useEffect, useRef, useState } from 'react';
import { analyze } from '../api.js';
import {
  ArrowRightIcon,
  MicIcon,
  PinIcon,
  ShieldAlertIcon,
  StopIcon,
  UserIcon,
} from './Icons.jsx';

const SAMPLES = [
  {
    labelKey: 'input.sample_en',
    language: 'en',
    text: 'I am a 17 year old student studying in class 11 in Andhra Pradesh, our family income is about 1.8 lakh a year',
  },
  {
    labelKey: 'input.sample_te',
    language: 'te',
    text: 'నేను ఆంధ్రప్రదేశ్ లో 17 ఏళ్ల విద్యార్థిని, మా కుటుంబ వార్షిక ఆదాయం 1.8 లక్షలు',
  },
  {
    labelKey: 'input.sample_hi',
    language: 'hi',
    text: 'मैं आंध्र प्रदेश में 17 साल का छात्र हूं, 11वीं कक्षा में पढ़ता हूं, हमारी पारिवारिक आय 1.8 लाख रुपये सालाना है',
  },
];

const MARQUEE_ITEMS = [
  'marquee.education',
  'marquee.scholarships',
  'marquee.farming',
  'marquee.healthcare',
  'marquee.pensions',
  'marquee.housing',
  'marquee.women',
  'marquee.skills',
];

// Speech recognition language tags.
const SPEECH_LANG = { en: 'en-IN', te: 'te-IN', hi: 'hi-IN' };

function getRecognition() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

const VOICE_SUPPORTED = getRecognition() !== null;

export default function Input({ language, onLanguage, onScanStart, onResult, onError, t }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [live, setLive] = useState('');

  const recRef = useRef(null);
  const restartTimerRef = useRef(null);
  const wantsMicRef = useRef(false);
  const baseRef = useRef('');
  const chunksRef = useRef([]);
  const langRef = useRef(language);

  useEffect(() => {
    langRef.current = language;
  }, [language]);

  useEffect(() => {
    return () => {
      wantsMicRef.current = false;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (recRef.current) {
        try {
          recRef.current.abort();
        } catch (_) {
          /* the object is already closed */
        }
      }
    };
  }, []);

  async function runAnalyze(value, lang) {
    setBusy(true);
    if (onScanStart) onScanStart();
    try {
      const res = await analyze(value, lang);
      onResult(res);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleCheck(e) {
    e.preventDefault();
    if (!text.trim()) {
      onError(t('input.empty'));
      return;
    }
    runAnalyze(text, language);
  }

  function compose(interimText) {
    return [baseRef.current, ...chunksRef.current, interimText]
      .map((part) => (part || '').trim())
      .filter(Boolean)
      .join(' ');
  }

  function resetSession() {
    baseRef.current = '';
    chunksRef.current = [];
    setLive('');
  }

  function finishSession() {
    wantsMicRef.current = false;
    setListening(false);
    setLive('');
    const heard = compose('').trim();
    const base = baseRef.current.trim();
    setText(heard);
    resetSession();
    if (!heard || heard === base) return;
    runAnalyze(heard, langRef.current);
  }

  function startSession() {
    const Recognition = getRecognition();
    if (!Recognition) {
      wantsMicRef.current = false;
      onError(t('input.voice_unsupported'));
      return;
    }

    const rec = new Recognition();
    rec.lang = SPEECH_LANG[langRef.current] || 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const heard = result[0] ? result[0].transcript : '';
        if (result.isFinal) chunksRef.current.push(heard);
        else interimText += heard;
      }
      setText(compose(interimText));
      setLive(
        [...chunksRef.current, interimText]
          .map((part) => (part || '').trim())
          .filter(Boolean)
          .join(' ')
      );
    };

    rec.onerror = (event) => {
      const code = event.error;
      if (code === 'aborted' || code === 'no-speech') return;
      wantsMicRef.current = false;
      setListening(false);
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        onError(t('input.mic_denied'));
      } else if (code === 'network') {
        onError(t('input.voice_network'));
      } else if (code === 'language-not-supported') {
        onError(t('input.voice_unsupported'));
      } else {
        onError(t('input.voice_error'));
      }
    };

    rec.onend = () => {
      recRef.current = null;
      if (wantsMicRef.current) {
        restartTimerRef.current = setTimeout(() => {
          restartTimerRef.current = null;
          if (wantsMicRef.current && !recRef.current) startSession();
        }, 250);
        return;
      }
      finishSession();
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch (_) {
      recRef.current = null;
      if (wantsMicRef.current) {
        restartTimerRef.current = setTimeout(() => {
          restartTimerRef.current = null;
          if (wantsMicRef.current && !recRef.current) startSession();
        }, 400);
      }
    }
  }

  function startListening() {
    if (wantsMicRef.current) return;
    resetSession();
    baseRef.current = text.trim();
    wantsMicRef.current = true;
    setLive('');
    setListening(true);
    startSession();
  }

  function stopListening() {
    if (!wantsMicRef.current) return;
    wantsMicRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    const rec = recRef.current;
    if (!rec) {
      finishSession();
      return;
    }
    try {
      rec.stop();
    } catch (_) {
      finishSession();
    }
  }

  return (
    <section>
      {/* 1. Subtle Editorial Marquee Ribbon */}
      <div
        className="editorial-enter mb-8 overflow-hidden border-y border-light-outline-variant/60 py-2.5"
        style={{ animationDelay: '0ms' }}
      >
        <div className="marquee-track flex items-center gap-8 text-[11px] font-medium uppercase tracking-[0.22em] text-light-on-surface-variant/70">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex shrink-0 items-center gap-8">
              <span>{t(item)}</span>
              <span className="h-1 w-1 rounded-full bg-light-primary/40" />
            </span>
          ))}
        </div>
      </div>

      {/* 2. Split-Stage Editorial Grid */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10">
        {/* LEFT STAGE: Headline + Status + Quick-start Examples */}
        <div className="flex flex-col justify-between md:col-span-5">
          <div>
            <div
              className="editorial-enter mb-4 flex items-start gap-3"
              style={{ animationDelay: '80ms' }}
            >
              <span className="pt-1.5 font-mono text-label-md font-medium text-light-primary">
                01
              </span>
              <h2 className="font-headline text-headline-lg-mobile font-semibold leading-tight text-light-on-surface md:text-headline-lg">
                {t('input.title')}
              </h2>
            </div>

            <div
              className="editorial-enter mb-5 flex items-center gap-2"
              style={{ animationDelay: '140ms' }}
            >
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 text-label-md text-light-on-surface-variant">
                <PinIcon className="h-3.5 w-3.5" />
                {t('input.state')}
              </span>
            </div>

            <div
              className="hairline-draw mb-6 h-px w-full bg-light-outline-variant"
              style={{ animationDelay: '180ms' }}
            />

            <div
              className="editorial-enter"
              style={{ animationDelay: '220ms' }}
            >
              <p className="kicker mb-3">{t('input.quick_title')}</p>
              <div className="flex flex-col gap-2">
                {SAMPLES.map((s) => (
                  <button
                    key={s.labelKey}
                    type="button"
                    className="chip justify-start text-left transition-all duration-200 hover:translate-x-1 hover:border-light-primary/50"
                    onClick={() => {
                      onLanguage(s.language);
                      setText(s.text);
                    }}
                  >
                    <UserIcon className="h-4 w-4 shrink-0" />
                    <span>{t(s.labelKey)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT STAGE: Clean Input Canvas + Voice + Submit */}
        <div
          className="editorial-enter flex flex-col md:col-span-7"
          style={{ animationDelay: '260ms' }}
        >
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label htmlFor="situation" className="kicker">
              {t('input.tell_us')}
            </label>
            {text && !listening && (
              <button
                type="button"
                className="btn-link text-body-sm font-semibold"
                onClick={() => setText('')}
              >
                {t('input.clear')}
              </button>
            )}
          </div>

          <div className="relative mb-3">
            <textarea
              id="situation"
              className="field min-h-[12.5rem] resize-y border-light-outline-variant/80 pb-14 text-body-lg leading-relaxed transition-colors focus:border-light-primary"
              placeholder={t('input.placeholder')}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={listening}
            />
            {VOICE_SUPPORTED && (
              <button
                type="button"
                onClick={listening ? stopListening : startListening}
                disabled={busy}
                className={`absolute bottom-3 right-3 min-h-[2.4rem] px-4 py-1.5 ${
                  listening ? 'btn-danger' : 'btn-ghost'
                }`}
              >
                {listening ? (
                  <StopIcon className="h-4 w-4" />
                ) : (
                  <MicIcon className="h-4 w-4" />
                )}
                {listening ? t('input.voice_stop') : t('input.speak')}
              </button>
            )}
          </div>

          {VOICE_SUPPORTED && !listening && (
            <p className="mb-4 text-body-sm leading-snug text-light-on-surface-variant">
              {t('input.voice_hint')}
            </p>
          )}

          {!listening && (
            <p className="mb-4 text-body-sm leading-snug text-light-on-surface-variant">
              {t('input.helper')}
            </p>
          )}

          {VOICE_SUPPORTED && listening && (
            <div className="editorial-enter mb-4 flex flex-wrap items-center gap-5 rounded-md border border-light-outline-variant bg-light-surface-container-low p-4">
              <div className="voice-stage" aria-hidden="true">
                <div className="voice-glow" />
                <div className="voice-rings">
                  <span className="voice-ring" />
                  <span className="voice-ring" />
                  <span className="voice-ring" />
                </div>
                <div className="voice-orb" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="kicker mb-1" role="status">
                  {t('input.listening')}
                </p>
                <p className="text-body-md leading-snug text-light-on-surface-variant">
                  {live || t('input.voice_waiting')}
                </p>
              </div>
            </div>
          )}

          <div
            className="hairline-draw mb-5 h-px w-full bg-light-outline-variant/60"
            style={{ animationDelay: '340ms' }}
          />

          <p className="warning-strip mb-6">
            <ShieldAlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t('input.privacy')}</span>
          </p>

          <button
            type="button"
            className="btn-primary w-full uppercase tracking-[0.06em] transition-transform active:scale-[0.99]"
            onClick={handleCheck}
            disabled={busy}
          >
            {busy ? t('input.checking') : t('input.check')}
            {!busy && <ArrowRightIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </section>
  );
}