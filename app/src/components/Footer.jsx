// Page footer with the free-service and privacy notice.
export default function Footer({ t }) {
  return (
    <footer className="mt-14 border-t-2 border-stone-900 pt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <p className="max-w-xl text-[0.8rem] uppercase leading-relaxed tracking-[0.14em] text-stone-500">
          {t ? t('footer') : 'Free service. Never share Aadhaar, PAN, bank account or OTP numbers here.'}
        </p>
        <p className="kicker">Claim What&rsquo;s Yours</p>
      </div>
    </footer>
  );
}
