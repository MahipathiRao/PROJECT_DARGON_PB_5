// Root component: owns the screen state (start -> input -> scanning -> results -> detail),
// the language, the latest analysis, and the anonymous user id.
import { useEffect, useMemo, useState } from 'react';
import Input from './components/Input.jsx';
import ProfilePanel from './components/ProfilePanel.jsx';
import Results from './components/Results.jsx';
import SchemeDetail from './components/SchemeDetail.jsx';
import MyApplications from './components/MyApplications.jsx';
import Footer from './components/Footer.jsx';
import ErrorBanner from './components/ErrorBanner.jsx';
import LanguageDisc from './components/LanguageDisc.jsx';
import CursorGlow from './components/CursorGlow.jsx';
import { ArrowRightIcon, BookmarkIcon, ShieldIcon } from './components/Icons.jsx';
import { OFFLINE_MESSAGE, SERVER_MESSAGE, getUserId } from './api.js';
import { LANGUAGES, makeT } from './i18n.js';
import AmbientBackdrop from './components/AmbientBackdrop';


// Left column on the input screen matching the Stitch "How it works" card.
function HowItWorksPanel({ t }) {
  const steps = [
    { n: 1, title: t('input.how1_title'), text: t('input.how1_text') },
    { n: 2, title: t('input.how2_title'), text: t('input.how2_text') },
    { n: 3, title: t('input.how3_title'), text: t('input.how3_text') },
  ];
  return (
    <section className="paper-card enter-3d relative flex flex-col gap-5 overflow-hidden p-6 sm:p-8 lg:sticky lg:top-24">
      <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-[#FF9933] via-white to-[#137333]" />
      <div>
        <span className="inline-block rounded-full bg-primary-tint px-3 py-1 text-body-sm font-medium text-on-primary-tint">
          {t('input.free_badge')}
        </span>
        <h2 className="mt-4 font-headline text-2xl font-semibold text-light-on-surface">
          {t('input.how_title')}
        </h2>
        <p className="mt-1 text-body-sm text-light-on-surface-variant">
          {t('input.how_intro')}
        </p>
      </div>

      <div className="space-y-5">
        {steps.map((s) => (
          <div key={s.n} className="flex gap-3.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-tint text-xs font-semibold text-on-primary-tint">
              {s.n}
            </div>
            <div>
              <h3 className="text-title-sm font-semibold text-light-on-surface">{s.title}</h3>
              <p className="mt-0.5 text-body-sm text-light-on-surface-variant">{s.text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-light-outline-variant pt-4 text-body-sm text-light-on-surface-variant">
        {t('input.how_footer')}
      </div>
    </section>
  );
}

// Ashoka Chakra Radar scanning screen shown between Input and Results.
function ScanningScreen({ language }) {
  const title =
    language === 'te'
      ? 'అర్హత పరిశీలిస్తోంది...'
      : language === 'hi'
        ? 'पात्रता की जाँच हो रही है...'
        : 'Checking your eligibility...';

  const subtitle =
    language === 'te'
      ? 'కేంద్ర మరియు రాష్ట్ర ప్రభుత్వ పథకాల నియమాలతో సరిపోలుస్తోంది'
      : language === 'hi'
        ? 'केंद्र और राज्य सरकार की योजनाओं से मिलान किया जा रहा है'
        : 'Matching against published central and state scheme rules';

  return (
    <div
      role="status"
      aria-live="polite"
      className="paper-card enter-3d relative mx-auto flex max-w-2xl flex-col items-center justify-center overflow-hidden px-6 py-16 text-center"
    >
      <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-[#FF9933] via-white to-[#137333]" />

      <div className="relative flex h-44 w-44 items-center justify-center">
        <div className="radar-ring h-44 w-44" />
        <div className="radar-ring h-32 w-32" />
        <div className="radar-ring h-20 w-20" />

        <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full border border-blue-100 bg-white p-2 shadow-lg">
          <svg className="chakra-spinner h-16 w-16" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="45" fill="none" stroke="#000080" strokeWidth="2.5" />
            <circle cx="50" cy="50" r="8" fill="none" stroke="#000080" strokeWidth="2" />
            <circle cx="50" cy="50" r="2.2" fill="#000080" />
            {Array.from({ length: 24 }).map((_, i) => (
              <line
                key={i}
                x1="50"
                y1="50"
                x2={50 + 43 * Math.sin((i * 15 * Math.PI) / 180)}
                y2={50 - 43 * Math.cos((i * 15 * Math.PI) / 180)}
                stroke="#000080"
                strokeWidth="1.2"
              />
            ))}
          </svg>
        </div>
      </div>

      <h2 className="mt-6 font-headline text-2xl font-semibold text-light-on-surface">
        {title}
      </h2>
      <p className="mt-1.5 max-w-md text-body-sm text-light-on-surface-variant">
        {subtitle}
      </p>

      <div className="mt-5 h-1.5 w-64 overflow-hidden rounded-full bg-slate-200/70">
        <div className="tricolor-bar h-full w-full rounded-full" />
      </div>
    </div>
  );
}

export default function App() {
  const [userId] = useState(getUserId);
  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem('cwy_language');
      if (saved && LANGUAGES.some((l) => l.value === saved)) return saved;
    } catch (_) {
      // Storage unavailable; use English.
    }
    return 'en';
  });
  const [screen, setScreen] = useState('start');
  const [analysis, setAnalysis] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem('cwy_language', language);
    } catch (_) {
      // Storage unavailable; the language lasts for this page load only.
    }
  }, [language]);

  const t = useMemo(() => makeT(language), [language]);
  const langLabel = (LANGUAGES.find((l) => l.value === language) || LANGUAGES[0]).label;

  function showError(message) {
    if (message === OFFLINE_MESSAGE || message.startsWith(OFFLINE_MESSAGE)) {
      setError(t('error.offline'));
    } else if (message.startsWith(SERVER_MESSAGE)) {
      setError(t('error.server'));
    } else {
      setError(message);
    }
    setScreen((prev) => (prev === 'scanning' ? 'input' : prev));
  }

  function handleScanStart() {
    setError('');
    setScreen('scanning');
  }

  function handleResult(res) {
    setError('');
    setAnalysis(res);
    if (res.language) setLanguage(res.language);
    setScreen('results');
  }

  function handleUpdate(res) {
    setError('');
    setAnalysis(res);
  }

  function openScheme(scheme) {
    setSelected(scheme);
    setScreen('detail');
  }

  function restart() {
    setError('');
    setAnalysis(null);
    setSelected(null);
    setScreen('input');
  }

  function goStart() {
    setError('');
    setScreen('start');
  }

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden ${
        screen === 'start' ? 'bg-[#F9F7F2]' : 'bg-editorial'
      }`}
      lang={language}
    >
      {/* 1st page: unchanged cursor glow */}
      {screen === 'start' && <CursorGlow />}
      {/* Pages 2 & 3: ambient tricolor waves + corner contours */}
      {screen !== 'start' && <AmbientBackdrop />}


      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="sticky top-0 z-40 w-full border-b border-light-outline-variant bg-light-surface-container-lowest/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-6">
            <button
              type="button"
              onClick={goStart}
              className="flex items-center gap-2.5 rounded-full text-left"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-tint text-on-primary-tint">
                <ShieldIcon className="h-5 w-5" />
              </span>
              <span className="flex flex-col">
                <span className="text-title-md font-semibold text-light-on-surface">
                  Claim What&rsquo;s Yours
                </span>
                <span className="text-body-sm text-light-on-surface-variant">
                  {t('header.subtitle')}
                </span>
              </span>
            </button>

            <nav aria-label={t('nav.applications')} className="flex items-center gap-2">
              {screen !== 'start' && screen !== 'input' && (
                <button type="button" className="btn-ghost" onClick={restart}>
                  {t('nav.start_again')}
                </button>
              )}
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setError('');
                  setScreen('applications');
                }}
              >
                <BookmarkIcon className="h-4 w-4" />
                {t('nav.applications')}
              </button>
            </nav>
          </div>
        </header>

        {screen === 'start' ? (
          <>
            <main className="enter-3d z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-4 px-4 pb-2 pt-4 text-center md:px-6">
              <div className="flex flex-col items-center gap-2.5">
                <h1 className="font-headline text-display-lg-mobile font-semibold text-light-on-surface md:text-display-lg">
                  Claim What&rsquo;s Yours
                </h1>
                <p className="text-title-md text-light-primary">{t('start.subtitle')}</p>
                <p className="max-w-xl text-body-lg text-light-on-surface-variant">
                  {t('header.tagline')}
                </p>
              </div>

              <div className="flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setScreen('input');
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-light-primary px-8 py-3.5 text-label-lg text-light-on-primary shadow-md transition-colors duration-state-change ease-state-change hover:bg-light-primary-container"
                >
                  {t('start.selected')}: {langLabel} · {t('start.continue')}
                  <ArrowRightIcon className="h-5 w-5" />
                </button>
                <span className="text-body-sm text-light-on-surface-variant">
                  {t('start.hint')}
                </span>
              </div>
            </main>

            <LanguageDisc language={language} onLanguage={setLanguage} t={t} />
          </>
        ) : (
          <div className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6 md:px-10">
            <ErrorBanner message={error} onClose={() => setError('')} t={t} />

            {screen === 'input' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between text-body-sm text-light-on-surface-variant">
                  <button
                    type="button"
                    onClick={goStart}
                    className="inline-flex items-center gap-1.5 font-medium text-light-on-surface-variant transition-colors hover:text-light-primary"
                  >
                    ← {t('input.change_language').replace('{lang}', langLabel)}
                  </button>
                  <span>{t('input.step')}</span>
                </div>

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-8">
                  <HowItWorksPanel t={t} />
                  <div className="paper-card enter-3d enter-3d-delay relative overflow-hidden p-6 sm:p-8">
                    <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-[#FF9933] via-white to-[#137333]" />
                    <Input
                      language={language}
                      onLanguage={setLanguage}
                      onScanStart={handleScanStart}
                      onResult={handleResult}
                      onError={showError}
                      t={t}
                    />
                  </div>
                </div>
              </div>
            )}

            {screen === 'scanning' && <ScanningScreen language={language} />}

            {screen === 'results' && analysis && (
              <div key="results" className="enter-3d w-full space-y-8">
                <div className="paper-card relative overflow-hidden p-6 sm:p-8">
                  <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-[#FF9933] via-white to-[#137333]" />
                  <ProfilePanel
                    profile={analysis.profile}
                    questions={analysis.questions || []}
                    warnings={analysis.warnings || []}
                    language={language}
                    onUpdate={handleUpdate}
                    onError={showError}
                    t={t}
                  />
                </div>

                <div className="w-full">
                  <Results
                    data={analysis}
                    language={language}
                    onOpenScheme={openScheme}
                    t={t}
                  />
                </div>
              </div>
            )}

            {screen === 'applications' && (
              <div key="applications" className="paper-card enter-3d p-6 sm:p-8">
                <MyApplications
                  userId={userId}
                  language={language}
                  onBack={() => setScreen(analysis ? 'results' : 'input')}
                  t={t}
                />
              </div>
            )}

            {screen === 'detail' && selected && (
              <div key="detail" className="paper-card enter-3d p-6 sm:p-8">
                <SchemeDetail
                  scheme={selected}
                  userId={userId}
                  language={language}
                  onBack={() => setScreen('results')}
                  t={t}
                />
              </div>
            )}
          </div>
        )}

        {screen !== 'start' && (
          <div className="mx-auto w-full max-w-6xl px-4 pb-4 md:px-6">
            <Footer t={t} />
          </div>
        )}
      </div>
    </div>
  );
}