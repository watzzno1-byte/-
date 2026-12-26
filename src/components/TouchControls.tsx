import { useRef, useState } from 'react';

interface TouchControlsProps {
  onMove: (x: number, y: number) => void;
  onSprint: (active: boolean) => void;
  onInteract: () => void;
  onOpenMap: () => void;
}

export function TouchControls({ onMove, onSprint, onInteract, onOpenMap }: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="fixed inset-x-0 bottom-4 z-20 flex sm:hidden items-end justify-between px-4 pointer-events-none">
      {/* Right-thumb virtual joystick */}
      <div
        ref={baseRef}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#1b140e]/70 border border-[#e5be7a]/40 touch-none"
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) updateFromClient(t.clientX, t.clientY);
        }}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (t) updateFromClient(t.clientX, t.clientY);
        }}
        onTouchEnd={resetStick}
        onTouchCancel={resetStick}
      >
        <div
          className="absolute w-12 h-12 rounded-full bg-[#d49a45]/90 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        />
      </div>

      {/* Left-thumb action buttons */}
      <div className="pointer-events-auto flex flex-col gap-2 items-start">
        <button
          type="button"
          onClick={onOpenMap}
          className="w-12 h-12 rounded-full hud-panel text-xs font-bold text-[#f7ebd2]"
        >
          خريطة
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            onTouchStart={() => onSprint(true)}
            onTouchEnd={() => onSprint(false)}
            onTouchCancel={() => onSprint(false)}
            className="w-14 h-14 rounded-full bg-[#3b3025]/90 border border-[#e5be7a]/35 text-xs font-bold text-[#f7ebd2]"
          >
            جري
          </button>
          <button
            type="button"
            onClick={onInteract}
            className="w-14 h-14 rounded-full bg-[#d49a45] text-[#1c140d] text-xs font-extrabold"
          >
            تفاعل
          </button>
        </div>
      </div>
    </div>
  );
}
