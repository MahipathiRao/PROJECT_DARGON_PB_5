// Dismissable error banner; renders nothing when there is no message.
export default function ErrorBanner({ message, onClose }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="mt-7 flex items-start justify-between gap-4 border-l-2 border-red-800 bg-stone-100 px-4 py-3"
    >
      <span className="font-semibold text-stone-900">{message}</span>
      <button type="button" onClick={onClose} className="btn-link whitespace-nowrap">
        Close
      </button>
    </div>
  );
}
