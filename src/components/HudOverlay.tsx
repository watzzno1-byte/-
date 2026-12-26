import { Cloud, CloudRain, Droplets, MapPin, Pause, Smartphone, Sun, Volume2, VolumeX, Wind, Zap } from 'lucide-react';
import { formatGameClock } from '../game/economy';
import { Minimap } from './Minimap';
import type { GameHudSnapshot, MinimapSnapshot } from '../game/types';

interface HudOverlayProps {
  hud: GameHudSnapshot;
  minimap: MinimapSnapshot | null;
  suppressPrompt?: boolean;
  onOpenMap: () => void;
  onOpenPhone: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onInteract: () => void;
}

function WeatherIcon({ weather }: { weather: GameHudSnapshot['weather'] }) {
  if (weather === 'rain') return <CloudRain className="w-4 h-4 text-[#8dc2e0]" />;
  if (weather === 'dusty') return <Wind className="w-4 h-4 text-[#dfb97a]" />;
  if (weather === 'cloudy') return <Cloud className="w-4 h-4 text-[#c8cfd4]" />;
  return <Sun className="w-4 h-4 text-[#f5c767]" />;
}

export function HudOverlay({
  hud,
  minimap,
  suppressPrompt = false,
  onOpenMap,
  onOpenPhone,
  onTogglePause,
  onToggleMute,
  onInteract,
}: HudOverlayProps) {
  const { stats, district } = hud;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Row: District + Money / Clock (Right in RTL) & Utility Buttons (Left in RTL) */}
      <div className="flex items-start justify-between gap-3">
        {/* Primary RTL cluster: Location, Time & Cash */}
        <div className="hud-panel rounded-xl px-4 py-2.5 flex items-center gap-4 pointer-events-auto">
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#f7ebd2]">
              <MapPin className="w-3.5 h-3.5 text-[#e5be7a]" />
              <span>{district.shortNameAr}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#cbb89a] tabular-nums">
              <WeatherIcon weather={hud.weather} />
              <span>{hud.timePhaseLabelAr}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#f2dfb8]">{formatGameClock(hud.minutesOfDay)}</span>
              <span aria-hidden="true">·</span>
              <span>يوم {hud.dayNumber}</span>
            </div>
          </div>

          <div className="h-8 w-px bg-[#e5be7a]/25" />

          <div className="flex flex-col items-end">
            <span className="text-[11px] text-[#cbb89a]">الرصيد</span>
            <span className="text-base sm:text-lg font-extrabold text-[#f5c967] font-mono-num leading-tight">
              {stats.money.toLocaleString('en-US')} <span className="text-xs font-sans font-semibold text-[#e8d5b0]">ج.س</span>
            </span>
          </div>
        </div>

        {/* Utility square icon buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPhone();
            }}
            aria-label="فتح الهاتف"
            title="الهاتف [Tab]"
            className="hud-panel w-10 h-10 rounded-lg flex items-center justify-center text-[#f4e4c2] hover:bg-[#382b1e] cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            title="الصوت [V]"
            className="hud-panel w-10 h-10 rounded-lg flex items-center justify-center text-[#f4e4c2] hover:bg-[#382b1e] cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4 text-[#d6806c]" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            aria-label="إيقاف مؤقت"
            title="إيقاف مؤقت [P]"
            className="hud-panel w-10 h-10 rounded-lg flex items-center justify-center text-[#f4e4c2] hover:bg-[#382b1e] cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transient center-top toast */}
      {hud.toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="hud-panel-light px-5 py-2 rounded-lg text-sm font-bold text-[#ffecc2]">
            {hud.toast.textAr}
          </div>
        </div>
      )}

      {/* Bottom Row: Minimap (Right in RTL), Context Prompt (Center), Vitality Bars (Left in RTL) */}
      <div className="flex items-end justify-between gap-3">
        {/* Minimap */}
        <div className="pointer-events-auto hidden sm:block">
          <Minimap data={minimap} onOpenFullMap={onOpenMap} />
        </div>

        {/* Center context interaction prompt */}
        <div className="flex-1 flex flex-col items-center gap-2 pb-1">
          {hud.prompt && !hud.activeDialogue && !suppressPrompt && (
            <button
              type="button"
              onClick={onInteract}
              className="hud-panel-light pointer-events-auto rounded-lg px-4 py-2 flex items-center gap-3 hover:bg-[#3d3024] cursor-pointer transition-transform active:scale-95"
            >
              <span className="w-7 h-7 rounded bg-[#d49a45] text-[#1c140d] font-mono-num font-bold text-sm flex items-center justify-center">
                {hud.prompt.keyHint}
              </span>
              <div className="flex flex-col items-start leading-tight">
                <span className="text-sm font-bold text-[#fff4d8]">{hud.prompt.labelAr}</span>
                {hud.prompt.subLabelAr && (
                  <span className="text-[11px] text-[#cbb89a]">{hud.prompt.subLabelAr}</span>
                )}
              </div>
            </button>
          )}
          {stats.inVehicle && (
            <div className="hud-panel px-3 py-1 rounded-md text-xs text-[#f5d482] tabular-nums">
              {stats.vehicleLabelAr} · <span className="font-mono-num">{stats.speedKmh}</span> كم/س · H بوري
            </div>
          )}
        </div>

        {/* Vitality & Progress Bars */}
        <div className="hud-panel rounded-xl px-3.5 py-2.5 flex flex-col gap-2 min-w-[148px] pointer-events-auto">
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-[#f2c15a] shrink-0" />
            <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#f2c15a] transition-all duration-200"
                style={{ width: `${stats.energy}%` }}
              />
            </div>
            <span className="text-[11px] font-mono-num text-[#f4e4c2] w-7 text-left">{stats.energy}</span>
          </div>
          <div className="flex items-center gap-2">
            <Droplets className="w-3.5 h-3.5 text-[#64b6db] shrink-0" />
            <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#64b6db] transition-all duration-200"
                style={{ width: `${stats.thirst}%` }}
              />
            </div>
            <span className="text-[11px] font-mono-num text-[#f4e4c2] w-7 text-left">{stats.thirst}</span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#cbb89a] pt-0.5 border-t border-white/10 tabular-nums">
            <span>المناطق</span>
            <span className="font-mono-num text-[#f4e4c2]">
              {['sahafa', 'deim', 'hilla'].filter((id) => stats.discoveredDistricts.includes(id as 'sahafa' | 'deim' | 'hilla')).length}/3
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
