import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useAuthStore } from './authStore';
import { apiClient } from '@/services/api/client';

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

  // Check if session already exists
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
    <div className="relative w-full h-[100dvh] max-h-[100dvh] bg-[#eef1eb] flex flex-col justify-between selection:bg-teal-100 selection:text-teal-900 font-sans overflow-hidden px-6 sm:px-10 lg:px-16 xl:px-20 py-4 sm:py-6">
      
      {/* Background Soft Atmospheric Ambient Glows & Sweeping Waves */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-80 sm:w-96 h-80 sm:h-96 rounded-full bg-teal-200/40 blur-3xl" />
        <div className="absolute top-1/4 left-1/3 w-[32rem] sm:w-[40rem] h-[32rem] sm:h-[40rem] rounded-full bg-sky-200/35 blur-3xl" />
        <div className="absolute top-10 right-10 w-80 sm:w-96 h-80 sm:h-96 rounded-full bg-cyan-100/50 blur-2xl" />

        {/* Ambient bottom sweeping waves */}
        <svg
          className="absolute bottom-0 left-0 w-full h-44 sm:h-64 pointer-events-none opacity-80"
          viewBox="0 0 1440 320"
          fill="none"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0,192L48,197.3C96,203,192,213,288,197.3C384,181,480,139,576,144C672,149,768,203,864,213.3C960,224,1056,192,1152,165.3C1248,139,1344,117,1392,106.7L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
            fill="url(#waveRefined1)"
          />
          <path
            d="M0,256L48,240C96,224,192,192,288,186.7C384,181,480,203,576,213.3C672,224,768,224,864,202.7C960,181,1056,139,1152,138.7C1248,139,1344,181,1392,202.7L1440,224L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
            fill="url(#waveRefined2)"
            fillOpacity="0.85"
          />
          <defs>
            <linearGradient id="waveRefined1" x1="0" y1="0" x2="1440" y2="320" gradientUnits="userSpaceOnUse">
              <stop stopColor="#99f6e4" stopOpacity="0.45" />
              <stop offset="0.5" stopColor="#dbe3dc" stopOpacity="0.55" />
              <stop offset="1" stopColor="#a5f3fc" stopOpacity="0.4" />
            </linearGradient>
            <linearGradient id="waveRefined2" x1="1440" y1="120" x2="0" y2="320" gradientUnits="userSpaceOnUse">
              <stop stopColor="#5eead4" stopOpacity="0.35" />
              <stop offset="0.6" stopColor="#2f664c" stopOpacity="0.3" />
              <stop offset="1" stopColor="#e0f2fe" stopOpacity="0.5" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Top Header: Logo & Brand ONLY */}
      <header className="relative z-10 w-full max-w-7xl mx-auto flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-3 select-none">
          <div className="flex items-center justify-center">
            <svg
              className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-sm"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="brandLogoGrad2" x1="4" y1="24" x2="44" y2="24" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#2f664c" />
                  <stop offset="0.5" stopColor="#234d39" />
                  <stop offset="1" stopColor="#234d39" />
                </linearGradient>
              </defs>
              <path
                d="M15 15C10.0294 15 6 19.0294 6 24C6 28.9706 10.0294 33 15 33C19.9706 33 24 24 24 24C24 24 28.0294 15 33 15C37.9706 15 42 19.0294 42 24C42 28.9706 37.9706 33 33 33C28.0294 33 24 24 24 24C24 24 19.9706 15 15 15Z"
                stroke="url(#brandLogoGrad2)"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-slate-900">
            Collaborators
          </span>
        </div>
      </header>

      {/* Main Grid Viewport */}
      <main className="relative z-10 w-full max-w-7xl mx-auto flex-1 flex items-center justify-center min-h-0 py-2 sm:py-4">
        <div className="w-full h-full grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-14 items-center min-h-0">
          
          {/* Left Column: Clean Enterprise Typography */}
          <div className="hidden lg:flex lg:col-span-7 flex-col justify-center space-y-4 xl:space-y-6 min-h-0 max-h-full pr-4">
            
            <div className="space-y-3 flex-shrink-0">
              <div className="inline-flex items-center space-x-2">
                <span className="w-5 h-0.5 bg-teal-500 rounded-full" />
                <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
                  The Workspace for Teams That Build
                </span>
              </div>
              <h1 className="font-display text-4xl lg:text-[46px] xl:text-[54px] 2xl:text-[60px] font-normal tracking-[-0.02em] text-slate-900 leading-[1.1]">
                Great work happens
                <br />
                <span className="italic text-[#234d39]">
                  when teams move together.
                </span>
              </h1>
              <p className="text-base xl:text-lg text-slate-600 leading-relaxed font-normal max-w-xl">
                Bring your people, projects, and everyday tasks into one connected workspace. Plan clearly, collaborate smoothly, and deliver together on time.
              </p>
            </div>

          </div>

          {/* Right Column: Prominent Clay Login Card */}
          <div className="w-full lg:col-span-5 flex justify-center lg:justify-end min-h-0">
            <div className="w-full max-w-[440px] xl:max-w-[480px] 2xl:max-w-[490px] clay-auth-card p-7 sm:p-9 xl:p-11 flex flex-col justify-center min-h-0">
              
              {/* Card Heading */}
              <div className="mb-6 space-y-1">
                <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500 block">
                  Your Workspace, Together
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-slate-900 tracking-tight">
                  Welcome back.
                </h2>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-4 p-2.5 sm:p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start space-x-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs font-medium text-rose-700 leading-snug">
                    {error}
                  </p>
                </div>
              )}

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Work Email Field */}
                <div className="space-y-1.5">
                  <label htmlFor="email" className="block text-xs sm:text-[13px] font-semibold text-slate-700 pl-1">
                    Work email
                  </label>
                  <div className="clay-pill-input relative flex items-center px-4 h-12 sm:h-13 xl:h-14">
                    <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 mr-3 flex-shrink-0" />
                    <input
                      type="email"
                      id="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      required
                      autoComplete="email"
                      className="w-full bg-transparent text-sm sm:text-base text-slate-800 placeholder-slate-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-1.5">
                  <label htmlFor="password" className="block text-xs sm:text-[13px] font-semibold text-slate-700 pl-1">
                    Password
                  </label>
                  <div className="clay-pill-input relative flex items-center px-4 h-12 sm:h-13 xl:h-14">
                    <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 mr-3 flex-shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      autoComplete="current-password"
                      className="w-full bg-transparent text-sm sm:text-base text-slate-800 placeholder-slate-400 focus:outline-none pr-8"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Eye className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between text-xs sm:text-[13px] pt-1">
                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 focus:ring-offset-0"
                    />
                    <span className="text-slate-600 font-medium">Remember me</span>
                  </label>
                  <a
                    href="#forgot"
                    onClick={(e) => {
                      e.preventDefault();
                      alert('Please contact your administrator to reset credentials.');
                    }}
                    className="font-semibold text-teal-600 hover:text-teal-700 transition-colors"
                  >
                    Forgot password?
                  </a>
                </div>

                {/* Sign in to workspace Action Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || isCheckingSession}
                  className="w-full clay-pill-btn-primary px-6 flex items-center justify-center space-x-2 text-white font-bold text-sm sm:text-base tracking-wide cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2 h-12 sm:h-13 xl:h-14"
                >
                  {isSubmitting ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Signing in...</span>
                    </div>
                  ) : (
                    <>
                      <span>Sign in to workspace</span>
                      <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Minimalist Zero-Trust Notice */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto flex items-center justify-center py-1 text-center text-xs text-slate-400 font-medium flex-shrink-0">
        © 2026 Collaborators Inc. All rights reserved. Zero-trust authenticated workspace.
      </footer>
    </div>
  );
};
