// Page footer with the free-service and privacy notice.
export default function Footer({ t }) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-light-outline-variant py-5">
      <p className="max-w-xl text-body-sm leading-relaxed text-light-on-surface-variant">
        {t ? t('footer') : 'Free service. Never share Aadhaar, PAN, bank account or OTP numbers here.'}
      </p>
      <p className="text-label-sm font-semibold uppercase tracking-[0.16em] text-light-primary">
        Claim What&rsquo;s Yours
      </p>
    </footer>
  );
}
