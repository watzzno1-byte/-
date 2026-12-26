import { formatGameClock } from '../game/economy';
import type { GameHudSnapshot } from '../game/types';

interface PauseModalProps {
  hud: GameHudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onSave: () => void;
}

export function PauseModal({ hud, onResume, onRestart, onSave }: PauseModalProps) {
  const discovered3 = ['sahafa', 'deim', 'hilla'].filter((id) =>
    hud.stats.discoveredDistricts.includes(id as 'sahafa' | 'deim' | 'hilla'),
  ).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-4">
      <div className="hud-panel-light rounded-2xl w-full max-w-sm p-6 flex flex-col gap-5 text-center">
        <div>
          <h2 className="text-2xl font-extrabold text-[#fff4d8]">إيقاف مؤقت</h2>
          <p className="text-xs text-[#cbb89a] mt-1">
            {hud.district.nameAr} · {formatGameClock(hud.minutesOfDay)}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-white/5 p-2.5">
            <div className="text-[11px] text-[#cbb89a]">الرصيد</div>
            <div className="text-sm font-extrabold font-mono-num text-[#f5c967]">
              {hud.stats.money.toLocaleString('en-US')}
            </div>
          </div>
          <div className="rounded-xl bg-white/5 p-2.5">
            <div className="text-[11px] text-[#cbb89a]">الأحياء</div>
            <div className="text-sm font-extrabold font-mono-num text-[#f7ebd2]">
              {discovered3}/3
            </div>
          </div>
          <div className="rounded-xl bg-white/5 p-2.5">
            <div className="text-[11px] text-[#cbb89a]">الأهداف</div>
            <div className="text-sm font-extrabold font-mono-num text-[#74c989]">
              {hud.stats.goalsScored}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-xl bg-[#d49a45] hover:bg-[#e3aa55] text-[#1c140d] font-bold text-sm cursor-pointer"
          >
            استمرار
          </button>
          <button
            type="button"
            onClick={onSave}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#f7ebd2] font-bold text-sm cursor-pointer"
          >
            حفظ التقدم
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 rounded-xl bg-[#5c2c24] hover:bg-[#75392e] text-[#ffdcd5] font-bold text-sm cursor-pointer"
          >
            إعادة من البداية
          </button>
        </div>
      </div>
    </div>
  );
}
