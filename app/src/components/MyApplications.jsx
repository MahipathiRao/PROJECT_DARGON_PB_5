// Dashboard: lists every tracked application with its status, dates and reminders.
import { useEffect, useState } from 'react';
import { getScheme, getTracker, icsUrl } from '../api.js';

export default function MyApplications({ userId, onBack }) {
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
    <section className="space-y-4">
      <button
        type="button"
        className="min-h-[3rem] rounded border-2 border-slate-800 bg-white px-4 py-2 font-semibold"
        onClick={onBack}
      >
        Back
      </button>

      <div className="rounded-lg border-2 border-slate-800 bg-white p-5">
        <h2 className="mb-3 text-2xl font-bold">My applications</h2>

        {loading && <p>Loading your applications...</p>}

        {!loading && entries.length === 0 && (
          <p className="text-base text-slate-700">
            You have not saved an application yet. Open a scheme and press Save to track it here.
          </p>
        )}

        <ul className="space-y-3">
          {entries.map((entry) => (
            <li key={entry.scheme_id} className="rounded border-2 border-slate-700 p-4">
              <p className="font-bold">{names[entry.scheme_id] || entry.scheme_id}</p>
              <p>
                <strong>Status:</strong> {entry.status}
              </p>
              {entry.application_id && (
                <p>
                  <strong>Application ID:</strong> {entry.application_id}
                </p>
              )}
              {entry.applied_on && (
                <p>
                  <strong>Applied on:</strong> {entry.applied_on}
                </p>
              )}
              {entry.updated_at && (
                <p className="text-base text-slate-700">Last updated: {entry.updated_at}</p>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-lg border-2 border-slate-800 bg-white p-5">
        <h3 className="mb-2 text-lg font-semibold">Reminders</h3>
        {!loading && reminders.length === 0 && (
          <p className="text-base text-slate-700">No reminders yet.</p>
        )}
        <ul className="list-disc space-y-1 pl-6">
          {reminders.map((reminder, i) => (
            <li key={i}>
              {reminder.message} {reminder.due_date && <span>({reminder.due_date})</span>}
            </li>
          ))}
        </ul>
        <p className="mt-4">
          <a className="font-semibold text-blue-800 underline" href={icsUrl(userId)}>
            Download calendar reminder (.ics)
          </a>
        </p>
      </div>

      {error && (
        <p className="font-semibold text-red-700" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
