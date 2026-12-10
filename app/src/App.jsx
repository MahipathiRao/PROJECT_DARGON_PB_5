// Root component: owns the screen state (input -> results -> detail), the language, the latest analysis, and the anonymous user id.
import { useMemo, useState } from 'react';
import Input from './components/Input.jsx';
import ProfilePanel from './components/ProfilePanel.jsx';
import Results from './components/Results.jsx';
import SchemeDetail from './components/SchemeDetail.jsx';
import MyApplications from './components/MyApplications.jsx';
import Footer from './components/Footer.jsx';
import ErrorBanner from './components/ErrorBanner.jsx';
import { getUserId } from './api.js';
import { makeT } from './i18n.js';

export default function App() {
  const [userId] = useState(getUserId);
  const [language, setLanguage] = useState('en');
  const [screen, setScreen] = useState('input');
  const [analysis, setAnalysis] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  const t = useMemo(() => makeT(language), [language]);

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

  return (
    <div className="mx-auto max-w-4xl px-5 pb-16 sm:px-8" lang={language}>
      <header className="border-b-2 border-stone-900 pb-5 pt-9">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p className="kicker">{t('header.kicker')}</p>
          <p className="kicker">{t('header.free')}</p>
        </div>

        <h1 className="mt-6 font-serif text-5xl leading-[0.95] tracking-tight text-stone-900 sm:text-6xl">
          Claim What&rsquo;s Yours
        </h1>

        <p className="mt-4 max-w-2xl font-serif text-lg italic leading-snug text-stone-600">
          {t('header.tagline')}
        </p>

        <nav className="mt-7 flex flex-wrap gap-x-7 gap-y-3">
          {screen !== 'applications' && (
            <button
              type="button"
              className="btn-link"
              onClick={() => {
                setError('');
                setScreen('applications');
              }}
            >
              {t('nav.applications')}
            </button>
          )}
          {screen !== 'input' && (
            <button type="button" className="btn-link" onClick={restart}>
              {t('nav.start_again')}
            </button>
          )}
        </nav>
      </header>

      <ErrorBanner message={error} onClose={() => setError('')} />

      <main className="mt-9 space-y-11">
        {screen === 'input' && (
          <Input
            language={language}
            onLanguage={setLanguage}
            onResult={handleResult}
            onError={setError}
            t={t}
          />
        )}

        {screen === 'results' && analysis && (
          <>
            <ProfilePanel
              profile={analysis.profile}
              questions={analysis.questions || []}
              warnings={analysis.warnings || []}
              language={language}
              onUpdate={handleUpdate}
              onError={setError}
              t={t}
            />
            <Results data={analysis} language={language} onOpenScheme={openScheme} t={t} />
          </>
        )}

        {screen === 'applications' && (
          <MyApplications
            userId={userId}
            onBack={() => setScreen(analysis ? 'results' : 'input')}
            t={t}
          />
        )}

        {screen === 'detail' && selected && (
          <SchemeDetail
            scheme={selected}
            userId={userId}
            language={language}
            onBack={() => setScreen('results')}
            t={t}
          />
        )}
      </main>

      <Footer t={t} />
    </div>
  );
}
