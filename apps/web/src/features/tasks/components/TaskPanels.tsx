import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import {
  FileCheck,
  Send,
  AlertCircle,
  CheckCircle2,
  XCircle,
  HelpCircle,
} from 'lucide-react';

// =====================================================================
// 1. TaskSubmissionPanel
// =====================================================================
interface TaskSubmissionPanelProps {
  taskId: string;
  isSubmitting?: boolean;
  isResubmission?: boolean;
  onSubmit: (data: { content: string; artifactsUrl?: string }) => void;
}

export const TaskSubmissionPanel: React.FC<TaskSubmissionPanelProps> = ({
  isSubmitting = false,
  isResubmission = false,
  onSubmit,
}) => {
  const [content, setContent] = useState('');
  const [artifactsUrl, setArtifactsUrl] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = artifactsUrl.trim();
    if (!trimmedUrl) {
      setError('Please paste your Pull Request (PR) link.');
      return;
    }
    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setError('PR link must start with http:// or https://');
        return;
      }
    } catch {
      setError('Please enter a valid PR URL (e.g. https://github.com/org/repo/pull/12).');
      return;
    }
    if (!content.trim()) {
      setError('Please provide a short summary of your work.');
      return;
    }
    setError('');
    onSubmit({
      content: content.trim(),
      artifactsUrl: trimmedUrl,
    });
  };

  return (
    <div className="glass-surface rounded-2xl p-6 border border-[#e8e8e4] shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b border-[#e8e8e4]/60">
        <Send className="w-4 h-4 text-[#111111]" />
        <h3 className="text-sm font-bold text-slate-900">
          {isResubmission ? 'Resubmit PR Link for Review' : 'Submit PR Link for Review'}
        </h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 font-sans">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Input
          label="Pull Request (PR) Link"
          placeholder="https://github.com/org/repo/pull/123"
          value={artifactsUrl}
          onChange={(e) => setArtifactsUrl(e.target.value)}
          required
        />

        <Textarea
          label="Work Summary & Notes"
          placeholder="Briefly describe what you implemented and how to verify it..."
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
        />

        <div className="flex items-center justify-between pt-2">
          <p className="text-[11px] text-slate-500">
            Submitting sets status to <strong>SUBMITTED</strong> for mentor review.
          </p>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isSubmitting}
            className="clay-btn-primary px-4 py-2 text-xs font-bold"
          >
            {isSubmitting ? 'Submitting...' : isResubmission ? 'Resubmit PR' : 'Submit PR'}
          </Button>
        </div>
      </form>
    </div>
  );
};

// =====================================================================
// 2. TaskReviewPanel
// =====================================================================
interface TaskReviewPanelProps {
  taskId: string;
  submissionId: string;
  isReviewing?: boolean;
  onReview: (data: {
    submissionId: string;
    verdict: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED';
    feedback: string;
  }) => void;
}

export const TaskReviewPanel: React.FC<TaskReviewPanelProps> = ({
  submissionId,
  isReviewing = false,
  onReview,
}) => {
  const [feedback, setFeedback] = useState('');
  const [verdict, setVerdict] = useState<'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED'>('APPROVED');
  const [error, setError] = useState('');

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim()) {
      setError('Please provide feedback notes for the contributor.');
      return;
    }
    setError('');
    onReview({
      submissionId,
      verdict,
      feedback: feedback.trim(),
    });
  };

  return (
    <div className="glass-surface rounded-2xl p-6 border border-[#e8e8e4] shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b border-[#e8e8e4]/60">
        <FileCheck className="w-4 h-4 text-emerald-600" />
        <h3 className="text-sm font-bold text-slate-900">Review & Quality Evaluation</h3>
      </div>

      <form onSubmit={handleReview} className="space-y-4 font-sans">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 block">Review Verdict</label>
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setVerdict('APPROVED')}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                verdict === 'APPROVED'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-400 shadow-2xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Approve</span>
            </button>

            <button
              type="button"
              onClick={() => setVerdict('CHANGES_REQUESTED')}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                verdict === 'CHANGES_REQUESTED'
                  ? 'bg-amber-50 text-amber-700 border-amber-400 shadow-2xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Request Changes</span>
            </button>

            <button
              type="button"
              onClick={() => setVerdict('REJECTED')}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                verdict === 'REJECTED'
                  ? 'bg-rose-50 text-rose-700 border-rose-400 shadow-2xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Reject</span>
            </button>
          </div>
        </div>

        <Textarea
          label="Review Feedback & Evaluation Notes"
          placeholder="Code quality, architecture conformance, test coverage..."
          rows={3}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          required
        />

        <div className="flex items-center justify-between pt-2">
          <p className="text-[11px] text-slate-500">
            Approval advances task status to <strong>COMPLETED</strong>.
          </p>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isReviewing}
            className="clay-btn-primary px-4 py-2 text-xs font-bold"
          >
            {isReviewing ? 'Submitting Review...' : 'Submit Evaluation'}
          </Button>
        </div>
      </form>
    </div>
  );
};
