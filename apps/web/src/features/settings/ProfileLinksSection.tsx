import React, { useEffect, useState } from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Input,
  Button,
  Textarea,
} from '@/components/ui';
import { useAuthStore } from '@/features/auth/authStore';
import { apiClient } from '@/services/api/client';
import { AlertCircle, CheckCircle2, Github, Linkedin, Link2 } from 'lucide-react';

export const ProfileLinksSection: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const isMentor = user?.role === 'MENTOR';

  const [bio, setBio] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        setLoading(true);
        const res: any = await apiClient.get('/users/me');
        const profile = res?.data;
        if (active && profile) {
          setBio(profile.bio || '');
          setGithubUrl(profile.githubUrl || '');
          setLinkedinUrl(profile.linkedinUrl || '');
        }
      } catch {
        // Fallback silently; user can still fill and save
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const payload: Record<string, string | null> = {
      bio: bio.trim() || null,
      linkedinUrl: linkedinUrl.trim() || null,
    };
    if (!isMentor) {
      payload.githubUrl = githubUrl.trim() || null;
    }

    setSaving(true);
    try {
      const res: any = await apiClient.patch('/users/me', payload);
      const updated = res?.data;
      if (user && updated) {
        setUser({
          ...user,
          bio: updated.bio,
          githubUrl: updated.githubUrl,
          linkedinUrl: updated.linkedinUrl,
        } as any);
      }
      setSuccessMsg('Public profile details saved! These appear on the landing page members section.');
    } catch (err: any) {
      setErrorMsg(
        err?.error?.message ||
          err?.response?.data?.error?.message ||
          err?.message ||
          'Failed to save profile details.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-slate-200/90 shadow-xs">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Link2 className="w-5 h-5 text-[#111111] dark:text-white" />
          <CardTitle>Public Member Profile &amp; Links</CardTitle>
        </div>
        <CardDescription>
          {isMentor
            ? 'Your name, photo, bio, and LinkedIn profile appear on the public landing page under Members.'
            : 'Your name, photo, bio, GitHub profile, and LinkedIn profile appear on the public landing page under Members.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4 max-w-2xl">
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

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#111111] dark:text-slate-200">
              About / Bio
            </label>
            <Textarea
              rows={3}
              disabled={loading || saving}
              placeholder="Write a short line about your role, stack, or focus area..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className={`grid grid-cols-1 ${isMentor ? '' : 'sm:grid-cols-2'} gap-4`}>
            {!isMentor && (
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#111111] dark:text-slate-200">
                  <Github className="w-3.5 h-3.5" />
                  <span>GitHub Profile URL</span>
                </div>
                <Input
                  type="url"
                  disabled={loading || saving}
                  placeholder="https://github.com/username"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#111111] dark:text-slate-200">
                <Linkedin className="w-3.5 h-3.5 text-[#0a66c2]" />
                <span>LinkedIn Profile URL</span>
              </div>
              <Input
                type="url"
                disabled={loading || saving}
                placeholder="https://linkedin.com/in/username"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-1">
            <Button type="submit" variant="primary" size="sm" isLoading={saving} disabled={loading}>
              Save Profile Details
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
