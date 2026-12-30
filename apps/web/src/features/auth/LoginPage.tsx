import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from './authStore';
import { apiClient } from '@/services/api/client';
import { BrandMark } from '@/components/shared/BrandMark';
import {
  usePublicOpenDrives,
  usePublicPortalStatus,
} from '@/features/landing/hooks/usePublicRecruitment';
import type { PublicRecruitmentDrive } from '@/services/api/publicRecruitmentService';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, checkSession } = useAuthStore();

  const { data: drivesRes, isLoading: loadingDrives } = usePublicOpenDrives();
  const { data: portalStatus } = usePublicPortalStatus();

  const drives: PublicRecruitmentDrive[] = Array.isArray(drivesRes)
    ? drivesRes
    : Array.isArray((drivesRes as any)?.data)
      ? (drivesRes as any).data
      : [];

  const hasScheduledExam =
    portalStatus?.hasScheduledExam ||
    drives.some((d) => d.phase === 'ASSESSMENT' || d.hasScheduledExam);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    checkSession()
      .then((existingUser) => {
        if (existingUser) {
          navigate('/dashboard', { replace: true });
        }
      })
      .finally(() => {
        setIsCheckingSession(false);
      });
  }, [checkSession, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response: any = await apiClient.post('/auth/login', {
        email: cleanEmail,
        password,
        rememberMe,
      });

      if (response?.data?.principal) {
        if (response?.data?.token) {
          localStorage.setItem('auth_token', response.data.token);
        }
        setUser(response.data.principal);
        navigate('/dashboard', { replace: true });
      } else {
        setError('Authentication succeeded but session payload was incomplete.');
      }
    } catch (err: any) {
      console.error('[Login Error Debug]:', err);
      const msg =
        err?.error?.message ||
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Invalid email or password. Please try again.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-white text-[#09090b] antialiased flex flex-col justify-between selection:bg-[#09090b] selection:text-white">
      {/* Row 1: Exposed Top Bar */}
      <header className="w-full h-14 border-b border-[#e4e4e7] grid grid-cols-12 items-center">
        <Link
          to="/"
          className="col-span-6 lg:col-span-4 h-full px-5 sm:px-8 flex items-center border-r border-[#e4e4e7]"
        >
          <BrandMark size="sm" />
        </Link>
        <div className="hidden lg:flex lg:col-span-5 h-full px-8 items-center border-r border-[#e4e4e7] font-mono text-[11px] tracking-[0.06em] text-[#71717a]">
          AUTH / SIGN IN
        </div>
        <div className="col-span-6 lg:col-span-3 h-full flex items-center justify-end">
          <Link
            to="/"
            className="h-full px-6 flex items-center gap-2 font-mono text-[11px] tracking-[0.05em] text-[#09090b] hover:bg-[#f4f4f5] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            HOME
          </Link>
        </div>
      </header>

      {/* Row 2: 3-Column Exposed Blueprint Grid */}
      <main className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12">
        {/* Left 4 Cols: Heading & Simple Context */}
        <section className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#e4e4e7] p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="font-mono text-[11px] tracking-[0.08em] text-[#1d4ed8]">
              [ MEMBER ACCESS ]
            </p>
            <h1 className="text-4xl sm:text-5xl font-medium tracking-[-0.04em] leading-[1] text-[#09090b]">
              Sign in
            </h1>
            <p className="text-sm text-[#52525b] leading-relaxed max-w-xs">
              Enter your email and password to continue to your account.
            </p>
          </div>

          <div className="hidden lg:block font-mono text-[11px] text-[#71717a] space-y-2 border-t border-[#e4e4e7] pt-5">
            <div className="flex items-center justify-between">
              <span>UNIT</span>
              <span className="text-[#09090b]">SDC · RBCET</span>
            </div>
            <div className="flex items-center justify-between">
              <span>SOCIETY</span>
              <span className="text-[#09090b]">NUCLEUS CELL</span>
            </div>
          </div>
        </section>

        {/* Middle 5 Cols: Flush Underline/Borderless-Feel Form */}
        <section className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#e4e4e7] p-6 sm:p-10 lg:p-12 flex items-center">
          <form onSubmit={handleSubmit} className="w-full max-w-md space-y-6">
            {error && (
              <div className="border border-rose-300 bg-rose-50 px-4 py-3 flex items-start gap-2.5 text-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="text-xs font-medium leading-snug">{error}</p>
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="email"
                className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]"
              >
                EMAIL ADDRESS
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@collaborators.org"
                required
                autoComplete="email"
                className="h-12 w-full border border-[#d4d4d8] bg-white px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-[#09090b] focus:outline-none transition-colors"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]"
                >
                  PASSWORD
                </label>
                <button
                  type="button"
                  onClick={() =>
                    alert('Please contact your administrator to reset your password.')
                  }
                  className="font-mono text-[10px] tracking-[0.04em] text-[#71717a] hover:text-[#09090b] cursor-pointer"
                >
                  FORGOT?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  autoComplete="current-password"
                  className="h-12 w-full border border-[#d4d4d8] bg-white pl-4 pr-11 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-[#09090b] focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#71717a] hover:text-[#09090b] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-[#52525b] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 accent-[#09090b]"
              />
              <span>Keep me signed in</span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting || isCheckingSession}
              className="h-12 w-full bg-[#09090b] hover:bg-[#1d4ed8] text-white font-mono text-xs tracking-[0.06em] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>SIGNING IN...</span>
                </>
              ) : (
                <>
                  <span>SIGN IN</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </section>

        {/* Right 3 Cols: Live Utility Rail */}
        <aside className="lg:col-span-3 flex flex-col divide-y divide-[#e4e4e7] bg-[#fafafa]">
          <div className="p-6 sm:p-8 space-y-2">
            <p className="font-mono text-[10px] tracking-[0.08em] text-[#a1a1aa]">
              RECRUITMENT
            </p>
            <p className="text-lg font-medium text-[#09090b] tabular-nums">
              {loadingDrives ? 'Checking…' : drives.length > 0 ? `${drives.length} open` : 'Closed'}
            </p>
            <p className="text-xs text-[#52525b]">
              {drives.length > 0
                ? 'Applications are live on the main page.'
                : 'No drives are open right now.'}
            </p>
          </div>

          <Link
            to="/exam-portal"
            className="p-6 sm:p-8 space-y-2 hover:bg-[#09090b] hover:text-white transition-colors group"
          >
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.08em] text-[#a1a1aa] group-hover:text-white/60">
              <span>EXAM PORTAL</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
            <p className="text-lg font-medium">
              {hasScheduledExam ? 'Scheduled' : 'Passkey entry'}
            </p>
            <p className="text-xs text-[#52525b] group-hover:text-white/75">
              Taking a test? Open the exam portal directly.
            </p>
          </Link>

          <div className="p-6 sm:p-8 space-y-2 mt-auto">
            <p className="font-mono text-[10px] tracking-[0.08em] text-[#a1a1aa]">
              NEED HELP?
            </p>
            <p className="text-xs text-[#52525b] leading-relaxed">
              Accounts and password resets are managed by your administrator.
            </p>
          </div>
        </aside>
      </main>

      {/* Row 3: Exposed Baseline Footer */}
      <footer className="w-full h-12 border-t border-[#e4e4e7] grid grid-cols-12 items-center font-mono text-[10px] tracking-[0.06em] text-[#71717a]">
        <div className="col-span-6 lg:col-span-4 px-5 sm:px-8 border-r border-[#e4e4e7] h-full flex items-center">
          © 2026 COLLABORATORS
        </div>
        <div className="hidden lg:flex lg:col-span-5 px-8 border-r border-[#e4e4e7] h-full items-center">
          RBMI GROUP OF INSTITUTIONS
        </div>
        <div className="col-span-6 lg:col-span-3 px-5 sm:px-8 h-full flex items-center justify-end">
          <Link to="/exam-portal" className="hover:text-[#09090b]">
            EXAM PORTAL ↗
          </Link>
        </div>
      </footer>
    </div>
  );
};
