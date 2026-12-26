interface TitleScreenProps {
  onStart: () => void;
  hasSavedGame: boolean;
  onContinue: () => void;
}

export function TitleScreen({ onStart, hasSavedGame, onContinue }: TitleScreenProps) {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-12 pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(22,16,12,0.56) 0%, rgba(22,16,12,0.08) 44%, rgba(22,16,12,0.62) 100%)',
      }}
    >
      {/* Top calm negative space title lockup (explicit LTR SVG coords to avoid RTL anchor flip) */}
      <div className="flex flex-col items-start gap-2 max-w-xl">
        <div className="flex items-center gap-4">
          <svg
            viewBox="0 0 64 64"
            className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.6)]"
            aria-hidden="true"
          >
            {/* Stylized Khartoum mosque dome & minaret crest */}
            <circle cx="32" cy="32" r="29" fill="rgba(26,19,14,0.78)" stroke="#e5be7a" strokeWidth="2.5" />
            <path d="M16 46 H48" stroke="#e5be7a" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M22 46 V36 C22 28 38 28 38 36 V46 Z" fill="#e5be7a" />
            <path d="M40 46 V24 L43 16 L46 24 V46 Z" fill="#fff4d8" />
            <circle cx="43" cy="13" r="2" fill="#e5be7a" />
          </svg>
          <div className="flex flex-col items-start">
            <h1
              className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#fff7e6] hud-text-shadow leading-none"
              dir="ltr"
            >
              Sudan Life
            </h1>
            <p className="text-sm sm:text-base font-bold text-[#f2cb80] hud-text-shadow mt-1.5">
              حياة السودان · الصحافة زلط · الديم · الحلة الجديدة
            </p>
          </div>
        </div>
      </div>

      {/* Bottom primary start action + flat single-line control hint */}
      <div className="flex flex-col items-start gap-3.5 pointer-events-auto">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="px-9 py-3.5 text-lg font-bold rounded-lg bg-[#d49a45] hover:bg-[#e3aa55] active:scale-[0.98] text-[#1c140d] shadow-lg transition-all cursor-pointer"
          >
            ابدأ الحياة
          </button>
          {hasSavedGame && (
            <button
              type="button"
              onClick={onContinue}
              className="px-6 py-3.5 text-base font-bold rounded-lg bg-[#241c15]/92 hover:bg-[#31261c] border border-[#e5be7a]/45 text-[#f7f1e3] transition-colors cursor-pointer"
            >
              استكمال الحفظ
            </button>
          )}
        </div>

        <p className="text-xs sm:text-sm text-[#f4ead6]/95 hud-text-shadow pointer-events-none">
          WASD حركة · Shift جري · E تفاعل · M خريطة · Tab الهاتف · P إيقاف
        </p>
      </div>
    </div>
  );
}
