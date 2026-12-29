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
    <section className="rounded-xl border border-[#dbe3dc] bg-white shadow-xs overflow-hidden">
      <div className="px-5 py-4 border-b border-[#e6ebe2] flex items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#234d39]">
            Mentor Escalations
          </p>
          <h3 className="font-display text-xl text-[#234d39]">Team Change Requests</h3>
        </div>
        <span className="font-mono text-[11px] font-semibold text-[#234d39] tabular-nums">
          {pendingCount} Pending
        </span>
      </div>

      {loading ? (
        <p className="p-5 text-xs text-[#526058]">Loading mentor requests…</p>
      ) : requests.length === 0 ? (
        <p className="p-5 text-xs text-[#526058]">No mentor team change requests yet.</p>
      ) : (
        <div className="divide-y divide-[#e6ebe2]">
          {requests.map((req) => (
            <div key={req.id} className="p-5 space-y-3 hover:bg-[#f6f8f6]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#234d39]">
                    {req.teamName} · {REQUEST_TYPE_LABELS[req.requestType]}
                  </p>
                  <p className="text-[11px] text-[#526058]">
                    Requested by {req.requestedByName} · {new Date(req.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase ${
                    req.status === 'APPROVED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : req.status === 'REJECTED'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {req.status}
                </span>
              </div>

              {req.details && <p className="text-xs text-[#334155]">{req.details}</p>}
              <p className="text-xs text-[#526058]">{req.reason}</p>

              {req.status === 'PENDING' ? (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={noteById[req.id] ?? ''}
                    onChange={(e) =>
                      setNoteById((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    placeholder="Optional admin note…"
                    className="flex-1 h-8 border border-[#dbe3dc] bg-[#f6f8f6] px-2.5 text-xs text-[#234d39] focus:border-[#234d39] focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleDecision(req.id, 'APPROVED')}
                      className="inline-flex h-8 items-center gap-1 bg-emerald-700 px-3 text-[11px] font-semibold text-white hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleDecision(req.id, 'REJECTED')}
                      className="inline-flex h-8 items-center gap-1 bg-rose-700 px-3 text-[11px] font-semibold text-white hover:bg-rose-800 cursor-pointer disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              ) : (
                req.adminNote && (
                  <p className="text-[11px] font-medium text-[#234d39]">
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
