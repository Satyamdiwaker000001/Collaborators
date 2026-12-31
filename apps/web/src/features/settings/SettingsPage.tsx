import React, { useEffect, useState, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Input, Badge, Button } from '@/components/ui';
import { useAuthStore } from '@/features/auth/authStore';
import { apiClient } from '@/services/api/client';
import { Shield, User, Monitor, RefreshCw, LogOut, Clock } from 'lucide-react';
import { PersonalFilesSection } from './PersonalFilesSection';
import { ChangePasswordSection } from './ChangePasswordSection';
import { GitHubAvatarSection } from './GitHubAvatarSection';
import { ProfileAvatarUploadSection } from './ProfileAvatarUploadSection';
import { ProfileLinksSection } from './ProfileLinksSection';

interface ActiveSessionItem {
  sessionId: string;
  userAgent: string;
  ipAddress: string;
  rememberMe: boolean;
  issuedAt: string;
  lastActiveAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

function formatDeviceLabel(ua: string): string {
  if (!ua || ua === 'Unknown device') return 'Unknown Browser / Device';
  const browser = /Edg/i.test(ua)
    ? 'Edge'
    : /Chrome/i.test(ua)
    ? 'Chrome'
    : /Firefox/i.test(ua)
    ? 'Firefox'
    : /Safari/i.test(ua)
    ? 'Safari'
    : 'Browser';
  const os = /Windows/i.test(ua)
    ? 'Windows'
    : /Mac OS/i.test(ua)
    ? 'macOS'
    : /Linux/i.test(ua)
    ? 'Linux'
    : /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad/i.test(ua)
    ? 'iOS'
    : 'Desktop';
  return `${browser} on ${os}`;
}

export const SettingsPage: React.FC = () => {
  const { user, sessionExpiresAt, refreshSession } = useAuthStore();
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokingOthers, setRevokingOthers] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      setLoadingSessions(true);
      const res: any = await apiClient.get('/auth/sessions');
      if (Array.isArray(res?.data)) {
        setSessions(res.data);
      }
    } catch {
      // Ignore transient errors
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleRefreshCurrentSession = async () => {
    setIsRefreshing(true);
    try {
      await refreshSession();
      await loadSessions();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      await apiClient.delete(`/auth/sessions/${sessionId}`);
      await loadSessions();
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setRevokingOthers(true);
    try {
      await apiClient.post('/auth/sessions/revoke-others');
      await loadSessions();
    } finally {
      setRevokingOthers(false);
    }
  };

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 border-b border-[#e8e8e4] pb-4">
        <h1 className="font-display text-3xl font-normal tracking-tight text-[#111111]">Settings &amp; Preferences</h1>
        <p className="text-xs text-[#6b6b66]">
          Personal profile details, authenticated principal information, and active system sessions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-slate-200/90 shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-slate-500" />
              <CardTitle>Personal Profile</CardTitle>
            </div>
            <CardDescription>Verified account credentials and display preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="First Name"
                value={user?.firstName || ''}
                disabled
              />
              <Input
                label="Last Name"
                value={user?.lastName || ''}
                disabled
              />
            </div>
            <Input
              label="Work Email Address"
              value={user?.email || ''}
              disabled
            />
            <Input
              label="Display Name"
              value={user?.displayName || ''}
              disabled
            />
            <p className="text-[11px] text-slate-400">
              * Profile updates are synchronized with the backend user management contract.
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-600" />
              <CardTitle>Security & Role</CardTitle>
            </div>
            <CardDescription>RBAC credentials</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Active Role</span>
              <Badge variant="primary">{user?.role}</Badge>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Account Status</span>
              <Badge variant={user?.isActive ? 'success' : 'danger'}>
                {user?.isActive ? 'ACTIVE' : 'SUSPENDED'}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Session Mode</span>
              <span className="font-mono text-[#111111] font-medium">Signed HttpOnly + Bearer</span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-500">Session Expires</span>
              <span className="font-mono text-slate-700 text-[11px]">
                {sessionExpiresAt ? new Date(sessionExpiresAt).toLocaleString() : 'Active'}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Sessions & Device Management */}
      <Card className="border-[#e8e8e4] shadow-xs">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Monitor className="w-5 h-5 text-[#111111]" />
              <CardTitle>Active Sessions &amp; Devices</CardTitle>
            </div>
            <CardDescription>
              Manage signed-in browser sessions across devices. Revoking a session signs that device out immediately.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefreshCurrentSession}
              disabled={isRefreshing}
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh Session'}
            </Button>
            {otherSessionsCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRevokeOtherSessions}
                disabled={revokingOthers}
                className="border-rose-200 text-rose-700 hover:bg-rose-50"
              >
                <LogOut className="w-3.5 h-3.5 mr-1.5" />
                {revokingOthers ? 'Signing out...' : `Sign Out Other Devices (${otherSessionsCount})`}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loadingSessions && sessions.length === 0 ? (
            <p className="text-xs text-[#6b6b66] py-4">Loading active sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="text-xs text-[#6b6b66] py-4">
              No tracked sessions found. Your current principal session is active.
            </p>
          ) : (
            <div className="divide-y divide-[#e8e8e4]/70">
              {sessions.map((s) => (
                <div
                  key={s.sessionId}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#111111]">
                        {formatDeviceLabel(s.userAgent)}
                      </span>
                      {s.isCurrent && <Badge variant="primary">Current Session</Badge>}
                      {s.rememberMe && <Badge variant="outline">7-Day Remember Me</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#6b6b66]">
                      <span>IP: <code className="font-mono text-[#111111]">{s.ipAddress}</code></span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Last active: {new Date(s.lastActiveAt).toLocaleString()}
                      </span>
                      <span>Expires: {new Date(s.expiresAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  {!s.isCurrent && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={revokingId === s.sessionId}
                      onClick={() => handleRevokeSession(s.sessionId)}
                      className="self-start sm:self-center border-rose-200 text-rose-700 hover:bg-rose-50"
                    >
                      {revokingId === s.sessionId ? 'Revoking...' : 'Revoke'}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ProfileLinksSection />

      <GitHubAvatarSection />

      <ProfileAvatarUploadSection />

      <ChangePasswordSection />

      <PersonalFilesSection />
    </div>
  );
};
export default SettingsPage;
