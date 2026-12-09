// Results: disclaimer, selection note, scheme cards with verdict badges, reasons with their source line, and a collapsed "Not matching" list.

const BADGE_CLASS = {
  likely_eligible: 'bg-green-700 text-white',
  possibly_eligible: 'bg-amber-500 text-slate-900',
  needs_verification: 'bg-amber-500 text-slate-900',
  not_eligible: 'bg-slate-500 text-white',
};

const REASON_STYLE = {
  PASS: { key: 'results.met', cls: 'bg-green-100 border-green-700' },
  UNVERIFIED: { key: 'results.needs_check', cls: 'bg-yellow-100 border-yellow-600' },
  FAIL: { key: 'results.not_met', cls: 'bg-red-100 border-red-700' },
};

// The source line under a rule: official page, last verified date, and the rule basis.
function SourceLine({ source, t }) {
  if (!source) return null;
  return (
    <p className="mt-1 text-sm text-slate-600">
      <span className="font-semibold">{source.label}</span>{' '}
      {source.url ? (
        <a
          className="underline"
          href={source.url}
          target="_blank"
          rel="noreferrer"
        >
          {source.note}
        </a>
      ) : (
        source.note
      )}
      {' · '}
      {t('results.last_verified')}: {source.last_verified || '—'}
      {source.eligibility_source ? ` · ${source.eligibility_source}` : ''}
    </p>
  );
}

function ResultCard({ scheme, onOpenScheme, t }) {
  const badgeClass = BADGE_CLASS[scheme.verdict] || BADGE_CLASS.needs_verification;
  const reasons = scheme.reasons || [];
  const unresolved = scheme.unresolved_conditions || [];

  return (
    <article className="rounded-lg border-2 border-slate-800 bg-white p-5">
      <h3 className="text-xl font-bold">{scheme.name}</h3>
      <span className={`mb-2 inline-block rounded px-3 py-1 font-bold ${badgeClass}`}>
        {scheme.verdict_label || scheme.verdict}
      </span>
      <p className="mb-2">{scheme.benefit}</p>

      <ul className="mb-3 space-y-2">
        {reasons.map((r, i) => {
          const style = REASON_STYLE[r.result] || { key: null, cls: 'bg-slate-100 border-slate-500' };
          return (
            <li key={i} className={`rounded border-l-4 p-2 ${style.cls}`}>
              <span className="font-bold">
                [{r.result}] {style.key ? t(style.key) : ''}
              </span>{' '}
              {r.text}
              {r.explanation && <p className="text-base text-slate-700">{r.explanation}</p>}
              <SourceLine source={r.source || scheme.source} t={t} />
            </li>
          );
        })}
      </ul>

      {unresolved.length > 0 && (
        <div className="mb-3 rounded border-2 border-amber-600 bg-amber-50 p-3">
          <p className="font-semibold">{t('results.confirm')}</p>
          <ul className="list-disc pl-6">
            {unresolved.map((c, i) => (
              <li key={i}>{String(c)}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="mb-1 text-base text-slate-700">
        {t('results.last_verified')}: {scheme.last_verified || '—'}
      </p>
      {scheme.official_source && (
        <p className="mb-3">
          <a
            className="font-semibold text-blue-800 underline"
            href={scheme.official_source}
            target="_blank"
            rel="noreferrer"
          >
            {t('results.official_link')}
          </a>
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="min-h-[3rem] rounded border-2 border-slate-800 bg-white px-4 py-2 font-semibold"
          onClick={() => onOpenScheme(scheme)}
        >
          {t('results.show')}
        </button>
      </div>
    </article>
  );
}

export default function Results({ data, language, onOpenScheme, t }) {
  const results = data.results || [];
  const notMatching = data.not_matching || [];

  return (
    <section className="space-y-4">
      <p className="rounded border-2 border-slate-800 bg-slate-100 p-4 font-semibold">
        {data.disclaimer}
      </p>

      {language && language !== 'en' && (
        <p className="rounded bg-blue-50 p-3 text-base">{t('results.english_note')}</p>
      )}

      {data.selection_note && <p className="rounded bg-blue-50 p-3">{data.selection_note}</p>}

      {results.length === 0 && <p className="font-semibold">{t('results.none')}</p>}

      {results.map((scheme) => (
        <ResultCard key={scheme.scheme_id} scheme={scheme} onOpenScheme={onOpenScheme} t={t} />
      ))}

      {notMatching.length > 0 && (
        <details className="rounded-lg border-2 border-slate-800 bg-white p-4">
          <summary className="cursor-pointer font-bold">
            {t('results.not_matching')} ({notMatching.length})
          </summary>
          <ul className="mt-3 space-y-3">
            {notMatching.map((s) => (
              <li key={s.scheme_id}>
                <p className="font-semibold">{s.name}</p>
                <ul className="list-disc pl-6 text-base text-slate-700">
                  {(s.reasons || []).map((r, i) => (
                    <li key={i}>
                      {typeof r === 'string' ? r : r.explanation || r.text || ''}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
