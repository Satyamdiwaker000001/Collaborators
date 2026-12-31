import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Input, Button, Avatar } from '@/components/ui';
import { useAuthStore } from '@/features/auth/authStore';
import { apiClient } from '@/services/api/client';
import { Github, CheckCircle2, AlertCircle, Trash2 } from 'lucide-react';

function extractGithubUsername(input: string): string {
  const trimmed = input.trim().replace(/^@/, '');
  if (!trimmed) return '';
  try {
    if (trimmed.includes('github.com')) {
      const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
      const u = new URL(normalized);
      const segment = u.pathname.split('/').filter(Boolean)[0] || '';
      return segment.replace(/\.png$/i, '');
    }
  } catch {
    // Fall through to raw handle validation
  }
  return trimmed.replace(/[^a-zA-Z0-9-]/g, '');
}

export const GitHubAvatarSection: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const [githubInput, setGithubInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const username = extractGithubUsername(githubInput);
  const previewUrl = username ? `https://github.com/${username}.png` : (user as any)?.profileImageRef || null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!username || username.length < 1 || username.length > 39) {
      setErrorMsg('Please enter a valid GitHub username or profile URL.');
      return;
    }

    const avatarUrl = `https://github.com/${username}.png`;
    setIsSaving(true);
    try {
      await apiClient.patch('/users/me', { profileImageRef: avatarUrl });
      if (user) {
        setUser({ ...user, profileImageRef: avatarUrl } as any);
      }
      setSuccessMsg('GitHub avatar linked! Whenever you update your GitHub photo, it updates here automatically.');
      setGithubInput('');
    } catch (err: any) {
      setErrorMsg(
        err?.error?.message ||
          err?.response?.data?.error?.message ||
          err?.message ||
          'Failed to save GitHub avatar.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemove = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSaving(true);
    try {
      await apiClient.patch('/users/me', { profileImageRef: null });
      if (user) {
        setUser({ ...user, profileImageRef: null } as any);
      }
      setGithubInput('');
      setSuccessMsg('Avatar removed. Falling back to your initials.');
    } catch (err: any) {
      setErrorMsg(err?.error?.message || err?.message || 'Failed to remove avatar.');
    } finally {
      setIsSaving(false);
    }
  };

  const displayName =
    user?.displayName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || '';

  return (
    <Card className="border-slate-200/90 shadow-xs">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Github className="w-5 h-5 text-[#111111] dark:text-white" />
          <CardTitle>GitHub Profile Photo</CardTitle>
          <span className="inline-flex items-center rounded-full bg-[#ecfdf5] border border-[#bbf7d0] px-2.5 py-0.5 text-[11px] font-medium text-[#0f5132]">
            Recommended
          </span>
        </div>
        <CardDescription>
          Enter your GitHub username or profile link — your photo updates automatically whenever you change it on GitHub and uses zero storage.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4 max-w-xl">
          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex items-center gap-4">
            <Avatar src={previewUrl} name={displayName} size="lg" className="border border-slate-200" />
            <div className="flex-1 min-w-0">
              <Input
                label="GitHub Username or Profile URL"
                placeholder="e.g. octocat or https://github.com/octocat"
                value={githubInput}
                onChange={(e) => setGithubInput(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button type="submit" variant="primary" size="sm" isLoading={isSaving} disabled={!username}>
              <Github className="w-3.5 h-3.5 mr-1.5" />
              Save GitHub Avatar
            </Button>
            {(user as any)?.profileImageRef && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRemove}
                disabled={isSaving}
                className="border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                Remove Avatar
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
