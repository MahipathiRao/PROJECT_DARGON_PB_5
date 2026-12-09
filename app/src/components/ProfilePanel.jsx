// Profile panel: shows the detected profile as chips, lets the user edit fields, and answers follow-up questions.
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
  const common = 'w-full rounded border-2 border-slate-700 p-2';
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
    <section className="space-y-4">
      <div className="rounded-lg border-2 border-slate-800 bg-white p-5">
        <h2 className="mb-3 text-2xl font-bold">{t('profile.title')}</h2>
        <div className="mb-4 flex flex-wrap gap-2">
          {FIELDS.map((f) => (
            <span key={f.key} className="rounded-full border-2 border-slate-700 px-3 py-1 text-base">
              <strong>{fieldLabel(language, f.key)}:</strong>{' '}
              {displayValue(f, p[f.key], language, t)}
            </span>
          ))}
        </div>

        <h3 className="mb-2 text-lg font-semibold">{t('profile.correct')}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <label htmlFor={`edit-${f.key}`} className="block font-semibold">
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
          className="mt-4 min-h-[3rem] w-full rounded bg-blue-800 px-5 py-2 font-bold text-white disabled:opacity-50"
          disabled={busy || Object.keys(edited).length === 0}
          onClick={() => submit(edited)}
        >
          {t('profile.update')}
        </button>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-lg border-2 border-amber-600 bg-amber-50 p-4">
          <h3 className="mb-2 font-semibold">{t('profile.note')}</h3>
          <ul className="list-disc pl-6">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {questions.length > 0 && (
        <div className="rounded-lg border-2 border-slate-800 bg-white p-5">
          <h2 className="mb-3 text-2xl font-bold">{t('profile.questions')}</h2>
          <div className="space-y-4">
            {questions.map((q) => (
              <div key={q.field}>
                <p className="mb-2 font-semibold">{q.question}</p>
                {q.kind === 'bool' ? (
                  <div className="flex gap-2">
                    {[
                      { v: true, l: t('common.yes') },
                      { v: false, l: t('common.no') },
                    ].map((o) => (
                      <button
                        key={o.l}
                        type="button"
                        aria-pressed={collected[q.field] === o.v}
                        className={`min-h-[3rem] rounded border-2 px-5 py-2 font-bold ${
                          collected[q.field] === o.v
                            ? 'border-blue-800 bg-blue-800 text-white'
                            : 'border-slate-800 bg-white'
                        }`}
                        onClick={() => setCollected({ ...collected, [q.field]: o.v })}
                      >
                        {o.l}
                      </button>
                    ))}
                  </div>
                ) : (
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
            ))}
          </div>
          <button
            type="button"
            className="mt-4 min-h-[3rem] w-full rounded bg-blue-800 px-5 py-2 font-bold text-white disabled:opacity-50"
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
