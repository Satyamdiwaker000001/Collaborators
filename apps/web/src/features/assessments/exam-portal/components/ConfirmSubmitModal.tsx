import React from 'react';
import { AlertTriangle, Send, X } from 'lucide-react';

interface ConfirmSubmitModalProps {
  open: boolean;
  totalQuestions: number;
  answeredCount: number;
  markedCount: number;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmSubmitModal: React.FC<ConfirmSubmitModalProps> = ({
  open,
  totalQuestions,
  answeredCount,
  markedCount,
  isSubmitting,
  onClose,
  onConfirm,
}) => {
  if (!open) return null;

  const unansweredCount = Math.max(0, totalQuestions - answeredCount);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900">Confirm Final Submission</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center mb-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
            <div className="text-lg font-black font-mono text-emerald-700">{answeredCount}</div>
            <div className="text-[10px] font-semibold text-emerald-600 uppercase">Answered</div>
          </div>
          <div className="bg-[#eef1eb] border border-[#dbe3dc] rounded-xl p-3">
            <div className="text-lg font-black font-mono text-[#234d39]">{markedCount}</div>
            <div className="text-[10px] font-semibold text-[#234d39] uppercase">Marked</div>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
            <div className="text-lg font-black font-mono text-amber-700">{unansweredCount}</div>
            <div className="text-[10px] font-semibold text-amber-600 uppercase">Unanswered</div>
          </div>
        </div>

        {unansweredCount > 0 && (
          <div className="mb-5 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              You still have <strong>{unansweredCount}</strong> unanswered question(s). Once submitted, answers cannot be edited.
            </span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            Return to Exam
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {isSubmitting ? 'Submitting...' : 'Confirm & Submit'}
          </button>
        </div>
      </div>
    </div>
  );
};
