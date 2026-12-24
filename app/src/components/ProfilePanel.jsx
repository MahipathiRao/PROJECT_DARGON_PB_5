// Profile panel: shows the detected profile as a list, lets the user edit fields, and answers follow-up questions.
import { useState } from 'react';
import { answers } from '../api.js';
import { fieldLabel, optionLabel } from '../i18n.js';

// Option values must match the backend's CHOICE_FIELDS exactly (engine/match.py).
const CHOICE = {
  state: ['Andhra Pradesh'],
  category: ['SC', 'ST', 'BC', 'OC', 'EWS', 'MINORITY'],
  education_level: ['primary', 'secondary', 'intermediate', 'graduate', 'postgraduate'],
  occupation: [
    'student',
    'farmer',
    'daily_wage',
    'auto_driver',
    'self_employed',
    'salaried',
    'unemployed',
    'homemaker',
    'retired',
    'other',
  ],
  gender: ['female', 'male', 'other'],
};

const FIELDS = [
  { key: 'state', kind: 'choice' },
  { key: 'category', kind: 'choice' },
  { key: 'annual_family_income', kind: 'number' },
  { key: 'education_level', kind: 'choice' },
  { key: 'occupation', kind: 'choice' },
  { key: 'age', kind: 'number' },
  { key: 'land_acres', kind: 'number' },
  { key: 'has_bank_account', kind: 'bool' },
  { key: 'has_ration_card', kind: 'bool' },
  { key: 'has_disability', kind: 'bool' },
];

function displayValue(field, value, language, t) {
  if (value === null || value === undefined || value === '') return t('profile.unknown');
  if (field.kind === 'bool') return value ? t('common.yes') : t('common.no');
  if (field.kind === 'choice') return optionLabel(language, value);
  return String(value);
}

function parseValue(kind, raw) {
  if (kind === 'number') return raw === '' ? null : Number(raw);
  if (kind === 'bool') return raw === 'yes';
  return raw;
}

function choicesFor(field, options) {
  return options && options.length ? options : CHOICE[field] || [];
}

function FieldInput({ kind, value, options, onChange, id, language, t }) {
  const common = 'field';
  if (kind === 'number') {
    return (
      <input
        id={id}
        type="number"
        className={common}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  if (kind === 'bool') {
    return (
      <select
        id={id}
        className={common}
        value={value === true ? 'yes' : value === false ? 'no' : ''}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{t('common.select')}</option>
        <option value="yes">{t('common.yes')}</option>
        <option value="no">{t('common.no')}</option>
      </select>
    );
  }
  return (
    <select id={id} className={common} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t('common.select')}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {optionLabel(language, o)}
        </option>
      ))}
    </select>
  );
}

export default function ProfilePanel({
  profile,
  questions = [],
  warnings = [],
  language,
  onUpdate,
  onError,
  t,
}) {
  const [edited, setEdited] = useState({});
  const [collected, setCollected] = useState({});
  const [busy, setBusy] = useState(false);

  async function submit(payload) {
    setBusy(true);
    try {
      const res = await answers(profile, payload, language);
      onUpdate(res);
      setEdited({});
      setCollected({});
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const p = profile || {};

  return (
    <section className="space-y-8">
      <div>
        <div className="mb-6 flex items-center gap-3">
          <span className="font-mono text-label-md font-medium text-light-primary">02</span>
          <h2 className="font-headline text-headline-lg-mobile font-semibold leading-tight text-light-on-surface md:text-headline-lg">
            {t('profile.title')}
          </h2>
        </div>

        <dl className="grid grid-cols-1 gap-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map((f) => (
            <div
              key={f.key}
              className="flex items-baseline justify-between gap-3 border-b border-light-outline-variant/70 pb-2"
            >
              <dt className="kicker">{fieldLabel(language, f.key)}</dt>
              <dd className="text-right text-body-md font-medium leading-snug text-light-on-surface">
                {displayValue(f, p[f.key], language, t)}
              </dd>
            </div>
          ))}
        </dl>

        <h3 className="kicker mt-8 mb-4">{t('profile.correct')}</h3>
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <label htmlFor={`edit-${f.key}`} className="kicker mb-1 block">
                {fieldLabel(language, f.key)}
              </label>
              <FieldInput
                id={`edit-${f.key}`}
                kind={f.kind}
                value={f.key in edited ? edited[f.key] : p[f.key]}
                options={choicesFor(f.key, null)}
                language={language}
                t={t}
                onChange={(raw) => setEdited({ ...edited, [f.key]: parseValue(f.kind, raw) })}
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          className="btn-primary mt-7"
          disabled={busy || Object.keys(edited).length === 0}
          onClick={() => submit(edited)}
        >
          {t('profile.update')}
        </button>
      </div>

      {warnings.length > 0 && (
        <div className="warning-strip">
          <div>
            <h3 className="text-label-sm font-semibold uppercase tracking-[0.14em] text-[#7A2A22]">
              {t('profile.note')}
            </h3>
            <ul className="mt-2 list-disc pl-5 leading-snug">
              {warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {questions.length > 0 && (
        <div className="lift-3d rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-5">
          <div className="mb-5 flex items-center gap-3">
            <span className="font-mono text-label-md font-medium text-light-primary">03</span>
            <h2 className="font-headline text-title-lg font-semibold leading-tight text-light-on-surface">
              {t('profile.questions')}
            </h2>
          </div>
          <div className="space-y-5">
            {questions.map((q) => (
              <div
                key={q.field}
                className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end sm:gap-6"
              >
                <div>
                  <p className="mb-2 text-body-md leading-snug text-light-on-surface">
                    {q.question}
                  </p>
                  {q.kind !== 'bool' && (
                    <FieldInput
                      id={`q-${q.field}`}
                      kind={q.kind}
                      value={collected[q.field]}
                      options={choicesFor(q.field, q.options)}
                      language={language}
                      t={t}
                      onChange={(raw) =>
                        setCollected({ ...collected, [q.field]: parseValue(q.kind, raw) })
                      }
                    />
                  )}
                </div>
                {q.kind === 'bool' && (
                  <div className="flex gap-3">
                    {[
                      { v: true, l: t('common.yes') },
                      { v: false, l: t('common.no') },
                    ].map((o) => (
                      <button
                        key={o.l}
                        type="button"
                        aria-pressed={collected[q.field] === o.v}
                        className={
                          collected[q.field] === o.v ? 'pill-active' : 'pill'
                        }
                        onClick={() => setCollected({ ...collected, [q.field]: o.v })}
                      >
                        {o.l}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn-primary mt-7"
            disabled={busy || Object.keys(collected).length === 0}
            onClick={() => submit(collected)}
          >
            {t('profile.update')}
          </button>
        </div>
      )}
    </section>
  );
}
