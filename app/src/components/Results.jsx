// Results: Full-width responsive Blocks Grid with staggered entrance & booklet unfold.
import { useState } from 'react';

const VERDICT_STYLE = {
  likely_eligible: {
    dot: 'bg-[#137333]',
    text: 'text-[#0D5325]',
    badge: 'bg-[#E6F4EA] border-[#CEEAD6]',
  },
  possibly_eligible: {
    dot: 'bg-[#B26A00]',
    text: 'text-[#92400E]',
    badge: 'bg-[#FEF7E0] border-[#FDE293]',
  },
  needs_verification: {
    dot: 'bg-[#B26A00]',
    text: 'text-[#92400E]',
    badge: 'bg-[#FEF7E0] border-[#FDE293]',
  },
  not_eligible: {
    dot: 'bg-light-outline',
    text: 'text-light-on-surface-variant',
    badge: 'bg-light-surface-container border-light-outline-variant',
  },
};

const REASON_STYLE = {
  PASS: { key: 'results.met', rule: 'border-[#137333]', text: 'text-[#0D5325]' },
  UNVERIFIED: { key: 'results.needs_check', rule: 'border-[#B26A00]', text: 'text-[#92400E]' },
  FAIL: { key: 'results.not_met', rule: 'border-light-error', text: 'text-light-error' },
};

