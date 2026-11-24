import React, { useState } from 'react';
import {
  ShieldCheck,
  UserCheck,
  Search,
  Copy,
  Check,
} from 'lucide-react';
import type { RecruitmentDrive, ApplicationItem } from '../../types';
import { EmptyState } from '@/components/ui/EmptyState';

interface OnboardingSectionProps {
  drives: RecruitmentDrive[];
  selectedDriveId: string;
  applications: ApplicationItem[];
  isAdmin: boolean;
}

export const OnboardingSection: React.FC<OnboardingSectionProps> = ({
  selectedDriveId,
  applications,
}) => {
  const [search, setSearch] = useState('');
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const recruitedApps = applications.filter((app) => {
    const isSelected = app.status === 'SELECTED';
    const matchesDrive = !selectedDriveId || app.drive_id === selectedDriveId;
    return isSelected && matchesDrive;
  });

  const filtered = recruitedApps.filter((app) => {
    const cand = app.candidates;
    return (
      search.trim() === '' ||
      cand?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      cand?.email?.toLowerCase().includes(search.toLowerCase())
    );
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEmail(text);
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Onboarding Header */}
      <div className="glass-surface rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-50/40 via-white to-sky-50/40 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-700 text-white shadow-2xs">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-black text-slate-900 tracking-tight">
              Developer Onboarding & Internal Accounts
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Directory of recruited candidates provisioned as internal Developers with official credentials and synchronized with the Members directory.
          </p>
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search provisioned developers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:border-purple-600"
          />
        </div>
      </div>

      {/* Provisioned Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No provisioned developers yet"
          description="Candidates will appear here after final recruitment confirmation and account provisioning."
          icon={<UserCheck className="w-6 h-6 text-purple-700" />}
        />
      ) : (
        <div className="glass-surface rounded-2xl border border-purple-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-purple-50/50 border-b border-purple-200 text-purple-900 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Developer Profile</th>
                  <th className="py-3 px-4">Origin Candidate Email</th>
                  <th className="py-3 px-4">Official Organization Email</th>
                  <th className="py-3 px-4">Developer Code</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-right">Members Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((app) => {
                  const candidate = app.candidates;
                  const selection = (app as any).selections;
                  const prov = selection?.provisioning_records;
                  const officialEmail =
                    prov?.official_email ||
                    `${candidate?.full_name?.toLowerCase().replace(/[^a-z0-9]/g, '')}@collaborators.org`;
                  const devCode = prov?.developer_code || 'DEV-ACTIVE';

                  return (
                    <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-100 text-purple-700 font-black text-xs">
                            {candidate?.full_name?.charAt(0) || 'D'}
                          </div>
                          <div>
                            <div>{candidate?.full_name}</div>
                            <div className="text-[10px] text-slate-400 font-normal">
                              Recruited {new Date(app.updated_at).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                        {candidate?.email}
                      </td>

                      <td className="py-3 px-4 font-mono font-bold text-purple-800 text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <span>{officialEmail}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(officialEmail)}
                            className="text-slate-400 hover:text-slate-700"
                            title="Copy email"
                          >
                            {copiedEmail === officialEmail ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono font-bold text-slate-800">
                        {devCode}
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                          DEVELOPER
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          Active & Synchronized
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
