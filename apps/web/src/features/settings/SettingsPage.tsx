import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Input, Badge } from '@/components/ui';
import { useAuthStore } from '@/features/auth/authStore';
import { Shield, User } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user } = useAuthStore();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 border-b border-slate-200/80 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings & Preferences</h1>
        <p className="text-xs text-slate-500">
          Personal profile details, authenticated principal information, and security policies.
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
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-500">Session Mode</span>
              <span className="font-mono text-slate-700">Verified Principal</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
export default SettingsPage;
