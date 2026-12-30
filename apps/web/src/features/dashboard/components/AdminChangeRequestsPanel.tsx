import React, { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { apiClient } from '@/services/api/client';

type ChangeRequestType =
  | 'FULL_TEAM_CHANGE'
  | 'SINGLE_MEMBER_CHANGE'
  | 'MULTIPLE_MEMBERS_CHANGE'
  | 'TEAM_LEADER_ASSIGN';

interface AdminTeamChangeRequest {
  id: string;
  teamName: string;
  requestedByName: string;
  requestType: ChangeRequestType;
  details: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote: string | null;
  createdAt: string;
}

const REQUEST_TYPE_LABELS: Record<ChangeRequestType, string> = {
  FULL_TEAM_CHANGE: 'Full Team Change',
  SINGLE_MEMBER_CHANGE: 'Single Member Change',
  MULTIPLE_MEMBERS_CHANGE: 'Multiple Members Change',
  TEAM_LEADER_ASSIGN: 'Team Leader Assign',
};

export const AdminChangeRequestsPanel: React.FC = () => {
  const [requests, setRequests] = useState<AdminTeamChangeRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/team-change-requests');
      setRequests(Array.isArray(res?.data) ? res.data : []);
    } catch {
      // Ignore transient load error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleDecision = async (requestId: string, status: 'APPROVED' | 'REJECTED') => {
    setBusyId(requestId);
    try {
      await apiClient.patch(`/team-change-requests/${requestId}`, {
        status,
        adminNote: noteById[requestId]?.trim() || undefined,
      });
      await loadRequests();
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md shadow-xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Team Change Requests</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Escalations submitted by mentors for approval
          </p>
        </div>
        <span className="rounded-full bg-[#dbeafe] dark:bg-blue-500/15 px-2.5 py-0.5 text-xs font-bold text-[#2563eb] dark:text-blue-400 tabular-nums">
          {pendingCount} Pending
        </span>
      </div>

      {loading ? (
        <p className="p-5 text-xs text-slate-500">Loading mentor requests…</p>
      ) : requests.length === 0 ? (
        <p className="p-5 text-xs text-slate-500">No mentor team change requests yet.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {requests.map((req) => (
            <div key={req.id} className="p-5 space-y-2.5 hover:bg-slate-50/70 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    {req.teamName} · {REQUEST_TYPE_LABELS[req.requestType]}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Requested by {req.requestedByName} · {new Date(req.createdAt).toLocaleDateString()}
                  </p>
                </div>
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

              {req.details && <p className="text-xs text-slate-700">{req.details}</p>}
              <p className="text-xs text-slate-500">{req.reason}</p>

              {req.status === 'PENDING' ? (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={noteById[req.id] ?? ''}
                    onChange={(e) =>
                      setNoteById((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    placeholder="Optional admin note…"
                    className="flex-1 h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-[#2563eb] focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleDecision(req.id, 'APPROVED')}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#2563eb] px-3 text-xs font-semibold text-white hover:bg-[#1d4ed8] cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleDecision(req.id, 'REJECTED')}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              ) : (
                req.adminNote && (
                  <p className="text-[11px] font-medium text-[#2563eb]">
                    Admin note: {req.adminNote}
                  </p>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
