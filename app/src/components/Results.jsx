// Results: disclaimer, scheme list with verdict labels, reasons with their source line, and a collapsed "Not matching" list.
import { useState } from 'react';

const VERDICT_STYLE = {
  likely_eligible: { dot: 'bg-emerald-700', text: 'text-emerald-800' },
  possibly_eligible: { dot: 'bg-amber-600', text: 'text-amber-800' },
  needs_verification: { dot: 'bg-amber-600', text: 'text-amber-800' },
  not_eligible: { dot: 'bg-stone-500', text: 'text-stone-600' },
};

const REASON_STYLE = {
  PASS: { key: 'results.met', rule: 'border-emerald-700', text: 'text-emerald-800' },
  UNVERIFIED: { key: 'results.needs_check', rule: 'border-amber-600', text: 'text-amber-800' },
  FAIL: { key: 'results.not_met', rule: 'border-red-800', text: 'text-red-800' },
};

// The source line under a rule: official page, last verified date, and the rule basis.
function SourceLine({ source, t }) {
  if (!source) return null;
  return (
    <p className="mt-1 text-[0.78rem] leading-snug text-stone-500">
      <span className="font-semibold uppercase tracking-[0.12em]">{source.label}</span>{' '}
      {source.url ? (
        <a className="underline" href={source.url} target="_blank" rel="noreferrer">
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

function ResultCard({ scheme, index, onOpenScheme, t }) {
  const style = VERDICT_STYLE[scheme.verdict] || VERDICT_STYLE.needs_verification;
  const reasons = scheme.reasons || [];
  const unresolved = scheme.unresolved_conditions || [];

  return (
    <article className="rule pt-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <div className="flex items-baseline gap-3">
          <span className="font-serif text-sm text-stone-400">
            {String(index + 1).padStart(2, '0')}
          </span>
          <h3 className="font-serif text-2xl leading-tight text-stone-900 sm:text-[1.7rem]">
            {scheme.name}
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] ${style.text}`}
        >
          <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
          {scheme.verdict_label || scheme.verdict}
        </span>
      </div>

      <p className="mt-3 font-serif text-lg leading-snug text-stone-700">{scheme.benefit}</p>

      <ul className="mt-5 space-y-3">
        {reasons.map((r, i) => {
          const reasonStyle = REASON_STYLE[r.result] || {
            key: null,
            rule: 'border-stone-400',
            text: 'text-stone-600',
          };
          return (
            <li key={i} className={`border-l-2 pl-4 ${reasonStyle.rule}`}>
              <p
                className={`text-[0.72rem] font-semibold uppercase tracking-[0.16em] ${reasonStyle.text}`}
              >
                {reasonStyle.key ? t(reasonStyle.key) : r.result}
              </p>
              <p className="mt-1 leading-snug text-stone-800">{r.text}</p>
              {r.explanation && (
                <p className="mt-1 leading-snug text-stone-600">{r.explanation}</p>
              )}
              <SourceLine source={r.source || scheme.source} t={t} />
            </li>
          );
        })}
      </ul>

      {unresolved.length > 0 && (
        <div className="mt-5 border-l-2 border-amber-600 pl-4">
          <p className="kicker text-amber-800">{t('results.confirm')}</p>
          <ul className="mt-1 list-disc pl-5 text-stone-700">
            {unresolved.map((c, i) => (
              <li key={i}>{String(c)}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <button type="button" className="btn-ghost" onClick={() => onOpenScheme(scheme)}>
          {t('results.show')}
        </button>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="kicker">
            {t('results.last_verified')}: {scheme.last_verified || '—'}
          </span>
          {scheme.official_source && (
            <a
              className="btn-link"
              href={scheme.official_source}
              target="_blank"
              rel="noreferrer"
            >
              {t('results.official_link')}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Results({ data, language, onOpenScheme, t }) {
  const [showNotMatching, setShowNotMatching] = useState(false);
  const results = data.results || [];
  const notMatching = data.not_matching || [];

  return (
    <section>
      <div className="border-y-2 border-stone-900 py-5">
        <p className="font-serif text-xl italic leading-snug text-stone-800">{data.disclaimer}</p>
        {data.selection_note && (
          <p className="mt-3 text-base leading-snug text-stone-600">{data.selection_note}</p>
        )}
        {language && language !== 'en' && (
          <p className="mt-3 text-base leading-snug text-stone-600">{t('results.english_note')}</p>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
        <p className="kicker text-stone-700">
          {t('results.match_count').replace('{n}', results.length)}
        </p>
        {notMatching.length > 0 && (
          <button
            type="button"
            className="btn-link"
            aria-expanded={showNotMatching}
            onClick={() => setShowNotMatching((v) => !v)}
          >
            {t('results.not_matching')} ({notMatching.length})
          </button>
        )}
      </div>

      {results.length === 0 && (
        <p className="mt-6 font-serif text-xl italic text-stone-700">{t('results.none')}</p>
      )}

      <div className="mt-2 space-y-9">
        {results.map((scheme, i) => (
          <ResultCard
            key={scheme.scheme_id}
            scheme={scheme}
            index={i}
            onOpenScheme={onOpenScheme}
            t={t}
          />
        ))}
      </div>

      {showNotMatching && notMatching.length > 0 && (
        <div className="mt-10 border-t-2 border-stone-900 pt-6">
          <h3 className="mb-4 font-serif text-2xl text-stone-900">{t('results.not_matching')}</h3>
          <ul className="space-y-4">
            {notMatching.map((s) => (
              <li key={s.scheme_id} className="border-l-2 border-stone-300 pl-4">
                <p className="font-semibold">{s.name}</p>
                <ul className="mt-1 list-disc pl-5 text-base text-stone-600">
                  {(s.reasons || []).map((r, i) => (
                    <li key={i}>{typeof r === 'string' ? r : r.explanation || r.text || ''}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
