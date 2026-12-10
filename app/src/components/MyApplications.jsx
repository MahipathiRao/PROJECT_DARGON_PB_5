// Dashboard: lists every tracked application with its status, dates and reminders.
import { useEffect, useState } from 'react';
import { getScheme, getTracker, icsUrl } from '../api.js';

const STATUS_COLOR = {
  'Not Started': 'text-stone-500',
  'Documents Ready': 'text-sky-800',
  Applied: 'text-indigo-800',
  'Follow-up Due': 'text-amber-800',
  Completed: 'text-emerald-800',
};

export default function MyApplications({ userId, onBack, t }) {
  const [entries, setEntries] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [names, setNames] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getTracker(userId)
      .then(async (res) => {
        const list = res.entries || [];
        const pairs = await Promise.all(
          list.map(async (entry) => {
            try {
              const scheme = await getScheme(entry.scheme_id);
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
  }, [userId]);

  return (
    <section className="space-y-11">
      <div>
        <button type="button" className="btn-link mb-7" onClick={onBack}>
          &larr; {t('my.back')}
        </button>
        <h2 className="font-serif text-3xl leading-tight text-stone-900 sm:text-4xl">
          {t('my.title')}
        </h2>

        {loading && <p className="mt-5 text-stone-600">{t('my.loading')}</p>}

        {!loading && entries.length === 0 && (
          <p className="mt-5 max-w-xl font-serif text-xl italic leading-snug text-stone-700">
            {t('my.empty')}
          </p>
        )}

        <ul className="mt-6 border-t-2 border-stone-900">
          {entries.map((entry, i) => (
            <li key={entry.scheme_id} className="border-b border-stone-300 py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-serif text-sm text-stone-400">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="font-serif text-xl leading-snug">
                    {names[entry.scheme_id] || entry.scheme_id}
                  </p>
                </div>
                <span
                  className={`text-[0.72rem] font-semibold uppercase tracking-[0.16em] ${
                    STATUS_COLOR[entry.status] || 'text-stone-600'
                  }`}
                >
                  {entry.status}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-8 gap-y-1 text-base text-stone-600">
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
      </div>

      <div className="border-t border-stone-300 pt-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
          <h3 className="kicker">{t('my.reminders')}</h3>
          <a className="btn-link" href={icsUrl(userId)}>
            {t('my.ics')}
          </a>
        </div>
        {!loading && reminders.length === 0 && (
          <p className="mt-3 text-base text-stone-600">{t('my.no_reminders')}</p>
        )}
        <ul className="mt-3 border-t border-stone-300">
          {reminders.map((reminder, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 border-b border-stone-300 py-3">
              <span className="leading-snug">{reminder.message}</span>
              {reminder.due_date && <span className="kicker">{reminder.due_date}</span>}
            </li>
          ))}
        </ul>
      </div>

      {error && (
        <p className="border-l-2 border-red-800 pl-4 font-semibold text-red-800" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
