// Input screen: language choice, free-text or spoken description of the user's situation, and sample profiles.
// Voice uses the browser Web Speech API. No audio leaves the page through our server.
import { useEffect, useRef, useState } from 'react';
import { analyze } from '../api.js';
import { LANGUAGES } from '../i18n.js';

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
];

// Speech recognition language tags.
const SPEECH_LANG = { en: 'en-IN', te: 'te-IN', hi: 'hi-IN' };

function getRecognition() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

const VOICE_SUPPORTED = getRecognition() !== null;

export default function Input({ language, onLanguage, onResult, onError, t }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const baseTextRef = useRef('');
  const heardRef = useRef('');

  // Stop the microphone when the screen closes.
  useEffect(() => {
    return () => {
      if (recognitionRef.current) recognitionRef.current.abort();
    };
  }, []);

  async function runAnalyze(value, lang) {
    setBusy(true);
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

  function startListening() {
    const Recognition = getRecognition();
    if (!Recognition) {
      onError(t('input.voice_unsupported'));
      return;
    }

    const rec = new Recognition();
    rec.lang = SPEECH_LANG[language] || 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;

    const base = text.trim() ? `${text.trim()} ` : '';
    baseTextRef.current = base;
    heardRef.current = base;

    let finalText = '';
    rec.onresult = (event) => {
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      const next = `${base}${finalText}${interimText}`;
      heardRef.current = next;
      setText(next);
    };

    rec.onerror = (event) => {
      setListening(false);
      recognitionRef.current = null;
      const code = event.error;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        onError(t('input.mic_denied'));
      } else if (code === 'no-speech') {
        onError(t('input.no_audio'));
      } else if (code === 'network') {
        onError(t('input.voice_network'));
      } else if (code !== 'aborted') {
        onError(t('input.voice_error'));
      }
    };

    rec.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      const heard = heardRef.current.trim();
      // Do not check when nothing new was said.
      if (!heard || heard === base.trim()) return;
      runAnalyze(heard, language);
    };

    recognitionRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch (_) {
      setListening(false);
      recognitionRef.current = null;
      onError(t('input.voice_error'));
    }
  }

  function stopListening() {
    if (recognitionRef.current) recognitionRef.current.stop();
  }

  return (
    <section>
      <div className="mb-6 flex items-baseline gap-4">
        <span className="font-serif text-sm text-red-800">01</span>
        <h2 className="font-serif text-3xl leading-tight text-stone-900 sm:text-4xl">
          {t('input.title')}
        </h2>
      </div>

      <div className="mb-7">
        <p className="kicker mb-3">{t('input.language')}</p>
        <div role="group" aria-label={t('input.language')} className="flex flex-wrap gap-x-6 gap-y-2">
          {LANGUAGES.map((l) => (
            <button
              key={l.value}
              type="button"
              aria-pressed={language === l.value}
              className={`border-b-2 pb-0.5 text-[0.95rem] transition-colors ${
                language === l.value
                  ? 'border-red-800 font-semibold text-red-800'
                  : 'border-transparent text-stone-600 hover:border-stone-400 hover:text-stone-900'
              }`}
              onClick={() => onLanguage(l.value)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <label htmlFor="situation" className="kicker mb-2 block">
        {t('input.tell_us')}
      </label>
      <textarea
        id="situation"
        className="field mb-5 min-h-[8rem] font-serif text-lg leading-snug"
        placeholder={t('input.placeholder')}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <p className="mb-7 border-l-2 border-red-800 pl-4 text-base text-stone-700">
        {t('input.privacy')}
      </p>

      <div className="mb-9 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" className="btn-primary" onClick={handleCheck} disabled={busy}>
          {busy ? t('input.checking') : t('input.check')}
        </button>
        {VOICE_SUPPORTED && (
          <button
            type="button"
            className={`btn-link ${
              listening ? 'border-red-800 font-bold text-red-800' : ''
            }`}
            onClick={listening ? stopListening : startListening}
            disabled={busy}
            aria-pressed={listening}
          >
            {listening ? `● ${t('input.stop')}` : t('input.speak')}
          </button>
        )}
        {listening && (
          <span className="kicker text-red-800" role="status">
            {t('input.listening')}
          </span>
        )}
      </div>

      <div className="border-t border-stone-300 pt-5">
        <p className="kicker mb-3">{t('input.sample_title')}</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {SAMPLES.map((s) => (
            <button
              key={s.labelKey}
              type="button"
              className="btn-link"
              onClick={() => {
                onLanguage(s.language);
                setText(s.text);
              }}
            >
              {t(s.labelKey)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
