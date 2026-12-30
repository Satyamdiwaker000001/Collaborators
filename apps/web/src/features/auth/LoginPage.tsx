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
  Sparkles,
  Sun,
  Moon,
  CheckCircle2,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { useAuthStore } from './authStore';
import { useThemeStore } from '@/stores/themeStore';
import { apiClient } from '@/services/api/client';
import { CollaboratorsLogo } from '@/features/assessments/exam-portal/components/CollaboratorsLogo';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, checkSession } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();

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
    <div className="min-h-dvh w-full bg-[#f1f2f4] dark:bg-[#0f1115] text-slate-900 dark:text-slate-100 antialiased transition-colors flex flex-col">
      <main className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12">
        {/* Left Atrium Brief & Live Workspace Preview */}
        <section className="relative hidden lg:flex lg:col-span-6 flex-col justify-between p-10 xl:p-14 bg-[#0f172a] dark:bg-[#12151c] border-r border-white/10 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-blue-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl"
          />

          <div className="relative z-10">
            <Link to="/" className="inline-flex">
              <CollaboratorsLogo theme="dark" subtitle="Software Development Cell" />
            </Link>
          </div>

          <div className="relative z-10 space-y-6 max-w-lg">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/25 bg-blue-500/15 px-3 py-1 text-[11px] font-semibold text-blue-300">
                <Sparkles className="w-3 h-3" />
                Run your day in 10 seconds
              </span>
              <h1 className="text-4xl xl:text-[42px] font-black leading-[1.08] tracking-tight text-white">
                One calm workspace for every squad.
              </h1>
              <p className="text-sm leading-relaxed text-slate-300">
                Role-smart dashboards for Admins, Mentors, Team Leads, and Developers —
                with encrypted documents, PR verification, and live goal tracking.
              </p>
            </div>

            {/* Subtle Atrium Floating Preview Card */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-md p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-blue-300">
                <span className="inline-flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  Morning Brief Preview
                </span>
                <span className="font-mono text-white/60">Live Sync</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: 'Projects', value: 'Isolated' },
                  { label: 'Docs Vault', value: 'Encrypted' },
                  { label: 'Reviews', value: 'Mentor-led' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/10 bg-black/20 p-3"
                  >
                    <p className="text-[10px] text-slate-400">{item.label}</p>
                    <p className="text-xs font-bold text-white mt-0.5">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
                  PR Link Verification
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                  Strict RBAC Access
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-x-6 gap-y-1 text-[11px] font-medium text-slate-400">
            <span>RBMI Group</span>
            <span>·</span>
            <span>RBCET</span>
            <span>·</span>
            <span>Nucleus Cell</span>
            <span>·</span>
            <span>SDC</span>
          </div>
        </section>

        {/* Right Atrium Sign-In Surface */}
        <section className="lg:col-span-6 flex flex-col justify-between">
          <div className="flex items-center justify-between px-6 sm:px-10 lg:px-14 pt-6">
            <Link to="/" className="inline-flex lg:hidden">
              <CollaboratorsLogo
                compact
                theme={theme === 'dark' ? 'dark' : 'light'}
                subtitle="SDC · RBCET"
              />
            </Link>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <Link
                to="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Portal
              </Link>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center px-6 sm:px-10 lg:px-14 py-10">
            <div className="w-full max-w-[430px] rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md p-7 sm:p-9 shadow-sm space-y-6">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dbeafe]/70 dark:bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563eb] dark:text-blue-400">
                  <Sparkles className="w-3 h-3" />
                  Member Portal
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100 pt-1">
                  Welcome back
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
                  Sign in with your verified email and password to open your workspace.
                </p>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-300 leading-snug">
                    {error}
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Work Email
                  </label>
                  <div className="relative flex items-center h-11 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-black/30 px-3.5 focus-within:border-[#2563eb] dark:focus-within:border-blue-400 focus-within:bg-white dark:focus-within:bg-[#161920] transition-colors">
                    <Mail className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                    <input
                      type="email"
                      id="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@collaborators.org"
                      required
                      autoComplete="email"
                      className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>
                  <div className="relative flex items-center h-11 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-black/30 px-3.5 focus-within:border-[#2563eb] dark:focus-within:border-blue-400 focus-within:bg-white dark:focus-within:bg-[#161920] transition-colors">
                    <Lock className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      autoComplete="current-password"
                      className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none pr-8"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 focus:outline-none cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#2563eb] dark:accent-blue-500"
                    />
                    <span className="text-slate-600 dark:text-slate-400 font-medium">
                      Keep me signed in
                    </span>
                  </label>
                  <a
                    href="#forgot"
                    onClick={(e) => {
                      e.preventDefault();
                      alert('Please contact your administrator to reset your password.');
                    }}
                    className="font-semibold text-[#2563eb] dark:text-blue-400 hover:underline"
                  >
                    Forgot password?
                  </a>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || isCheckingSession}
                  className="mt-2 h-11 w-full rounded-xl bg-[#2563eb] dark:bg-blue-500 hover:bg-[#1d4ed8] dark:hover:bg-blue-400 text-white dark:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                      <span>Signing in…</span>
                    </>
                  ) : (
                    <>
                      <span>Sign in to workspace</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="border-t border-slate-100 dark:border-white/5 pt-4 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Taking an assessment?</span>
                <Link
                  to="/exam-portal"
                  className="font-semibold text-[#2563eb] dark:text-blue-400 hover:underline"
                >
                  Open Exam Portal →
                </Link>
              </div>
            </div>
          </div>

          <footer className="px-6 sm:px-10 lg:px-14 pb-6 text-center lg:text-left text-[11px] text-slate-400">
            © 2026 Collaborators · Software Development Cell · RBCET
          </footer>
        </section>
      </main>
    </div>
  );
};
