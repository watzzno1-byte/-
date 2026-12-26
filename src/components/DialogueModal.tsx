import { X } from 'lucide-react';
import type { DialogueNode, DialogueOption } from '../game/types';

interface DialogueModalProps {
  dialogue: DialogueNode;
  onChoose: (opt: DialogueOption) => void;
  onClose: () => void;
}

export function DialogueModal({ dialogue, onChoose, onClose }: DialogueModalProps) {
  return (
    <div className="fixed inset-x-0 bottom-5 z-30 flex justify-center px-4 pointer-events-none">
      <div className="hud-panel-light pointer-events-auto rounded-2xl w-full max-w-2xl p-5 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[#f5c967]">{dialogue.speakerAr}</h3>
            <p className="text-xs text-[#cbb89a]">{dialogue.roleAr}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الحوار"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#f7f1e3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm sm:text-base text-[#fff5e2] leading-relaxed">
          {dialogue.textAr}
        </p>

        <div className="flex flex-col gap-2">
          {dialogue.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onChoose(opt)}
              className="text-right rounded-xl px-4 py-2.5 text-sm font-semibold bg-[#2e241b] hover:bg-[#3d3023] border border-[#e5be7a]/30 text-[#f7ebd2] transition-colors cursor-pointer"
            >
              {opt.labelAr}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
