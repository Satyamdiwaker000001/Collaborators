import React, { useCallback, useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { apiClient } from '@/services/api/client';

type ChangeRequestType =
  | 'FULL_TEAM_CHANGE'
  | 'SINGLE_MEMBER_CHANGE'
  | 'MULTIPLE_MEMBERS_CHANGE'
  | 'TEAM_LEADER_ASSIGN';

interface TeamChangeRequestItem {
  id: string;
  teamId: string;
  teamName: string;
  requestType: ChangeRequestType;
  details: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote: string | null;
  createdAt: string;
}

const REQUEST_TYPE_OPTIONS: Array<{ value: ChangeRequestType; label: string }> = [
  { value: 'SINGLE_MEMBER_CHANGE', label: 'Single Member Change' },
  { value: 'MULTIPLE_MEMBERS_CHANGE', label: 'Multiple Members Change' },
  { value: 'FULL_TEAM_CHANGE', label: 'Full Team Change' },
  { value: 'TEAM_LEADER_ASSIGN', label: 'Assign / Change Team Leader' },
];

const REQUEST_TYPE_LABELS: Record<ChangeRequestType, string> = {
  FULL_TEAM_CHANGE: 'Full Team Change',
  SINGLE_MEMBER_CHANGE: 'Single Member Change',
  MULTIPLE_MEMBERS_CHANGE: 'Multiple Members Change',
  TEAM_LEADER_ASSIGN: 'Team Leader Assign',
};

export const TeamChangeRequestsPanel: React.FC<{
  teams: Array<{ id: string; name: string }>;
}> = ({ teams }) => {
  const [requests, setRequests] = useState<TeamChangeRequestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [teamId, setTeamId] = useState('');
  const [requestType, setRequestType] = useState<ChangeRequestType>('SINGLE_MEMBER_CHANGE');
  const [details, setDetails] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!teamId && teams.length > 0) {
      setTeamId(teams[0].id);
    }
  }, [teams, teamId]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/team-change-requests');
      setRequests(Array.isArray(res?.data) ? res.data : []);
    } catch {
      // Keep UI quiet on initial transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!teamId) {
      setErrorMsg('Please select one of your assigned teams.');
      return;
    }
    if (reason.trim().length < 5) {
      setErrorMsg('Please enter a short reason (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/team-change-requests', {
        teamId,
        requestType,
        details: details.trim(),
        reason: reason.trim(),
      });
      setDetails('');
      setReason('');
      setSuccessMsg('Request submitted to Admin.');
      await loadRequests();
    } catch (err: any) {
      setErrorMsg(err?.error?.message || err?.message || 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md shadow-xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Team Change Requests</h2>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Request full team, single/multiple member changes, or team leader assignment from Admin.
        </p>
      </div>

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Team
              </label>
              <select
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                disabled={teams.length === 0}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-[#111111] focus:outline-none"
              >
                {teams.length === 0 ? (
                  <option value="">No teams assigned</option>
                ) : (
                  teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Change Type
              </label>
              <select
                value={requestType}
                onChange={(e) => setRequestType(e.target.value as ChangeRequestType)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-[#111111] focus:outline-none"
              >
                {REQUEST_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Member / Leader Details
            </label>
            <input
              type="text"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g. Replace member name or propose new team leader"
              className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Reason
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this team change is needed…"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#111111] focus:outline-none"
            />
          </div>

          {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}
          {successMsg && <p className="text-xs text-emerald-700 font-medium">{successMsg}</p>}

          <button
            type="submit"
            disabled={submitting || teams.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#111111] px-4 text-xs font-semibold text-white hover:bg-[#1d4ed8] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {submitting ? 'Submitting…' : 'Send Request to Admin'}
          </button>
        </form>

        <div className="lg:col-span-6 space-y-2.5">
          <p className="text-xs font-semibold text-slate-700">
            Your Submitted Requests ({requests.length})
          </p>
          {loading ? (
            <p className="text-xs text-slate-500 py-4">Loading requests…</p>
          ) : requests.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              No team change requests submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 max-h-64 overflow-y-auto">
              {requests.map((req) => (
                <div key={req.id} className="p-3.5 space-y-1 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {req.teamName} · {REQUEST_TYPE_LABELS[req.requestType]}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        req.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : req.status === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  {req.details && <p className="text-[11px] text-slate-700">{req.details}</p>}
                  <p className="text-[11px] text-slate-500">{req.reason}</p>
                  {req.adminNote && (
                    <p className="text-[11px] text-[#111111] font-medium pt-0.5">
                      Admin: {req.adminNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
