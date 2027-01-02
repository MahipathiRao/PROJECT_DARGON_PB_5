import React from 'react';

export default function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#FAF8F5]"
    >
      {/* 1. Continuous Full-Width Watercolor AP Landscape */}
      <img
        src={`${import.meta.env.BASE_URL}images/ap-bg1.png`}
        alt=""
        className="ap-bg-kenburns h-full w-full object-cover object-bottom opacity-95"
      />

      {/* 2. Soft Realistic River Water Ripple Effect */}
      <div
        className="absolute bottom-[4%] right-[0%] h-[52%] w-[72%] overflow-hidden"
        style={{
          maskImage:
            'radial-gradient(ellipse 68% 65% at 58% 62%, black 25%, transparent 82%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 68% 65% at 58% 62%, black 25%, transparent 82%)',
        }}
      >
        <svg
          className="ap-water-surface h-full w-full opacity-55"
          viewBox="0 0 1000 450"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="softWaterWash" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="50%" stopColor="#E0F2FE" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          <rect className="ap-ripple-band-1" x="0" y="90" width="1000" height="36" fill="url(#softWaterWash)" />
          <rect className="ap-ripple-band-2" x="0" y="190" width="1000" height="44" fill="url(#softWaterWash)" />
          <rect className="ap-ripple-band-3" x="0" y="300" width="1000" height="38" fill="url(#softWaterWash)" />
        </svg>

        <div className="ap-water-caustic" />
      </div>

      {/* 3. Soft Drifting Morning Mist over Left Araku Hills */}
      <div className="ap-mist absolute bottom-[26%] left-[-6%] h-[30%] w-[42%] rounded-full blur-[60px]" />

      {/* 4. Flying Birds across the Upper Sky */}
      <div className="bird-track bird-track-1">
        <svg className="bird-wing h-4 w-7" viewBox="0 0 40 24" fill="none">
          <path
            d="M2,14 Q11,3 20,12 Q29,3 38,14"
            stroke="#334155"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.55"
          />
        </svg>
      </div>
      <div className="bird-track bird-track-2">
        <svg className="bird-wing h-3.5 w-6" viewBox="0 0 40 24" fill="none">
          <path
            d="M2,14 Q11,3 20,12 Q29,3 38,14"
            stroke="#475569"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeOpacity="0.45"
          />
        </svg>
      </div>
      <div className="bird-track bird-track-3">
        <svg className="bird-wing h-5 w-8" viewBox="0 0 40 24" fill="none">
          <path
            d="M2,14 Q11,3 20,12 Q29,3 38,14"
            stroke="#1E293B"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.48"
          />
        </svg>
      </div>

      {/* 5. Soft Golden Sunlight Sparkles */}
      <span className="ap-sparkle" style={{ right: '14%', bottom: '28%', animationDelay: '0s' }} />
      <span className="ap-sparkle" style={{ right: '22%', bottom: '36%', animationDelay: '1.4s' }} />
      <span className="ap-sparkle" style={{ right: '8%', bottom: '20%', animationDelay: '2.6s' }} />
      <span className="ap-sparkle" style={{ right: '28%', bottom: '18%', animationDelay: '0.8s' }} />
      <span className="ap-sparkle" style={{ left: '16%', bottom: '34%', animationDelay: '2.1s' }} />

      {/* 6. Clean Bottom Gradient Fade for Footer Readability */}
      <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#FAF8F5] via-[#FAF8F5]/80 to-transparent" />
    </div>
  );
}