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
  Sun,
  Moon,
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
    <div className="min-h-dvh w-full bg-[#f2f2f0] dark:bg-[#0e0e10] text-[#111111] dark:text-stone-100 antialiased transition-colors flex flex-col">
      {/* Top Minimal Bar */}
      <header className="w-full px-5 sm:px-8 lg:px-12 pt-5 flex items-center justify-between gap-3">
        <Link to="/" className="inline-flex">
          <CollaboratorsLogo
            compact
            theme={theme === 'dark' ? 'dark' : 'light'}
            subtitle="SDC · RBCET"
          />
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] dark:border-white/10 bg-white dark:bg-[#161619] text-[#111111] dark:text-white hover:opacity-80 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            to="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.08] dark:border-white/10 bg-white dark:bg-[#161619] px-3.5 text-xs font-medium text-[#111111] dark:text-white hover:bg-black/5 dark:hover:bg-white/5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Portal
          </Link>
        </div>
      </header>

      {/* Main Responsive Atrium Split */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Atrium Visual Preview Tiles (hidden on small phones to keep sign-in above fold) */}
        <section className="hidden lg:flex lg:col-span-6 flex-col gap-4">
          <div className="rounded-3xl bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10 p-7 space-y-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-full atrium-grad-orange inline-flex items-center justify-center text-white text-xs font-bold">
                C
              </span>
              <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">
                Software Development Cell · RBCET
              </span>
            </div>
            <h1 className="text-4xl font-normal tracking-[-0.03em] leading-[1.1] text-[#111111] dark:text-white">
              Run your squad in 10 seconds.
            </h1>
            <p className="text-sm text-[#6b6b66] dark:text-zinc-400 leading-relaxed">
              Calm, role-smart workspaces for Admins, Mentors, Team Leads, and Developers.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="atrium-grad-green rounded-3xl p-5 text-white min-h-[168px] flex flex-col justify-between shadow-xs">
              <span className="text-xs font-semibold">Team Health</span>
              <div>
                <p className="atrium-dot-num text-5xl font-bold leading-none">98</p>
                <span className="mt-2 inline-flex rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#15803d]">
                  On track
                </span>
              </div>
            </div>
            <div className="atrium-grad-orange rounded-3xl p-5 text-white min-h-[168px] flex flex-col justify-between shadow-xs">
              <span className="text-xs font-semibold">Docs Vault</span>
              <div>
                <p className="atrium-dot-num text-4xl font-bold leading-none">PDF</p>
                <span className="mt-2 inline-flex rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#c2410c]">
                  Encrypted
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Clean Rounded-3xl Sign-In Card */}
        <section className="lg:col-span-6 flex justify-center lg:justify-end">
          <div className="w-full max-w-[420px] rounded-3xl border border-black/[0.06] dark:border-white/10 bg-white dark:bg-[#161619] p-7 sm:p-8 shadow-xs space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-white">
                Welcome back
              </h2>
              <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
                Sign in with your verified institutional email and password.
              </p>
            </div>

            {error && (
              <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <p className="text-xs font-medium text-rose-700 dark:text-rose-300 leading-snug">
                  {error}
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-medium text-[#111111] dark:text-zinc-300">
                  Work Email
                </label>
                <div className="relative flex items-center h-11 rounded-full border border-black/[0.08] dark:border-white/10 bg-[#f7f7f5] dark:bg-black/30 px-4 focus-within:border-[#111111] dark:focus-within:border-white transition-colors">
                  <Mail className="w-4 h-4 text-[#6b6b66] mr-2.5 shrink-0" />
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@collaborators.org"
                    required
                    autoComplete="email"
                    className="w-full bg-transparent text-sm text-[#111111] dark:text-white placeholder:text-[#9a9a94] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-xs font-medium text-[#111111] dark:text-zinc-300">
                  Password
                </label>
                <div className="relative flex items-center h-11 rounded-full border border-black/[0.08] dark:border-white/10 bg-[#f7f7f5] dark:bg-black/30 px-4 focus-within:border-[#111111] dark:focus-within:border-white transition-colors">
                  <Lock className="w-4 h-4 text-[#6b6b66] mr-2.5 shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="w-full bg-transparent text-sm text-[#111111] dark:text-white placeholder:text-[#9a9a94] focus:outline-none pr-8"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 text-[#6b6b66] hover:text-[#111111] dark:hover:text-white focus:outline-none cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-0.5 px-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#111111] dark:accent-white"
                  />
                  <span className="text-[#6b6b66] dark:text-zinc-400">Keep me signed in</span>
                </label>
                <a
                  href="#forgot"
                  onClick={(e) => {
                    e.preventDefault();
                    alert('Please contact your administrator to reset your password.');
                  }}
                  className="font-medium text-[#111111] dark:text-white hover:underline"
                >
                  Forgot?
                </a>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isCheckingSession}
                className="mt-2 h-11 w-full rounded-full bg-[#111111] dark:bg-white hover:opacity-90 text-white dark:text-[#111111] text-xs font-semibold flex items-center justify-center gap-2 transition-opacity cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="border-t border-black/[0.06] dark:border-white/10 pt-4 text-xs text-[#6b6b66] dark:text-zinc-400 flex items-center justify-between">
              <span>Taking an assessment?</span>
              <Link to="/exam-portal" className="font-semibold text-[#111111] dark:text-white hover:underline">
                Exam Portal →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="px-5 sm:px-8 lg:px-12 pb-5 text-center text-[11px] text-[#6b6b66] dark:text-zinc-500">
        © 2026 Collaborators · Software Development Cell · RBCET
      </footer>
    </div>
  );
};
