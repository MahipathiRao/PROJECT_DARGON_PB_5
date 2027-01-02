// Dashboard: lists every tracked application with its status, dates and reminders.
import { useEffect, useState } from 'react';
import { getScheme, getTracker, icsUrl } from '../api.js';
import { statusLabel } from '../i18n.js';

const STATUS_COLOR = {
  'Not Started': 'text-light-on-surface-variant',
  'Documents Ready': 'text-[#3F5C8A]',
  Applied: 'text-light-primary',
  'Follow-up Due': 'text-[#92400E]',
  Completed: 'text-[#0D5325]',
};

export default function MyApplications({ userId, language, onBack, t }) {
  const [entries, setEntries] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [names, setNames] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getTracker(userId, language)
      .then(async (res) => {
        const list = res.entries || [];
        const pairs = await Promise.all(
          list.map(async (entry) => {
            try {
              const scheme = await getScheme(entry.scheme_id, language);
              return [entry.scheme_id, scheme.name || entry.scheme_id];
            } catch (_) {
              return [entry.scheme_id, entry.scheme_id];
            }
          })
        );
        if (cancelled) return;
        setEntries(list);
        setReminders(res.reminders || []);
        setNames(Object.fromEntries(pairs));
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, language]);

  return (
    <section className="space-y-8">
      <div>
        <button
          type="button"
          className="btn-ghost mb-7 min-h-[2.3rem] px-4 py-1.5 text-body-sm"
          onClick={onBack}
        >
          &larr; {t('my.back')}
        </button>
        <h2 className="font-headline text-headline-lg-mobile font-semibold leading-tight text-light-on-surface md:text-headline-lg">
          {t('my.title')}
        </h2>

        {loading && (
          <p className="mt-5 text-body-md text-light-on-surface-variant">{t('my.loading')}</p>
        )}

        {!loading && entries.length === 0 && (
          <p className="mt-5 max-w-xl text-body-lg italic leading-snug text-light-on-surface-variant">
            {t('my.empty')}
          </p>
        )}

        {entries.length > 0 && (
          <ul className="mt-6 overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-low/60">
            {entries.map((entry, i) => (
              <li
                key={entry.scheme_id}
                className="border-b border-light-outline-variant/70 px-5 py-4 last:border-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-body-sm font-medium text-light-primary">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <p className="text-title-md font-semibold leading-snug text-light-on-surface">
                      {names[entry.scheme_id] || entry.scheme_id}
                    </p>
                  </div>
                  <span
                    className={`text-label-sm font-semibold uppercase tracking-[0.14em] ${
                      STATUS_COLOR[entry.status] || 'text-light-on-surface-variant'
                    }`}
                  >
                    {statusLabel(language, entry.status)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-8 gap-y-1 text-body-md text-light-on-surface-variant">
                  {entry.application_id && (
                    <p>
                      {t('my.application_id')}: {entry.application_id}
                    </p>
                  )}
                  {entry.applied_on && (
                    <p>
                      {t('my.applied_on')}: {entry.applied_on}
                    </p>
                  )}
                  {entry.updated_at && (
                    <p>
                      {t('my.updated')}: {entry.updated_at}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="lift-3d rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
          <h3 className="kicker">{t('my.reminders')}</h3>
          <a className="btn-link" href={icsUrl(userId, language)}>
            {t('my.ics')}
          </a>
        </div>
        {!loading && reminders.length === 0 && (
          <p className="mt-3 text-body-md text-light-on-surface-variant">
            {t('my.no_reminders')}
          </p>
        )}
        <ul className="mt-3 overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
          {reminders.map((reminder, i) => (
            <li
              key={i}
              className="flex flex-wrap justify-between gap-2 border-b border-light-outline-variant/70 px-4 py-3 text-body-md last:border-0"
            >
              <span className="leading-snug">{reminder.message}</span>
              {reminder.due_date && (
                <span className="font-mono text-mono-sm text-light-primary">
                  {reminder.due_date}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      {error && (
        <p className="warning-strip" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
