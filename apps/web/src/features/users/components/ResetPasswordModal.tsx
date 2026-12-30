import { useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { apiClient } from '@/services/api/client';
import type { UserItem } from '@/types/user.types';
import { KeyRound, Copy, Check, AlertCircle } from 'lucide-react';

interface ResetPasswordModalProps {
  user: UserItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ResetPasswordModal({ user, isOpen, onClose }: ResetPasswordModalProps) {
  const [mode, setMode] = useState<'auto' | 'custom'>('auto');
  const [customPassword, setCustomPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [issuedPassword, setIssuedPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleClose = () => {
    setMode('auto');
    setCustomPassword('');
    setErrorMsg(null);
    setIssuedPassword(null);
    setCopied(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);

    if (mode === 'custom' && customPassword.trim().length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = mode === 'custom' ? { newPassword: customPassword.trim() } : {};
      const res: any = await apiClient.post(`/users/${user.id}/reset-password`, payload);
      const nextPassword = res?.data?.temporaryPassword || (mode === 'custom' ? customPassword.trim() : '');
      setIssuedPassword(nextPassword);
    } catch (err: any) {
      setErrorMsg(
        err?.error?.message ||
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          err?.message ||
          'Failed to reset password.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!issuedPassword) return;
    try {
      await navigator.clipboard.writeText(issuedPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be blocked in some contexts
    }
  };

  const displayName =
    user?.displayName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || '';

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title="Reset Member Password"
      description={
        user ? `Set a new password for ${displayName} (${user.email}). Active sessions will be signed out.` : ''
      }
      className="max-w-md"
    >
      {issuedPassword ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-2">
            <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
              <Check className="h-4 w-4" />
              Password updated successfully
            </div>
            <p className="text-xs text-emerald-700">
              Share this new password securely with the member. It will only be displayed once.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <code className="flex-1 rounded-md border border-emerald-200 bg-white px-3 py-2 text-sm font-mono text-slate-900 select-all">
                {issuedPassword}
              </code>
              <Button type="button" variant="secondary" size="sm" onClick={handleCopy}>
                {copied ? <Check className="h-4 w-4 mr-1 text-emerald-600" /> : <Copy className="h-4 w-4 mr-1" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="primary" onClick={handleClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-700">Reset Option</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode('auto');
                  setErrorMsg(null);
                }}
                className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                  mode === 'auto'
                    ? 'border-[#111111] bg-[#111111]/5 text-[#111111]'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Auto-generate
                <span className="block text-[11px] font-normal text-slate-500 mt-0.5">
                  Strong temporary password
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('custom');
                  setErrorMsg(null);
                }}
                className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                  mode === 'custom'
                    ? 'border-[#111111] bg-[#111111]/5 text-[#111111]'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Custom password
                <span className="block text-[11px] font-normal text-slate-500 mt-0.5">
                  Minimum 8 characters
                </span>
              </button>
            </div>
          </div>

          {mode === 'custom' && (
            <Input
              label="New Password"
              type="text"
              placeholder="Enter at least 8 characters"
              value={customPassword}
              onChange={(e) => setCustomPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              <KeyRound className="h-3.5 w-3.5 mr-1.5" />
              Reset Password
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
