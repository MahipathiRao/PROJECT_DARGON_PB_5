// Panoramic language disc: the language pills sit on the rim of a champagne half-disc
// with an etched Parliament drawing inside. The arrows (or a pill tap) rotate the pills.
import { useEffect, useState } from 'react';
import { LANGUAGES } from '../i18n.js';
import { CaretDownIcon, RotateLeftIcon, RotateRightIcon } from './Icons.jsx';
import TiltImage from './TiltImage.jsx';

const SPREAD = { desktop: 300, mobile: 112 };
const CENTER_Y = { desktop: 20, mobile: 16 };
const DROP_Y = { desktop: 44, mobile: 30 };

export default function LanguageDisc({ language, onLanguage, t }) {
  const [desktop, setDesktop] = useState(true);

  useEffect(() => {
    function onResize() {
      setDesktop(window.innerWidth >= 768);
    }
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const count = LANGUAGES.length;
  const activeIndex = Math.max(
    0,
    LANGUAGES.findIndex((l) => l.value === language)
  );
  const centerSlot = Math.floor(count / 2);
  const view = desktop ? 'desktop' : 'mobile';

  function select(index) {
    const next = ((index % count) + count) % count;
    onLanguage(LANGUAGES[next].value);
  }

  function position(index) {
    const slot = (((index - activeIndex + centerSlot) % count) + count) % count;
    const offset = slot - centerSlot;
    const x = offset * SPREAD[view];
    const y = CENTER_Y[view] + Math.abs(offset) * DROP_Y[view];
    return x === 0 ? `translate(-50%, ${y}px)` : `translate(calc(-50% + ${x}px), ${y}px)`;
  }

  return (
    <section
      aria-label={t('start.choose_language')}
      className="enter-3d relative flex h-[320px] w-full justify-center overflow-hidden md:h-[380px]"
    >
      {/* Caret that points at the selected language. */}
      <div className="pointer-events-none absolute left-1/2 top-1 z-30 -translate-x-1/2">
        <CaretDownIcon className="disc-caret h-6 w-6 text-light-primary" />
      </div>

      <button
        type="button"
        onClick={() => select(activeIndex - 1)}
        aria-label={t('start.prev_language')}
        className="absolute left-4 top-4 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-primary shadow-sm transition-colors hover:bg-primary-tint md:left-12 md:top-20"
      >
        <RotateLeftIcon className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => select(activeIndex + 1)}
        aria-label={t('start.next_language')}
        className="absolute right-4 top-4 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-primary shadow-sm transition-colors hover:bg-primary-tint md:right-12 md:top-20"
      >
        <RotateRightIcon className="h-5 w-5" />
      </button>

      {/* The champagne disc. */}
      <div
        role="radiogroup"
        aria-label={t('start.choose_language')}
        className="outer-champagne-disc absolute left-1/2 top-7 h-[1000px] w-[1000px] -translate-x-1/2 select-none overflow-hidden rounded-full border-2 md:h-[2200px] md:w-[2200px]"
      >
        {LANGUAGES.map((l, i) => {
          const active = i === activeIndex;
          return (
            <button
              key={l.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => select(i)}
              style={{ transform: position(i) }}
              className={`absolute left-1/2 top-0 z-30 rounded-full text-label-lg transition-transform duration-200 ease-out ${
                active
                  ? 'bg-light-primary px-5 py-2 text-light-on-primary shadow-md'
                  : 'border border-light-outline-variant bg-light-surface-container-lowest px-4 py-1.5 text-light-on-surface shadow-sm hover:bg-primary-tint hover:text-on-primary-tint'
              }`}
            >
              {l.label}
            </button>
          );
        })}

      {/* Inner arch with the Parliament etching */}
        <div className="inner-arch-border outer-champagne-disc absolute inset-[68px] overflow-hidden rounded-full border md:inset-[88px]">
          <div
            className="flex h-[240px] w-full items-center justify-center overflow-hidden md:h-[310px]"
            style={{ transform: 'scale(0.83) translateY(-20px)' }}
          >
            <TiltImage
              src={`${import.meta.env.BASE_URL}images/parliament-etching.jpg`}
              className="flex h-full w-full items-center justify-center"
              frameClassName="flex h-full w-full items-center justify-center"
              imgClassName="pointer-events-none h-full w-full select-none object-cover object-center mix-blend-multiply opacity-65 grayscale contrast-110"
              maxTilt={3}
              scale={1.0}
            />
          </div>
        </div>
      </div>
    </section>
  );
}