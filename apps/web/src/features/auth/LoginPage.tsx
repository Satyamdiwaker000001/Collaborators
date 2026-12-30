import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
  GitPullRequest,
  FolderLock,
} from 'lucide-react';
import { useAuthStore } from './authStore';
import { apiClient } from '@/services/api/client';
import { BrandMark } from '@/components/shared/BrandMark';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, checkSession } = useAuthStore();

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
      setError('Please enter both your work email and password.');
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
        'Invalid work email or password. Please try again.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden w-full bg-[#f2f2f0] text-[#111111] antialiased flex flex-col">
      {/* Top Full-Width Header */}
      <header className="shrink-0 w-full bg-[#f2f2f0]/90 backdrop-blur-md border-b border-black/[0.06]">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 h-14 flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex">
            <BrandMark size="md" subtitle="SDC · RBCET" />
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/exam-portal"
              className="hidden sm:inline-flex h-9 items-center rounded-full border border-black/[0.1] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
            >
              Exam Portal
            </Link>
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Link>
          </div>
        </div>
      </header>

      {/* Full-Width Responsive Atrium Shell */}
      <main className="flex-1 min-h-0 flex items-center justify-center px-5 sm:px-8 lg:px-12 xl:px-16 py-4">
        <div className="w-full max-w-[1280px] rounded-[30px] border border-black/[0.05] bg-white p-2.5 sm:p-3 shadow-[0_20px_56px_-28px_rgba(17,17,17,0.16)] grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Left: Clean Sign-In Panel */}
          <section className="lg:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#f2f2f0] px-3 py-0.5 text-[11px] font-medium text-[#6b6b66]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#49b65b]" />
                Workspace access
              </span>
              <h1 className="text-2xl sm:text-[32px] font-normal tracking-[-0.035em] leading-[1.08] text-[#111111]">
                Welcome back
              </h1>
              <p className="text-xs sm:text-sm text-[#6b6b66]">
                Sign in with your institutional account to continue to your squad.
              </p>
            </div>

            <div className="space-y-3.5">
              {error && (
                <div className="rounded-2xl border border-[#fecdd3] bg-[#ffe4e6]/70 px-3.5 py-2.5 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#be123c] shrink-0 mt-0.5" />
                  <p className="text-xs font-medium text-[#be123c] leading-snug">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="space-y-1">
                  <label
                    htmlFor="email"
                    className="block text-xs font-medium text-[#111111] pl-1"
                  >
                    Email
                  </label>
                  <div className="relative flex items-center h-10 rounded-full border border-black/[0.06] bg-[#f7f7f5] px-4 focus-within:bg-white focus-within:border-[#111111]/40 focus-within:ring-2 focus-within:ring-[#111111]/10 transition-all">
                    <Mail className="w-4 h-4 text-[#6b6b66] mr-2.5 shrink-0" />
                    <input
                      type="email"
                      id="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@collaborators.org"
                      required
                      autoComplete="email"
                      className="w-full bg-transparent text-sm text-[#111111] placeholder:text-[#8c8c85] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="password"
                    className="block text-xs font-medium text-[#111111] pl-1"
                  >
                    Password
                  </label>
                  <div className="relative flex items-center h-10 rounded-full border border-black/[0.06] bg-[#f7f7f5] px-4 focus-within:bg-white focus-within:border-[#111111]/40 focus-within:ring-2 focus-within:ring-[#111111]/10 transition-all">
                    <Lock className="w-4 h-4 text-[#6b6b66] mr-2.5 shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      required
                      autoComplete="current-password"
                      className="w-full bg-transparent text-sm text-[#111111] placeholder:text-[#8c8c85] focus:outline-none pr-8"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 text-[#6b6b66] hover:text-[#111111] transition-colors focus:outline-none cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs px-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#111111]"
                    />
                    <span className="text-[#6b6b66]">Keep me signed in</span>
                  </label>
                  <a
                    href="#forgot"
                    onClick={(e) => {
                      e.preventDefault();
                      alert('Please contact your administrator to reset your password.');
                    }}
                    className="font-medium text-[#111111] hover:underline"
                  >
                    Forgot?
                  </a>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || isCheckingSession}
                  className="h-11 w-full rounded-full bg-[#111111] hover:bg-[#27272a] text-white text-sm font-medium flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-[0_8px_22px_-8px_rgba(17,17,17,0.45)]"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Signing in…</span>
                    </>
                  ) : (
                    <>
                      <span>Continue to Collaborators</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#8c8c85] pt-2 border-t border-black/[0.05]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#3f6212]" />
                Encrypted session
              </span>
              <Link to="/exam-portal" className="font-medium text-[#111111] hover:underline">
                Candidate exam →
              </Link>
            </div>
          </section>

          {/* Right: Quiet Tactile Atrium Bento Strip (desktop) */}
          <aside className="hidden lg:flex lg:col-span-6 rounded-[24px] bg-[#f7f7f5] border border-black/[0.04] p-5 flex-col justify-between gap-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center rounded-full bg-white border border-black/[0.05] px-3 py-0.5 text-[11px] font-medium text-[#6b6b66]">
                Software Development Cell
              </span>
              <span className="text-[11px] font-mono text-[#8c8c85]">v2.0</span>
            </div>

            {/* Signature Atrium Green Focal Card */}
            <div className="atrium-grad-green rounded-[22px] p-5 text-[#111111] flex flex-col justify-between min-h-[140px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#111111]/75">Delivery Pulse</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2.5 py-0.5 text-[10px] font-medium text-[#3f6212]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#49b65b]" />
                  Live
                </span>
              </div>

              <div className="space-y-2">
                <p className="atrium-dot-num text-4xl font-bold leading-none tracking-tight">
                  100%
                </p>
                <div className="flex items-end gap-[4px] h-4 opacity-70" aria-hidden="true">
                  {Array.from({ length: 28 }).map((_, i) => (
                    <span
                      key={i}
                      className="w-[2px] rounded-full bg-[#111111]/45"
                      style={{ height: `${i % 4 === 0 ? 100 : 40 + ((i * 19) % 45)}%` }}
                    />
                  ))}
                </div>
                <p className="text-xs text-[#111111]/75">
                  Every PR verified by mentors before reaching the tracker.
                </p>
              </div>
            </div>

            {/* Minimal 3-Row Feature List */}
            <div className="grid grid-cols-1 gap-2">
              {[
                {
                  icon: CheckCircle2,
                  title: 'Mentor-verified progress',
                  desc: 'Clean sign-off flow with zero admin noise.',
                  pill: 'bg-[#ecfccb] text-[#3f6212]',
                },
                {
                  icon: GitPullRequest,
                  title: 'PR-link submissions',
                  desc: 'Fast reviews without complex repo lock-in.',
                  pill: 'bg-[#dbeafe] text-[#1d4ed8]',
                },
                {
                  icon: FolderLock,
                  title: 'Encrypted docs vault',
                  desc: 'Structured Markdown stored privately, PDF download.',
                  pill: 'bg-[#ede9fe] text-[#6d28d9]',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl bg-white border border-black/[0.04] px-3.5 py-2.5 flex items-center gap-3"
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${item.pill}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#111111] truncate">{item.title}</p>
                      <p className="text-[11px] text-[#6b6b66] truncate">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </main>

      <footer className="shrink-0 w-full px-5 sm:px-8 lg:px-12 xl:px-16 pb-3 pt-1 text-center text-[11px] text-[#8c8c85]">
        © 2026 Collaborators · Software Development Cell · RBCET
      </footer>
    </div>
  );
};
