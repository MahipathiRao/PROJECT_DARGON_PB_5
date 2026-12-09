// Page footer with the free-service and privacy notice.
export default function Footer({ t }) {
  return (
    <footer className="mt-8 border-t-4 border-slate-900 py-4 text-center font-semibold">
      <p>{t ? t('footer') : 'Free service. Never share Aadhaar, PAN, bank account or OTP numbers here.'}</p>
    </footer>
  );
}