function SourceLine({ source, t }) {
  if (!source) return null;
  return (
    <p className="mt-1 text-body-sm leading-snug text-light-on-surface-variant">
      <span className="font-semibold uppercase tracking-[0.1em]">{source.label}</span>{' '}
      {source.url ? (
        <a
          className="ink-link font-medium"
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

function ResultBlock({ scheme, index, expanded, onToggle, onOpenScheme, t }) {
  const style = VERDICT_STYLE[scheme.verdict] || VERDICT_STYLE.needs_verification;
  const reasons = scheme.reasons || [];
  const unresolved = scheme.unresolved_conditions || [];
  const topReason =
    (reasons.find((r) => r.result === 'PASS') || reasons[0] || {}).text || '';

  return (
    <article
      className="scheme-card-animated result-card-live paper-stack relative flex flex-col justify-between overflow-hidden rounded-2xl border border-light-outline-variant/80 bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-md"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      {/* Top thin tricolor hairline */}
      <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-[#FF9933] via-white to-[#137333]" />

      <div>
        {/* Top Row: Index Number + Verdict Pill */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="font-mono text-body-sm font-medium text-light-primary">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] ${style.badge} ${style.text}`}
          >
            <span className={`status-dot-pulse h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
            {scheme.verdict_label || scheme.verdict}
          </span>
        </div>

        {/* Title & Benefit */}
        <h3 className="font-headline text-title-lg font-semibold leading-snug text-light-on-surface">
          {scheme.name}
        </h3>
        <p className="mt-2 text-body-md leading-relaxed text-light-on-surface-variant">
          {scheme.benefit}
        </p>
        {topReason && (
          <p className="mt-3 rounded-r-md border-l-2 border-light-primary/60 bg-light-surface-container-low px-3 py-1.5 text-body-sm leading-snug text-light-on-surface">
            <span className="font-semibold uppercase tracking-[0.1em] text-light-primary">
              {t('results.why')}:{' '}
            </span>
            {topReason}
          </p>
        )}
      </div>

      {/* Expandable Reasons Booklet / Dossier */}
      <div className="mt-5">
        <div className="flex items-center justify-between gap-3 border-t border-light-outline-variant/60 pt-4">
          <button
            type="button"
            onClick={onToggle}
            className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-light-primary transition-colors hover:opacity-80"
            aria-expanded={expanded}
          >
            <span>{expanded ? t('results.hide_checks') : t('results.why')}</span>
            <span
              className={`inline-block transition-transform duration-300 ${
                expanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            >
              ↓
            </span>
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant px-3 py-1.5 text-label-sm font-semibold text-light-on-surface transition-colors hover:border-light-primary hover:text-light-primary"
            onClick={() => onOpenScheme(scheme)}
          >
            {t('results.show')} ↗
          </button>
        </div>

        {/* Booklet Unfold Panel */}
        <div
          className="booklet-container mt-3 rounded-r-lg"
          style={{
            maxHeight: expanded ? '900px' : '0px',
            padding: expanded ? '14px 16px' : '0px 16px',
            opacity: expanded ? 1 : 0,
            borderLeftWidth: expanded ? '3px' : '0px',
          }}
        >
          <ul className="space-y-2.5">
            {reasons.map((r, i) => {
              const reasonStyle = REASON_STYLE[r.result] || {
                key: null,
                rule: 'border-light-outline-variant',
                text: 'text-light-on-surface-variant',
              };
              return (
                <li
                  key={i}
                  className={`rounded-r-md border-l-2 bg-white py-2 pl-3 pr-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${reasonStyle.rule}`}
                >
                  <p
                    className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${reasonStyle.text}`}
                  >
                    {reasonStyle.key ? t(reasonStyle.key) : r.result}
                  </p>
                  <p className="mt-0.5 text-body-sm leading-snug text-light-on-surface">{r.text}</p>
                  {r.explanation && (
                    <p className="mt-0.5 text-xs leading-snug text-light-on-surface-variant">
                      {r.explanation}
                    </p>
                  )}
                  <SourceLine source={r.source || scheme.source} t={t} />
                </li>
              );
            })}
          </ul>

          {unresolved.length > 0 && (
            <div className="mt-4 rounded-md border border-[#F2D59A] bg-warning-container/80 px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-on-warning-container">
                {t('results.confirm')}
              </p>
              <ul className="mt-1 list-disc pl-4 text-body-sm text-on-warning-container">
                {unresolved.map((c, i) => (
                  <li key={i}>{String(c)}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-3 text-xs text-light-on-surface-variant">
            <span className="font-mono">
              {t('results.last_verified')}: {scheme.last_verified || '—'}
            </span>
            {scheme.official_source && (
              <a
                className="ink-link text-xs font-semibold"
                href={scheme.official_source}
                target="_blank"
                rel="noreferrer"
              >
                {t('results.official_link')} ↗
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Results({ data, language, onOpenScheme, t }) {
  const [showNotMatching, setShowNotMatching] = useState(false);
  const results = data.results || [];
  const notMatching = data.not_matching || [];
  const [expandedId, setExpandedId] = useState(null);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('all');

  const q = query.trim().toLowerCase();
  const filtered = results.filter((s) => {
    if (level !== 'all' && s.level !== level) return false;
    if (!q) return true;
    return (
      String(s.name || '').toLowerCase().includes(q) ||
      String(s.benefit || '').toLowerCase().includes(q)
    );
  });
  const filters = [
    { value: 'all', label: t('results.filter_all') },
    { value: 'central', label: t('results.filter_central') },
    { value: 'state', label: t('results.filter_state') },
  ];

  return (
    <section className="editorial-enter w-full">
      {/* Header Disclaimer */}
      <div className="mb-6 flex items-start gap-3">
        <span className="pt-1 font-mono text-label-md font-medium text-light-primary">03</span>
        <div>
          <p className="font-headline text-title-lg leading-snug text-light-on-surface">
            {data.disclaimer}
          </p>
          {data.selection_note && (
            <p className="mt-2 text-body-md leading-snug text-light-on-surface-variant">
              {data.selection_note}
            </p>
          )}
          {language && language !== 'en' && !data.schemes_translated && (
            <p className="mt-2 text-body-md leading-snug text-light-on-surface-variant">
              {t('results.english_note')}
            </p>
          )}
        </div>
      </div>

      {/* Meta Row + Hairline */}
      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 pb-3">
        <p className="kicker" aria-live="polite">
          {t('results.match_count').replace('{n}', filtered.length)}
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

      {results.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <input
            type="search"
            className="field max-w-xs"
            aria-label={t('results.search_placeholder')}
            placeholder={t('results.search_placeholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="flex flex-wrap gap-2" role="group">
            {filters.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={level === f.value}
                className={level === f.value ? 'pill-active' : 'pill'}
                onClick={() => setLevel(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="hairline-draw mb-6 h-px w-full bg-light-outline-variant" />

      {results.length === 0 && (
        <p className="mt-8 text-body-lg italic text-light-on-surface-variant">
          {t('results.none')}
        </p>
      )}

      {results.length > 0 && filtered.length === 0 && (
        <p className="mt-8 text-body-lg italic text-light-on-surface-variant">
          {t('results.no_filter_match')}
        </p>
      )}

      {/* Full-Width Responsive Blocks Grid */}
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((scheme, i) => (
          <ResultBlock
            key={scheme.scheme_id}
            scheme={scheme}
            index={i}
            expanded={expandedId === scheme.scheme_id}
            onToggle={() =>
              setExpandedId((prev) => (prev === scheme.scheme_id ? null : scheme.scheme_id))
            }
            onOpenScheme={onOpenScheme}
            t={t}
          />
        ))}
      </div>

      {/* Not Matching Section */}
      {showNotMatching && notMatching.length > 0 && (
        <div className="editorial-enter mt-10 border-t border-light-outline-variant pt-6">
          <h3 className="mb-4 font-headline text-headline-sm font-semibold text-light-on-surface">
            {t('results.not_matching')}
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {notMatching.map((s, i) => (
              <div
                key={s.scheme_id}
                className="scheme-card-animated rounded-xl border border-light-outline-variant/70 bg-white/70 p-4"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-body-sm text-light-on-surface-variant/70">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="text-title-md font-semibold text-light-on-surface">{s.name}</p>
                </div>
                <ul className="mt-2 list-disc pl-8 text-body-sm text-light-on-surface-variant">
                  {(s.reasons || []).map((r, idx) => (
                    <li key={idx}>{typeof r === 'string' ? r : r.explanation || r.text || ''}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}