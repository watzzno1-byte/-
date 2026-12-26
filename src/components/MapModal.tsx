import { useState } from 'react';
import { Navigation, X } from 'lucide-react';
import { DISTRICT_LIST, LANDMARKS, ROAD_NODES, ROAD_SEGMENTS, WORLD_HALF, getRoadNode } from '../game/geography';
import type { DistrictId, LandmarkDef, MinimapSnapshot } from '../game/types';

interface MapModalProps {
  minimap: MinimapSnapshot | null;
  discoveredDistricts: DistrictId[];
  onClose: () => void;
  onSetWaypoint: (x: number, z: number, labelAr: string) => void;
  onFastTravel: (districtId: DistrictId) => void;
}

const VIEW_SIZE = 540;
const toSvg = (v: number) => ((v + WORLD_HALF) / (WORLD_HALF * 2)) * VIEW_SIZE;

export function MapModal({
  minimap,
  discoveredDistricts,
  onClose,
  onSetWaypoint,
  onFastTravel,
}: MapModalProps) {
  const [selected, setSelected] = useState<LandmarkDef | null>(LANDMARKS[3]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
      <div className="hud-panel-light rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e5be7a]/20">
          <div>
            <h2 className="text-lg font-extrabold text-[#fff4d8]">خريطة الخرطوم — الصحافة، الديم، والحلة الجديدة</h2>
            <p className="text-xs text-[#cbb89a]">
              شبكة طرق متصلة · اضغط على أي معلم لتحديد المسار أو الانتقال السريع
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الخريطة"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#f7f1e3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-0 flex-1 overflow-hidden">
          {/* Interactive SVG Geographic Map */}
          <div className="p-4 flex items-center justify-center bg-[#1e1812] overflow-auto">
            <svg
              viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
              className="w-full max-w-[490px] h-auto rounded-xl border border-[#e5be7a]/25 bg-[#2a221a]"
            >
              {/* Soft district zones */}
              {DISTRICT_LIST.map((d) => {
                const x1 = toSvg(d.bounds.minX);
                const y1 = toSvg(d.bounds.minZ);
                const w = toSvg(d.bounds.maxX) - x1;
                const h = toSvg(d.bounds.maxZ) - y1;
                const labelPos =
                  d.id === 'sahafa'
                    ? { x: x1 + w - 76, y: y1 + h - 18 }
                    : d.id === 'bashdar'
                      ? { x: x1 + w * 0.5, y: y1 + 14 }
                      : d.id === 'hilla'
                        ? { x: x1 + 66, y: y1 + 22 }
                        : { x: x1 + w - 72, y: y1 + 24 };
                return (
                  <g key={d.id}>
                    <rect
                      x={x1}
                      y={y1}
                      width={w}
                      height={h}
                      fill={d.color}
                      fillOpacity={0.11}
                      stroke={d.color}
                      strokeOpacity={0.34}
                      strokeDasharray="6 4"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      direction="ltr"
                      textAnchor="middle"
                      fill={d.color}
                      fontSize="13"
                      fontWeight="800"
                      fontFamily="Cairo, sans-serif"
                      stroke="#1b140e"
                      strokeWidth="4"
                      paintOrder="stroke fill"
                    >
                      {d.shortNameAr}
                    </text>
                  </g>
                );
              })}

              {/* Connected road network */}
              {ROAD_SEGMENTS.map((seg) => {
                const a = getRoadNode(seg.from);
                const b = getRoadNode(seg.to);
                if (!a || !b) return null;
                return (
                  <line
                    key={seg.id}
                    x1={toSvg(a.x)}
                    y1={toSvg(a.z)}
                    x2={toSvg(b.x)}
                    y2={toSvg(b.z)}
                    stroke={seg.verification === 'verified' ? '#e6c88a' : seg.surface === 'asphalt' ? '#8c8377' : '#806345'}
                    strokeWidth={Math.max(4, seg.width * 0.65)}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Road junction nodes */}
              {ROAD_NODES.map((n) => (
                <circle
                  key={n.id}
                  cx={toSvg(n.x)}
                  cy={toSvg(n.z)}
                  r={n.verification === 'verified' ? 4 : 2.5}
                  fill="#241c15"
                  stroke="#e5be7a"
                  strokeWidth={1.2}
                />
              ))}

              {/* Landmarks */}
              {LANDMARKS.map((lm) => {
                const isSel = selected?.id === lm.id;
                const fill =
                  lm.kind === 'home'
                    ? '#6cc47f'
                    : lm.kind === 'mosque'
                      ? '#f2d57c'
                      : lm.kind === 'junction'
                        ? '#e3774f'
                        : '#67b4d4';
                return (
                  <g
                    key={lm.id}
                    className="cursor-pointer"
                    onClick={() => setSelected(lm)}
                  >
                    <circle
                      cx={toSvg(lm.x)}
                      cy={toSvg(lm.z)}
                      r={isSel ? 11 : 7.5}
                      fill={fill}
                      stroke={isSel ? '#ffffff' : '#1b140e'}
                      strokeWidth={isSel ? 3 : 2}
                    />
                  </g>
                );
              })}

              {/* Player live position */}
              {minimap && (
                <g transform={`translate(${toSvg(minimap.playerX)}, ${toSvg(minimap.playerZ)})`}>
                  <circle r="8" fill="#ffffff" fillOpacity={0.22} />
                  <circle r="4.5" fill="#ffffff" stroke="#1b140e" strokeWidth={1.5} />
                </g>
              )}

              {/* Compass indicator */}
              <text x={VIEW_SIZE - 26} y={28} fill="#f2e2c4" fontSize="13" fontWeight="700" textAnchor="middle">
                شمال ↑
              </text>
            </svg>
          </div>

          {/* Side Details & Fast Travel Panel */}
          <div className="p-4 flex flex-col gap-4 border-r border-[#e5be7a]/20 overflow-y-auto hud-scroll">
            {selected && (
              <div className="flex flex-col gap-2 pb-3 border-b border-white/10">
                <span className="text-[11px] font-semibold text-[#e5be7a]">
                  {selected.verification === 'verified' ? 'موقع موثّق جغرافياً' : 'موقع تقريبي (مخطط الحي)'}
                </span>
                <h3 className="text-base font-bold text-[#fff4d8]">{selected.nameAr}</h3>
                <p className="text-xs text-[#cbb89a] leading-relaxed">{selected.descriptionAr}</p>
                <button
                  type="button"
                  onClick={() => {
                    onSetWaypoint(selected.x, selected.z, selected.nameAr);
                    onClose();
                  }}
                  className="mt-1 py-2 px-3 rounded-lg bg-[#d49a45] hover:bg-[#e3aa55] text-[#1c140d] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>تحديد المسار إلى هنا</span>
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-bold text-[#e5be7a]">الانتقال السريع بين الأحياء</h4>
              {DISTRICT_LIST.map((d) => {
                const visited = discoveredDistricts.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      onFastTravel(d.id);
                      onClose();
                    }}
                    className="text-right rounded-lg bg-white/5 hover:bg-white/12 px-3 py-2 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#f7ebd2]">{d.shortNameAr}</div>
                      <div className="text-[10px] text-[#cbb89a]">{visited ? 'تمت الزيارة' : 'لم يُستكشف بعد'}</div>
                    </div>
                    <span className="text-[11px] text-[#e5be7a]">انتقال</span>
                  </button>
                );
              })}
            </div>

            <div className="text-[11px] text-[#b8a58a] leading-relaxed pt-2 border-t border-white/10">
              مفتاح الخريطة: الخطوط الذهبية شوارع رئيسية موثقة (الصحافة زلط، باشدار، شارع الحرية، محمد نجيب). الأزقة الداخلية تقريبية بقياس مصغّر للعب السلس.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
