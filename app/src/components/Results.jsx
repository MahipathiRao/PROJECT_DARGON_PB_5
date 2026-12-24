// Results: disclaimer, scheme list with verdict labels, reasons with their source line, and a collapsed "Not matching" list.
import { useState } from 'react';

const VERDICT_STYLE = {
  likely_eligible: { dot: 'bg-[#137333]', text: 'text-[#0D5325]' },
  possibly_eligible: { dot: 'bg-[#B26A00]', text: 'text-[#92400E]' },
  needs_verification: { dot: 'bg-[#B26A00]', text: 'text-[#92400E]' },
  not_eligible: { dot: 'bg-light-outline', text: 'text-light-on-surface-variant' },
};

const REASON_STYLE = {
  PASS: { key: 'results.met', rule: 'border-[#137333]', text: 'text-[#0D5325]' },
  UNVERIFIED: { key: 'results.needs_check', rule: 'border-[#B26A00]', text: 'text-[#92400E]' },
  FAIL: { key: 'results.not_met', rule: 'border-light-error', text: 'text-light-error' },
};

// The source line under a rule: official page, last verified date, and the rule basis.
function SourceLine({ source, t }) {
  if (!source) return null;
  return (
    <p className="mt-1 text-body-sm leading-snug text-light-on-surface-variant">
      <span className="font-semibold uppercase tracking-[0.1em]">{source.label}</span>{' '}
      {source.url ? (
        <a
          className="underline decoration-light-outline"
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

function ResultCard({ scheme, index, onOpenScheme, t }) {
  const style = VERDICT_STYLE[scheme.verdict] || VERDICT_STYLE.needs_verification;
  const reasons = scheme.reasons || [];
  const unresolved = scheme.unresolved_conditions || [];

  return (
    <article className="lift-3d rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-body-sm font-medium text-light-primary">
            {String(index + 1).padStart(2, '0')}
          </span>
          <h3 className="font-headline text-title-lg font-semibold leading-tight text-light-on-surface">
            {scheme.name}
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.14em] ${style.text}`}
        >
          <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
          {scheme.verdict_label || scheme.verdict}
        </span>
      </div>

      <p className="mt-3 text-body-lg leading-snug text-light-on-surface-variant">
        {scheme.benefit}
      </p>

      <ul className="mt-5 space-y-3">
        {reasons.map((r, i) => {
          const reasonStyle = REASON_STYLE[r.result] || {
            key: null,
            rule: 'border-light-outline-variant',
            text: 'text-light-on-surface-variant',
          };
          return (
            <li
              key={i}
              className={`rounded-r-md border-l-4 bg-light-surface-container-lowest py-1.5 pl-4 ${reasonStyle.rule}`}
            >
              <p
                className={`text-label-sm font-semibold uppercase tracking-[0.14em] ${reasonStyle.text}`}
              >
                {reasonStyle.key ? t(reasonStyle.key) : r.result}
              </p>
              <p className="mt-1 text-body-md leading-snug text-light-on-surface">{r.text}</p>
              {r.explanation && (
                <p className="mt-1 text-body-sm leading-snug text-light-on-surface-variant">
                  {r.explanation}
                </p>
              )}
              <SourceLine source={r.source || scheme.source} t={t} />
            </li>
          );
        })}
      </ul>

      {unresolved.length > 0 && (
        <div className="mt-5 rounded-md border border-[#F2D59A] bg-warning-container px-4 py-3">
          <p className="text-label-sm font-semibold uppercase tracking-[0.14em] text-on-warning-container">
            {t('results.confirm')}
          </p>
          <ul className="mt-1 list-disc pl-5 text-body-md text-on-warning-container">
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
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            {t('results.last_verified')}: {scheme.last_verified || '—'}
          </span>
          {scheme.official_source && (
            <a className="btn-link" href={scheme.official_source} target="_blank" rel="noreferrer">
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
      <div className="mb-6 flex items-start gap-3">
        <span className="pt-1.5 font-mono text-label-md font-medium text-light-primary">03</span>
        <div>
          <p className="text-body-lg italic leading-snug text-light-on-surface">
            {data.disclaimer}
          </p>
          {data.selection_note && (
            <p className="mt-2 text-body-md leading-snug text-light-on-surface-variant">
              {data.selection_note}
            </p>
          )}
          {language && language !== 'en' && (
            <p className="mt-2 text-body-md leading-snug text-light-on-surface-variant">
              {t('results.english_note')}
            </p>
          )}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
        <p className="kicker">{t('results.match_count').replace('{n}', results.length)}</p>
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
        <p className="mt-6 text-body-lg italic text-light-on-surface-variant">
          {t('results.none')}
        </p>
      )}

      <div className="mt-4 space-y-5">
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
        <div className="mt-6 rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-5">
          <h3 className="mb-4 font-headline text-headline-md font-semibold text-light-on-surface">
            {t('results.not_matching')}
          </h3>
          <ul className="space-y-4">
            {notMatching.map((s) => (
              <li
                key={s.scheme_id}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-4 py-3"
              >
                <p className="text-title-md font-semibold text-light-on-surface">{s.name}</p>
                <ul className="mt-1 list-disc pl-5 text-body-md text-light-on-surface-variant">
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
