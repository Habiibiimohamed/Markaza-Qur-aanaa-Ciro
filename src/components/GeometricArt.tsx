import React from 'react';

export const CENTER_LOGO_URL = '/assets/aistudio/loog_6003b99d.jpg';

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <img
    src={CENTER_LOGO_URL}
    alt="Al-Furqan Quran Memorization Center - Chiro, Ethiopia"
    className={`${className} rounded-full object-cover ring-1 ring-[#C8A44D]/70 bg-white`}
  />
);

export const HeroCalligraphyPanel: React.FC = () => (
  <div className="relative h-full min-h-[340px] lg:min-h-[430px] rounded-2xl border border-[#C8A44D]/35 bg-[#071A33]/80 p-8 flex flex-col items-center justify-center text-center overflow-hidden">
    {/* Architectural Islamic pointed arch linework */}
    <svg
      viewBox="0 0 400 440"
      className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <path
        d="M40 420V210C40 120 120 70 200 28C280 70 360 120 360 210V420"
        stroke="#C8A44D"
        strokeWidth="1.2"
        fill="none"
      />
      <path
        d="M64 420V215C64 138 132 94 200 58C268 94 336 138 336 215V420"
        stroke="#C8A44D"
        strokeWidth="0.9"
        strokeDasharray="4 4"
        fill="none"
      />
      <circle cx="200" cy="220" r="118" stroke="#C8A44D" strokeWidth="0.8" fill="none" />
      <rect
        x="116"
        y="136"
        width="168"
        height="168"
        transform="rotate(45 200 220)"
        stroke="#C8A44D"
        strokeWidth="0.8"
        fill="none"
      />
    </svg>

    <div className="relative z-10 max-w-sm space-y-6">
      <p
        dir="rtl"
        lang="ar"
        className="font-arabic text-xl sm:text-2xl text-[#E5C97B] leading-relaxed"
      >
        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
      </p>

      <div className="h-px w-24 mx-auto bg-gradient-to-r from-transparent via-[#C8A44D] to-transparent" />

      <p
        dir="rtl"
        lang="ar"
        className="font-arabic text-3xl sm:text-4xl font-semibold text-white leading-[1.8]"
      >
        اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ
      </p>

      <div className="h-px w-24 mx-auto bg-gradient-to-r from-transparent via-[#C8A44D]/70 to-transparent" />

      <p className="text-sm text-blue-100/90 leading-relaxed">
        “Maqaa Rabbii kee kan uumeetiin dubbisi.”
        <span className="block mt-1 text-xs text-[#E5C97B]">Surah Al-‘Alaq 96:1</span>
      </p>
    </div>
  </div>
);

export const EditorialTileArt: React.FC<{
  arabic: string;
  label?: string;
  variant?: 'emerald' | 'deep' | 'gold-tint';
  className?: string;
}> = ({ arabic, label, variant = 'emerald', className = 'aspect-[16/9]' }) => {
  const bgClass =
    variant === 'deep'
      ? 'bg-[#071A33] text-[#E5C97B]'
      : variant === 'gold-tint'
        ? 'bg-[#F8F2E2] text-[#0B2545]'
        : 'bg-[#0B2545] text-white';

  const strokeColor = variant === 'gold-tint' ? '#C8A44D' : '#C8A44D';

  return (
    <div
      className={`relative w-full ${className} ${bgClass} rounded-lg overflow-hidden flex flex-col items-center justify-center p-5 text-center`}
    >
      <svg
        viewBox="0 0 240 140"
        className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path
          d="M120 12l22 50 54 8-54 8-22 50-22-50-54-8 54-8z"
          stroke={strokeColor}
          strokeWidth="1"
          fill="none"
        />
        <circle cx="120" cy="70" r="46" stroke={strokeColor} strokeWidth="0.8" fill="none" />
      </svg>
      <span
        dir="rtl"
        lang="ar"
        className="relative z-10 font-arabic text-2xl sm:text-3xl font-medium leading-relaxed"
      >
        {arabic}
      </span>
      {label && (
        <span
          className={`relative z-10 mt-2 text-xs tracking-wide ${
            variant === 'gold-tint' ? 'text-[#6B7280]' : 'text-blue-100/80'
          }`}
        >
          {label}
        </span>
      )}
    </div>
  );
};
