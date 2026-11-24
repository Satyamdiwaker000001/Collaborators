import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from './authStore';
import { Shield, LogOut, CheckCircle2, UserCheck, KeyRound, Building2 } from 'lucide-react';

/**
 * Temporary Authenticated Confirmation Route.
 * Strictly verifies login success, session restoration, and role display.
 * As per Milestone 01 rules: Does NOT implement the Admin Dashboard.
 */
export const AuthVerifiedPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  if (!user) {
    return null;
  }

  const roleBadgeColors: Record<string, string> = {
    ADMIN: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30',
    MENTOR: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
    DEVELOPER: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
  };

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-gradient-to-tr from-brand-600/20 via-purple-600/20 to-cyan-500/20 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-lg z-10 space-y-6">
        <div className="bg-slate-900/80 backdrop-blur-2xl border border-slate-800/80 rounded-2xl p-8 shadow-2xl space-y-6 relative">
          <div className="flex items-center justify-between pb-6 border-b border-slate-800/80">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-400 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight">Authentication Verified</h1>
                <p className="text-xs text-slate-400">Milestone 01 Confirmation Route</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>

          {/* User Details Grid */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/60 space-y-1">
              <span className="text-slate-400 flex items-center gap-1.5 font-medium">
                <UserCheck className="w-3.5 h-3.5 text-brand-400" />
                Display Name
              </span>
              <p className="text-sm font-semibold text-slate-200 truncate">
                {user.displayName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/60 space-y-1">
              <span className="text-slate-400 flex items-center gap-1.5 font-medium">
                <Shield className="w-3.5 h-3.5 text-purple-400" />
                Verified Role
              </span>
              <div className="pt-0.5">
                <span className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-wider border ${roleBadgeColors[user.role] || 'bg-slate-800 text-slate-200'}`}>
                  {user.role}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/60 space-y-1 col-span-2">
              <span className="text-slate-400 flex items-center gap-1.5 font-medium">
                <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                Work Email
              </span>
              <p className="text-sm font-mono text-slate-200">{user.email}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/60 space-y-1 col-span-2">
              <span className="text-slate-400 flex items-center gap-1.5 font-medium">
                <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                Internal User ID
              </span>
              <p className="text-xs font-mono text-slate-400 truncate">{user.id}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/50 text-[11px] text-slate-400 leading-relaxed">
            <span className="font-semibold text-slate-300">Milestone 01 Status: </span>
            Authentication session is active and persisted via secure HttpOnly cookies and Bearer tokens. Reloading the browser will automatically restore this session via <code className="text-brand-300 bg-brand-950/50 px-1 py-0.5 rounded">GET /api/v1/auth/me</code>.
          </div>
        </div>
      </div>
    </div>
  );
};
