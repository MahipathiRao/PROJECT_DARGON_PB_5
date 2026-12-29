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
import CursorGlow from './components/CursorGlow.jsx';
import { ArrowRightIcon, BookmarkIcon, ShieldIcon } from './components/Icons.jsx';
import { getUserId } from './api.js';
import { LANGUAGES, makeT } from './i18n.js';

// Left column on the input screen matching the Stitch "How it works" card.
function HowItWorksPanel() {
  return (
    <section className="paper-card enter-3d flex flex-col gap-5 p-6 sm:p-8 lg:sticky lg:top-24">
      <div>
        <span className="inline-block rounded-full bg-primary-tint px-3 py-1 text-body-sm font-medium text-on-primary-tint">
          Free · Private · No middlemen
        </span>
        <h2 className="mt-4 font-headline text-2xl font-semibold text-light-on-surface">
          How it works
        </h2>
        <p className="mt-1 text-body-sm text-light-on-surface-variant">
          Plain-language guidance built from official central and state scheme rules.
        </p>
      </div>

      <div className="space-y-5">
        <div className="flex gap-3.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-primary text-xs font-semibold text-light-on-primary">
            1
          </div>
          <div>
            <h3 className="text-title-sm font-semibold text-light-on-surface">
              Share your situation
            </h3>
            <p className="mt-0.5 text-body-sm text-light-on-surface-variant">
              Mention age, work, family income, or schooling in your preferred language.
            </p>
          </div>
        </div>

        <div className="flex gap-3.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-tint text-xs font-semibold text-on-primary-tint">
            2
          </div>
          <div>
            <h3 className="text-title-sm font-semibold text-light-on-surface">
              Matched with official rules
            </h3>
            <p className="mt-0.5 text-body-sm text-light-on-surface-variant">
              Your details are checked against published government notifications and criteria.
            </p>
          </div>
        </div>

        <div className="flex gap-3.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-tint text-xs font-semibold text-on-primary-tint">
            3
          </div>
          <div>
            <h3 className="text-title-sm font-semibold text-light-on-surface">
              Check eligibility &amp; dates
            </h3>
            <p className="mt-0.5 text-body-sm text-light-on-surface-variant">
              Review likely eligible schemes, required documents, and last-verified dates.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-light-outline-variant pt-4 text-body-sm text-light-on-surface-variant">
        Every result cites its official rule and verification date.
      </div>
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
    <div
      className={`relative min-h-screen overflow-x-hidden ${
        screen === 'start' ? 'bg-[#F9F7F2]' : 'bg-editorial'
      }`}
      lang={language}
    >
      {/* 1st page: unchanged cursor glow */}
      {screen === 'start' && <CursorGlow />}
{/* 
      <div className="relative z-10 flex min-h-screen flex-col"> 

      </div> */}
      

      {/* <div className="relative z-10 flex min-h-screen flex-col"></div> */}
     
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
          <div className="mx-auto w-full max-w-[96rem] flex-1 px-4 pb-12 pt-6 md:px-10">
            <ErrorBanner message={error} onClose={() => setError('')} t={t} />

            {screen === 'input' && (
              <div className="space-y-5">
                {/* Stitch-style Step Bar */}
                <div className="flex items-center justify-between text-body-sm text-light-on-surface-variant">
                  <button
                    type="button"
                    onClick={goStart}
                    className="inline-flex items-center gap-1.5 font-medium text-light-on-surface-variant transition-colors hover:text-light-primary"
                  >
                    ← Change language ({langLabel})
                  </button>
                  <span>Step 2 of 3</span>
                </div>

                {/* Two-column layout: How it works + Input card */}
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-8">
                  <HowItWorksPanel />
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
              </div>
            )}

            
            {screen === 'results' && analysis && (
                <div key="results" className="enter-3d w-full space-y-8">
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

                  {/* Full-width blocks directly on the calm editorial background */}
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