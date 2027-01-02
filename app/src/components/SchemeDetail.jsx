// Scheme detail: documents checklist, numbered steps, where to apply, deadline, tracker form and reminders.
import { useEffect, useState } from 'react';
import { getTracker, icsUrl, saveTracker } from '../api.js';
import { statusLabel } from '../i18n.js';

// Status values are stored by the API in English; only the label changes with the language.
const STATUSES = ['Not Started', 'Documents Ready', 'Applied', 'Follow-up Due', 'Completed'];

export default function SchemeDetail({ scheme, userId, language, onBack, t }) {
  const checklist = scheme.checklist || {};
  const documents = checklist.documents || [];
  const steps = checklist.steps || scheme.steps || [];

  const [checked, setChecked] = useState({});
  const [status, setStatus] = useState(STATUSES[0]);
  const [applicationId, setApplicationId] = useState('');
  const [appliedOn, setAppliedOn] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [reminders, setReminders] = useState([]);

  useEffect(() => {
    let cancelled = false;
    getTracker(userId, language)
      .then((res) => {
        if (!cancelled) setReminders(res.reminders || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, language]);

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

  function copyChecklist() {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    const docLines = documents.map(
      (d, i) => `${i + 1}. ${typeof d === 'string' ? d : d.label}`
    );
    const stepLines = steps.map(
      (s, i) => `${i + 1}. ${String(s).replace(/^\s*\d+[.)]\s*/, '')}`
    );
    const textToCopy = [
      scheme.name || '',
      '',
      `${t('detail.documents')}:`,
      ...docLines,
      '',
      `${t('detail.steps')}:`,
      ...stepLines,
    ].join('\n');
    navigator.clipboard
      .writeText(textToCopy)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      })
      .catch(() => {});
  }

  return (
    <section className="space-y-8">
      <div>
        <button
          type="button"
          className="btn-ghost mb-7 min-h-[2.3rem] px-4 py-1.5 text-body-sm"
          onClick={onBack}
        >
          &larr; {t('detail.back')}
        </button>

        <p className="kicker mb-3">
          {t('results.last_verified')}: {scheme.last_verified || '—'}
        </p>
        <h2 className="font-headline text-headline-lg-mobile font-semibold leading-[1.1] text-light-on-surface md:text-headline-lg">
          {scheme.name}
        </h2>
        <p className="mt-4 max-w-2xl rounded-r-md border-l-4 border-light-primary bg-light-surface-container-low px-4 py-2 text-body-lg italic leading-snug text-light-on-surface-variant">
          {scheme.benefit}
        </p>

        <div className="mt-9 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="kicker mb-3">{t('detail.documents')}</h3>
            {documents.length === 0 && (
              <p className="text-body-md text-light-on-surface-variant">
                {t('detail.no_documents')}
              </p>
            )}
            <ul className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-low/60">
              {documents.map((doc, i) => (
                <li key={i} className="border-b border-light-outline-variant/70 last:border-0">
                  <label className="flex cursor-pointer items-start gap-3 px-4 py-3 leading-snug">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 rounded accent-[#542275]"
                      checked={!!checked[i]}
                      onChange={(e) => setChecked({ ...checked, [i]: e.target.checked })}
                    />
                    <span
                      className={
                        checked[i] ? 'text-light-on-surface-variant line-through' : ''
                      }
                    >
                      {doc.label}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="kicker">{t('detail.steps')}</h3>
              {documents.length > 0 && (
                <button type="button" className="btn-ghost px-3 py-1 text-body-sm" onClick={copyChecklist}>
                  {t('detail.copy')}
                </button>
              )}
            </div>
            {copied && (
              <p className="mb-3 text-body-sm font-semibold text-[#0D5325]" role="status">
                {t('detail.copied')}
              </p>
            )}
            <ol className="space-y-4">
              {steps.map((step, i) => (
                <li key={i} className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-tint font-mono text-body-sm font-semibold text-on-primary-tint">
                    {i + 1}
                  </span>
                  <span className="text-body-md leading-snug text-light-on-surface">
                    {String(step).replace(/^\s*\d+[.)]\s*/, '')}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <dl className="mt-8 grid gap-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-5 sm:grid-cols-3">
          {checklist.where_to_apply != null && (
            <div>
              <dt className="kicker mb-1">{t('detail.where')}</dt>
              <dd className="text-body-md leading-snug">{checklist.where_to_apply}</dd>
            </div>
          )}
          {checklist.terms_and_conditions != null && (
            <div>
              <dt className="kicker mb-1">{t('detail.terms')}</dt>
              <dd className="text-body-md leading-snug">{checklist.terms_and_conditions}</dd>
            </div>
          )}
          <div>
            <dt className="kicker mb-1">{t('detail.deadline')}</dt>
            <dd className="text-body-md leading-snug">
              {deadline ? deadline : t('detail.no_deadline')}
            </dd>
          </div>
        </dl>

        {scheme.official_source && (
          <p className="mt-4">
            <a
              className="ink-link text-body-md font-semibold"
              href={scheme.official_source}
              target="_blank"
              rel="noreferrer"
            >
              {t('results.official_link')} ↗
            </a>
          </p>
        )}
      </div>

      <div className="lift-3d rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-5">
        <h3 className="mb-5 font-headline text-title-lg font-semibold text-light-on-surface">
          {t('detail.track')}
        </h3>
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
                  {statusLabel(language, s)}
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
        {saveMsg && (
          <p className="mt-4 text-body-md font-semibold text-[#0D5325]" role="status">
            {saveMsg}
          </p>
        )}
        <p className="mt-6">
          <a className="btn-link" href={icsUrl(userId, language)}>
            {t('detail.ics')}
          </a>
        </p>
      </div>

      <div className="lift-3d rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-5">
        <h3 className="kicker mb-3">{t('detail.reminders')}</h3>
        {reminders.length === 0 && (
          <p className="text-body-md text-light-on-surface-variant">
            {t('detail.no_reminders')}
          </p>
        )}
        <ul className="mt-3 overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
          {reminders.map((r, i) => (
            <li
              key={i}
              className="flex flex-wrap justify-between gap-2 border-b border-light-outline-variant/70 px-4 py-3 text-body-md last:border-0"
            >
              <span className="leading-snug">{r.message}</span>
              {r.due_date && (
                <span className="font-mono text-mono-sm text-light-primary">{r.due_date}</span>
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
