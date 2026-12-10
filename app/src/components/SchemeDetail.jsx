// Scheme detail: documents checklist, numbered steps, where to apply, deadline, tracker form and reminders.
import { useEffect, useState } from 'react';
import { getTracker, icsUrl, saveTracker } from '../api.js';

// Status values are stored by the API in English; only the label changes with the language.
const STATUSES = ['Not Started', 'Documents Ready', 'Applied', 'Follow-up Due', 'Completed'];

export default function SchemeDetail({ scheme, userId, onBack, t }) {
  const checklist = scheme.checklist || {};
  const documents = checklist.documents || [];
  const steps = checklist.steps || scheme.steps || [];

  const [checked, setChecked] = useState({});
  const [status, setStatus] = useState(STATUSES[0]);
  const [applicationId, setApplicationId] = useState('');
  const [appliedOn, setAppliedOn] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  const [error, setError] = useState('');
  const [reminders, setReminders] = useState([]);

  useEffect(() => {
    let cancelled = false;
    getTracker(userId)
      .then((res) => {
        if (!cancelled) setReminders(res.reminders || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function handleSave(e) {
    e.preventDefault();
    setSaveMsg('');
    setError('');
    try {
      await saveTracker({
        user_id: userId,
        scheme_id: scheme.scheme_id,
        status,
        application_id: applicationId,
        applied_on: appliedOn,
      });
      setSaveMsg(t('detail.saved'));
    } catch (err) {
      setError(err.message);
    }
  }

  const deadline = scheme.deadline || scheme.deadline_date;

  return (
    <section className="space-y-11">
      <div>
        <button type="button" className="btn-link mb-7" onClick={onBack}>
          &larr; {t('detail.back')}
        </button>

        <p className="kicker mb-3">{t('results.last_verified')}: {scheme.last_verified || '—'}</p>
        <h2 className="font-serif text-4xl leading-[1.05] text-stone-900">{scheme.name}</h2>
        <p className="mt-4 max-w-2xl border-l-2 border-stone-900 pl-4 font-serif text-lg italic leading-snug text-stone-700">
          {scheme.benefit}
        </p>

        <div className="mt-9 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="kicker mb-3">{t('detail.documents')}</h3>
            {documents.length === 0 && (
              <p className="text-base text-stone-600">{t('detail.no_documents')}</p>
            )}
            <ul className="border-t border-stone-300">
              {documents.map((doc, i) => (
                <li key={i} className="border-b border-stone-300">
                  <label className="flex cursor-pointer items-start gap-3 py-3 leading-snug">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 accent-stone-900"
                      checked={!!checked[i]}
                      onChange={(e) => setChecked({ ...checked, [i]: e.target.checked })}
                    />
                    <span className={checked[i] ? 'text-stone-400 line-through' : ''}>
                      {doc.label}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="kicker mb-3">{t('detail.steps')}</h3>
            <ol className="space-y-4">
              {steps.map((step, i) => (
                <li key={i} className="flex gap-4">
                  <span className="w-7 shrink-0 font-serif text-2xl leading-none text-red-800">
                    {i + 1}
                  </span>
                  <span className="leading-snug text-stone-800">
                    {String(step).replace(/^\s*\d+[.)]\s*/, '')}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <dl className="mt-10 grid gap-x-10 gap-y-4 border-t border-stone-300 pt-6 sm:grid-cols-3">
          {checklist.where_to_apply != null && (
            <div>
              <dt className="kicker mb-1">{t('detail.where')}</dt>
              <dd className="leading-snug">{checklist.where_to_apply}</dd>
            </div>
          )}
          {checklist.terms_and_conditions != null && (
            <div>
              <dt className="kicker mb-1">{t('detail.terms')}</dt>
              <dd className="leading-snug">{checklist.terms_and_conditions}</dd>
            </div>
          )}
          <div>
            <dt className="kicker mb-1">{t('detail.deadline')}</dt>
            <dd className="leading-snug">{deadline ? deadline : t('detail.no_deadline')}</dd>
          </div>
        </dl>
      </div>

      <div className="border-t border-stone-300 pt-7">
        <h3 className="mb-5 font-serif text-2xl text-stone-900">{t('detail.track')}</h3>
        <form className="grid gap-x-8 gap-y-5 sm:grid-cols-2" onSubmit={handleSave}>
          <div>
            <label htmlFor="status" className="kicker mb-1 block">
              {t('detail.status')}
            </label>
            <select
              id="status"
              className="field"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="app-id" className="kicker mb-1 block">
              {t('detail.application_id')}
            </label>
            <input
              id="app-id"
              type="text"
              className="field"
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="applied-on" className="kicker mb-1 block">
              {t('detail.applied_on')}
            </label>
            <input
              id="applied-on"
              type="date"
              className="field"
              value={appliedOn}
              onChange={(e) => setAppliedOn(e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary w-full sm:w-auto">
              {t('detail.save')}
            </button>
          </div>
        </form>
        {saveMsg && <p className="mt-4 text-base font-semibold text-emerald-800">{saveMsg}</p>}
        <p className="mt-6">
          <a className="btn-link" href={icsUrl(userId)}>
            {t('detail.ics')}
          </a>
        </p>
      </div>

      <div className="border-t border-stone-300 pt-7">
        <h3 className="kicker mb-3">{t('detail.reminders')}</h3>
        {reminders.length === 0 && (
          <p className="text-base text-stone-600">{t('detail.no_reminders')}</p>
        )}
        <ul className="border-t border-stone-300">
          {reminders.map((r, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 border-b border-stone-300 py-3">
              <span className="leading-snug">{r.message}</span>
              {r.due_date && <span className="kicker">{r.due_date}</span>}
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
