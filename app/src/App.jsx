// Root component: owns the screen state (start -> input -> results -> detail), the language,
// the latest analysis, and the anonymous user id.
import { useMemo, useState } from 'react';
import Input from './components/Input.jsx';
import ProfilePanel from './components/ProfilePanel.jsx';
import Results from './components/Results.jsx';
import SchemeDetail from './components/SchemeDetail.jsx';
import MyApplications from './components/MyApplications.jsx';
import Footer from './components/Footer.jsx';
import ErrorBanner from './components/ErrorBanner.jsx';
import LanguageDisc from './components/LanguageDisc.jsx';
import TiltImage from './components/TiltImage.jsx';
import CursorGlow from './components/CursorGlow.jsx';
import { ArrowRightIcon, BookmarkIcon, ShieldIcon } from './components/Icons.jsx';
import { getUserId } from './api.js';
import { LANGUAGES, makeT } from './i18n.js';

// Compact language pills used on the input screen next to the hero text.
function LanguagePills({ language, onLanguage, t }) {
  return (
    <div role="group" aria-label={t('input.language')} className="flex flex-wrap gap-2">
      {LANGUAGES.map((l) => (
        <button
          key={l.value}
          type="button"
          aria-pressed={language === l.value}
          className={language === l.value ? 'pill-active' : 'pill'}
          onClick={() => onLanguage(l.value)}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

// Left hero column on the input screen.
function HeroPanel({ language, onLanguage, t }) {
  return (
    <section className="enter-3d relative flex flex-col gap-4 lg:pt-8">
      <h1 className="font-headline text-display-lg-mobile font-semibold text-light-on-surface md:text-display-lg">
        Claim What&rsquo;s Yours
      </h1>
      <p className="text-title-md text-light-primary">{t('start.subtitle')}</p>
      <p className="max-w-md text-body-lg text-light-on-surface-variant">
        {t('header.tagline')}
      </p>
      <div className="mt-2">
        <p className="kicker mb-2">{t('input.language')}</p>
        <LanguagePills language={language} onLanguage={onLanguage} t={t} />
      </div>
      <TiltImage
        src="/images/parliament-etching.jpg"
        className="mt-4 hidden w-full max-w-md lg:block"
        imgClassName="pointer-events-none w-full select-none rounded-lg opacity-85 mix-blend-multiply shadow-[0_26px_48px_-26px_rgba(84,34,117,0.5)]"
        maxTilt={9}
        scale={1.04}
      />
    </section>
  );
}

export default function App() {
  const [userId] = useState(getUserId);
  const [language, setLanguage] = useState('en');
  const [screen, setScreen] = useState('start');
  const [analysis, setAnalysis] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  const t = useMemo(() => makeT(language), [language]);
  const langLabel = (LANGUAGES.find((l) => l.value === language) || LANGUAGES[0]).label;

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
    <div className="relative min-h-screen overflow-x-hidden bg-[#F9F7F2]" lang={language}>
      <CursorGlow />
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
          <main className="enter-3d z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-6 px-4 pb-6 pt-10 text-center md:px-6">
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
        <div className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6 md:px-6">
          <ErrorBanner message={error} onClose={() => setError('')} t={t} />

          {screen === 'input' && (
            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,580px)] lg:gap-12">
              <HeroPanel language={language} onLanguage={setLanguage} t={t} />
              <div className="paper-card enter-3d enter-3d-delay p-6 sm:p-8">
                <Input
                  language={language}
                  onLanguage={setLanguage}
                  onResult={handleResult}
                  onError={setError}
                  t={t}
                />
              </div>
            </div>
          )}

          {screen === 'results' && analysis && (
            <div key="results" className="enter-3d space-y-6">
              <div className="paper-card p-6 sm:p-8">
                <ProfilePanel
                  profile={analysis.profile}
                  questions={analysis.questions || []}
                  warnings={analysis.warnings || []}
                  language={language}
                  onUpdate={handleUpdate}
                  onError={setError}
                  t={t}
                />
              </div>
              <div className="paper-card p-6 sm:p-8">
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
