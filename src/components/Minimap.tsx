import { useEffect, useRef } from 'react';
import { LANDMARKS, ROAD_SEGMENTS, WORLD_HALF, getRoadNode } from '../game/geography';
import type { MinimapSnapshot } from '../game/types';

interface MinimapProps {
  data: MinimapSnapshot | null;
  onOpenFullMap: () => void;
}

export function Minimap({ data, onOpenFullMap }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 160;
    const half = size * 0.5;
    const scale = 1.15; // zoomed neighborhood radar

    ctx.clearRect(0, 0, size, size);

    // Warm Khartoum map base
    ctx.fillStyle = '#2a221a';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(half, half);

    const toScreenX = (wx: number) => (wx - data.playerX) * scale;
    const toScreenY = (wz: number) => (wz - data.playerZ) * scale;

    // Draw roads
    for (const seg of ROAD_SEGMENTS) {
      const a = getRoadNode(seg.from);
      const b = getRoadNode(seg.to);
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(toScreenX(a.x), toScreenY(a.z));
      ctx.lineTo(toScreenX(b.x), toScreenY(b.z));
      ctx.strokeStyle = seg.surface === 'asphalt' ? '#6c655c' : '#8a6b48';
      ctx.lineWidth = Math.max(2, seg.width * 0.38);
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Draw landmarks
    for (const lm of LANDMARKS) {
      const sx = toScreenX(lm.x);
      const sy = toScreenY(lm.z);
      if (Math.abs(sx) > half + 8 || Math.abs(sy) > half + 8) continue;
      ctx.fillStyle =
        lm.kind === 'home'
          ? '#6cc47f'
          : lm.kind === 'mosque'
            ? '#f0d78c'
            : lm.kind === 'junction'
              ? '#e07a52'
              : '#6bb4cf';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw moving vehicles
    ctx.fillStyle = '#f2c15a';
    for (const v of data.vehicles) {
      const sx = toScreenX(v.x);
      const sy = toScreenY(v.z);
      if (Math.abs(sx) > half || Math.abs(sy) > half) continue;
      ctx.fillRect(sx - 1.8, sy - 1.8, 3.6, 3.6);
    }

    // Draw waypoint marker
    if (data.waypoint) {
      const wx = toScreenX(data.waypoint.x);
      const wy = toScreenY(data.waypoint.z);
      const clampedX = Math.max(-half + 8, Math.min(half - 8, wx));
      const clampedY = Math.max(-half + 8, Math.min(half - 8, wy));
      ctx.strokeStyle = '#ffcb5c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw player directional arrow
    ctx.rotate(data.playerYaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.5, 5.5);
    ctx.lineTo(0, 3);
    ctx.lineTo(-4.5, 5.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Subtle world bounds frame
    ctx.strokeStyle = 'rgba(229, 190, 122, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    void WORLD_HALF;
  }, [data]);

  return (
    <button
      type="button"
      onClick={onOpenFullMap}
      aria-label="فتح خريطة الخرطوم"
      className="group relative rounded-xl overflow-hidden hud-panel p-1 cursor-pointer transition-transform hover:scale-[1.02]"
    >
      <canvas ref={canvasRef} width={160} height={160} className="block w-[132px] h-[132px] sm:w-[152px] sm:h-[152px] rounded-lg" />
      <span className="absolute bottom-2 inset-x-2 text-center text-[11px] font-bold text-[#f7ebd2] bg-[#1a140f]/85 rounded px-1.5 py-0.5">
        الخريطة [M]
      </span>
    </button>
  );
}
