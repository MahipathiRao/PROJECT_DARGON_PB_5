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
    <div className="mx-auto max-w-3xl px-4 pb-8" lang={language}>
      <header className="mb-5 border-b-4 border-slate-900 py-5">
        <h1 className="text-3xl font-bold">Claim What's Yours</h1>
        {screen !== 'applications' && (
          <button
            type="button"
            className="mt-3 min-h-[3rem] rounded border-2 border-slate-800 bg-white px-4 py-2 font-semibold"
            onClick={() => {
              setError('');
              setScreen('applications');
            }}
          >
            {t('nav.applications')}
          </button>
        )}
      </header>

      <ErrorBanner message={error} onClose={() => setError('')} />

      <main className="space-y-5">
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
            <button
              type="button"
              className="min-h-[3rem] rounded border-2 border-slate-800 bg-white px-4 py-2 font-semibold"
              onClick={restart}
            >
              {t('nav.start_again')}
            </button>
            <ProfilePanel
              profile={analysis.profile}
              questions={analysis.questions || []}
              warnings={analysis.warnings || []}
              language={language}
              onUpdate={handleUpdate}
              onError={setError}
              t={t}
            />
            <Results
              data={analysis}
              language={language}
              onOpenScheme={openScheme}
              t={t}
            />
          </>
        )}

        {screen === 'applications' && (
          <MyApplications userId={userId} onBack={() => setScreen(analysis ? 'results' : 'input')} />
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
