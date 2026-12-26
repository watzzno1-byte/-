import { useState } from 'react';
import { Check, CloudRain, Save, Shirt, SlidersHorizontal, Sun, Upload, Wind, X } from 'lucide-react';
import { NEIGHBORHOOD_NEWS, OUTFIT_PALETTES } from '../game/data';
import type { GameHudSnapshot, OutfitId, QualityPreset, WeatherId } from '../game/types';

interface PhoneModalProps {
  hud: GameHudSnapshot;
  onClose: () => void;
  onSetOutfit: (o: OutfitId) => void;
  onSetWeather: (w: WeatherId) => void;
  onSetTime: (hour: number) => void;
  onSetQuality: (q: QualityPreset) => void;
  onSave: () => void;
  onLoad: () => void;
  onOpenMap: () => void;
}

type PhoneTab = 'missions' | 'wardrobe' | 'world' | 'news';

export function PhoneModal({
  hud,
  onClose,
  onSetOutfit,
  onSetWeather,
  onSetTime,
  onSetQuality,
  onSave,
  onLoad,
  onOpenMap,
}: PhoneModalProps) {
  const [tab, setTab] = useState<PhoneTab>('missions');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
      <div className="hud-panel-light rounded-3xl w-full max-w-md max-h-[86vh] flex flex-col overflow-hidden border-2 border-[#e5be7a]/45">
        {/* Phone header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e5be7a]/20 bg-[#1a140f]">
          <div>
            <h2 className="text-base font-extrabold text-[#fff4d8]">هاتف الخرطوم</h2>
            <p className="text-[11px] text-[#cbb89a]">
              {hud.district.shortNameAr} · {hud.weatherLabelAr}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الهاتف"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#f7f1e3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="grid grid-cols-4 gap-1 p-2 bg-[#221a13] border-b border-white/10">
          {(
            [
              ['missions', 'المهام'],
              ['wardrobe', 'الملابس'],
              ['world', 'الإعدادات'],
              ['news', 'الحي'],
            ] as Array<[PhoneTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === id ? 'bg-[#d49a45] text-[#1c140d]' : 'text-[#e5d6bc] hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto hud-scroll flex-1 flex flex-col gap-3">
          {tab === 'missions' && (
            <>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl bg-white/5 p-2.5">
                  <div className="text-[11px] text-[#cbb89a]">الأهداف الكروية</div>
                  <div className="text-lg font-extrabold font-mono-num text-[#f5c967]">{hud.stats.goalsScored}</div>
                </div>
                <div className="rounded-xl bg-white/5 p-2.5">
                  <div className="text-[11px] text-[#cbb89a]">ورديات العمل</div>
                  <div className="text-lg font-extrabold font-mono-num text-[#74c989]">{hud.stats.completedJobs}</div>
                </div>
              </div>

              {hud.missions.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-3 border ${
                    m.completed ? 'bg-[#2a3b2c]/60 border-[#74c989]/40' : 'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#fff4d8]">{m.titleAr}</span>
                    {m.completed ? (
                      <Check className="w-4 h-4 text-[#74c989]" />
                    ) : (
                      <span className="text-xs font-mono-num text-[#f5c967]">
                        +{m.reward.toLocaleString('en-US')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#cbb89a] mt-1 leading-relaxed">{m.descriptionAr}</p>
                  <div className="text-[11px] text-[#e5be7a] mt-1.5 tabular-nums">
                    التقدم: {m.progress} / {m.target}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMap();
                }}
                className="w-full py-2.5 rounded-xl bg-[#34291f] hover:bg-[#443528] border border-[#e5be7a]/35 text-xs font-bold text-[#f7ebd2] cursor-pointer"
              >
                فتح الخريطة الكاملة
              </button>
            </>
          )}

          {tab === 'wardrobe' && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs text-[#cbb89a] mb-1">
                <Shirt className="w-4 h-4 text-[#e5be7a]" />
                <span>اختر ملابس الشخصية</span>
              </div>
              {(Object.keys(OUTFIT_PALETTES) as OutfitId[]).map((oId) => {
                const pal = OUTFIT_PALETTES[oId];
                const active = hud.stats.outfit === oId;
                return (
                  <button
                    key={oId}
                    type="button"
                    onClick={() => onSetOutfit(oId)}
                    className={`rounded-xl px-3.5 py-3 flex items-center justify-between border cursor-pointer ${
                      active
                        ? 'bg-[#3d3023] border-[#e5be7a]'
                        : 'bg-white/5 hover:bg-white/10 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-6 h-6 rounded-full border border-white/30"
                        style={{ backgroundColor: pal.top }}
                      />
                      <span className="text-sm font-bold text-[#f7ebd2]">{pal.labelAr}</span>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#e5be7a]" />}
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'world' && (
            <div className="flex flex-col gap-4">
              <div>
                <div className="text-xs font-bold text-[#e5be7a] mb-2">الوقت في الخرطوم</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    [8, 'الصباح'],
                    [13, 'الظهيرة'],
                    [16.5, 'العصر'],
                    [18.2, 'المغرب'],
                    [20, 'المساء'],
                    [23.5, 'الليل'],
                  ].map(([h, label]) => (
                    <button
                      key={String(h)}
                      type="button"
                      onClick={() => onSetTime(Number(h))}
                      className="py-2 rounded-lg bg-white/5 hover:bg-white/15 text-xs font-bold text-[#f7ebd2] cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-[#e5be7a] mb-2">الطقس</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSetWeather('clear')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      hud.weather === 'clear' ? 'bg-[#d49a45] text-[#1c140d]' : 'bg-white/5 text-[#f7ebd2]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" /> صافي
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetWeather('dusty')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      hud.weather === 'dusty' ? 'bg-[#d49a45] text-[#1c140d]' : 'bg-white/5 text-[#f7ebd2]'
                    }`}
                  >
                    <Wind className="w-3.5 h-3.5" /> غبار
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetWeather('cloudy')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      hud.weather === 'cloudy' ? 'bg-[#d49a45] text-[#1c140d]' : 'bg-white/5 text-[#f7ebd2]'
                    }`}
                  >
                    غائم
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetWeather('rain')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      hud.weather === 'rain' ? 'bg-[#d49a45] text-[#1c140d]' : 'bg-white/5 text-[#f7ebd2]'
                    }`}
                  >
                    <CloudRain className="w-3.5 h-3.5" /> أمطار
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#e5be7a] mb-2">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>جودة الرسومات</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['low', 'خفيفة'],
                      ['medium', 'متوسطة'],
                      ['high', 'عالية'],
                    ] as Array<[QualityPreset, string]>
                  ).map(([q, label]) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onSetQuality(q)}
                      className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        hud.quality === q ? 'bg-[#d49a45] text-[#1c140d]' : 'bg-white/5 text-[#f7ebd2]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={onSave}
                  className="py-2.5 rounded-xl bg-[#2f6e49] hover:bg-[#3a8559] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> حفظ التقدم
                </button>
                <button
                  type="button"
                  onClick={onLoad}
                  className="py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#f7ebd2] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> تحميل الحفظ
                </button>
              </div>
            </div>
          )}

          {tab === 'news' && (
            <div className="flex flex-col gap-3">
              {NEIGHBORHOOD_NEWS.map((item) => (
                <div key={item.id} className="rounded-xl bg-white/5 p-3 border border-white/10">
                  <h4 className="text-sm font-bold text-[#f5c967]">{item.titleAr}</h4>
                  <p className="text-xs text-[#cbb89a] mt-1 leading-relaxed">{item.bodyAr}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
