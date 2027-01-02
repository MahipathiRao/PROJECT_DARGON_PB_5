// Dismissable error banner; renders nothing when there is no message.
import { CloseIcon, ShieldAlertIcon } from './Icons.jsx';

export default function ErrorBanner({ message, onClose, t }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="mb-5 flex items-start justify-between gap-4 rounded-lg border border-[#F3C9C4] bg-[#FBE7E3] px-5 py-4 shadow-[0_14px_30px_-24px_rgba(122,42,34,0.7)]"
    >
      <span className="flex items-start gap-2.5 font-semibold text-[#7A2A22]">
        <ShieldAlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </span>
      <button
        type="button"
        onClick={onClose}
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E7B5AF] bg-white/60 px-3 py-1 text-label-md text-[#7A2A22] transition-colors hover:bg-white"
      >
        <CloseIcon className="h-3.5 w-3.5" />
        {t ? t('common.close') : 'Close'}
      </button>
    </div>
  );
}
