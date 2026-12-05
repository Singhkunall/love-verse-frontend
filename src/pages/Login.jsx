import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Heart, Smartphone, Eye, EyeOff, Loader2 } from 'lucide-react';
import brandConfig from '../utils/brandConfig';

const Login = () => {
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [inlineError, setInlineError] = useState('');
  const [forgotNotice, setForgotNotice] = useState(false);

  // Auto redirect if session token exists
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) navigate('/dashboard');
  }, [navigate]);

  // Listen for native Android Google Sign-In picker result
  useEffect(() => {
    const handleNativeGoogleToken = async (e) => {
      const { idToken, errorCode } = e.detail || {};
      if (idToken) {
        await submitGoogleAuth({ credential: idToken });
      } else if (errorCode !== undefined) {
        setIsGoogleLoading(false);
        if (errorCode === 12501) {
          toast('Google Sign-In cancelled');
        } else {
          openBrowserGoogleOAuth();
        }
      }
    };
    window.addEventListener('love_verse_google_token', handleNativeGoogleToken);
    return () => window.removeEventListener('love_verse_google_token', handleNativeGoogleToken);
  }, []);

  const submitGoogleAuth = async (payload) => {
    setInlineError('');
    setIsGoogleLoading(true);
    try {
      const response = await fetch('https://love-verse-backend.onrender.com/api/auth/google-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (response.ok && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        toast.success(`Welcome back, ${data.name}`);
        navigate('/dashboard');
      } else {
        setInlineError(data.message || 'Google sign-in failed. Please try again.');
      }
    } catch (error) {
      console.error('Google Login Error:', error);
      setInlineError('Could not connect to server. Please try again.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const webGoogleLogin = useGoogleLogin({
    onSuccess: (tokenResponse) => {
      if (tokenResponse?.access_token) {
        submitGoogleAuth({ accessToken: tokenResponse.access_token });
      } else {
        setIsGoogleLoading(false);
        setInlineError('Google sign-in did not return a token.');
      }
    },
    onError: () => {
      setIsGoogleLoading(false);
      setInlineError('Google sign-in was cancelled or blocked.');
    },
  });

  const openBrowserGoogleOAuth = async () => {
    const clientId = brandConfig.googleClientId;
    const redirectUri = encodeURIComponent('https://love-verse-backend.onrender.com/api/auth/google-callback');
    const scope = encodeURIComponent('openid email profile');
    const oauthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=mobile&prompt=select_account`;
    try {
      await Browser.open({ url: oauthUrl });
    } catch (err) {
      console.error('Browser Google OAuth error:', err);
      setInlineError('Could not open Google Sign-In.');
    }
  };

  const handleGoogleClick = async () => {
    setInlineError('');
    setForgotNotice(false);
    setIsGoogleLoading(true);
    if (Capacitor.isNativePlatform()) {
      if (typeof window !== 'undefined' && window.LoveVerseGoogleAuth?.signIn) {
        window.LoveVerseGoogleAuth.signIn();
      } else {
        setIsGoogleLoading(false);
        await openBrowserGoogleOAuth();
      }
    } else {
      webGoogleLogin();
    }
  };

  const handleDirectSubmit = async (e) => {
    e.preventDefault();
    setInlineError('');
    setForgotNotice(false);

    const userEmail = email.trim().toLowerCase();
    const userName = name.trim();

    if (authMode === 'signup' && !userName) {
      setInlineError('Please enter your full name.');
      return;
    }
    if (!userEmail || !password) {
      setInlineError('Please enter your email and password.');
      return;
    }
    if (authMode === 'signup' && password.length < 6) {
      setInlineError('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('https://love-verse-backend.onrender.com/api/auth/google-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          mode: authMode,
          ...(authMode === 'signup' ? { name: userName } : {}),
          email: userEmail,
          password,
          keepSignedIn,
          picture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(userName || userEmail.split('@')[0])}`,
        }),
      });

      const data = await response.json();
      if (response.ok && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        toast.success(`Welcome, ${data.name}`);
        navigate('/dashboard');
      } else {
        setInlineError(data.message || 'Incorrect email or password.');
      }
    } catch (err) {
      console.error('Login fetch error:', err);
      setInlineError('Unable to reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = (mode) => {
    setAuthMode(mode);
    setInlineError('');
    setForgotNotice(false);
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col lg:flex-row font-sans antialiased">
      {/* LEFT PANEL: Desktop only (hidden on phones so the form fills the screen) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#180829] overflow-hidden flex-col justify-between p-10">
        {/* Brand */}
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center shadow-lg shadow-rose-500/25">
            <Heart size={18} className="text-white fill-white" />
          </div>
          <span className="font-serif italic font-black text-white text-2xl tracking-tight">
            {brandConfig.appName}
          </span>
        </div>

        {/* Clean Simpler Heart Illustration + Purposeful Headline */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 space-y-6">
          <div className="w-64 h-64">
            <svg viewBox="0 0 240 240" className="w-full h-full drop-shadow-[0_12px_40px_rgba(244,63,94,0.35)]">
              <defs>
                <linearGradient id="cleanHeartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fb7185" />
                  <stop offset="100%" stopColor="#e11d48" />
                </linearGradient>
              </defs>
              <path
                d="M120 202 C110 202 32 145 32 84 C32 50 58 26 88 26 C104 26 115 35 120 46 C125 35 136 26 152 26 C182 26 208 50 208 84 C208 145 130 202 120 202 Z"
                fill="url(#cleanHeartGrad)"
              />
              <path
                d="M96 144 C96 128 104 118 111 118 C117 118 122 128 122 144 L120 172 L98 172 Z"
                fill="#180829"
                opacity="0.85"
              />
              <circle cx="109" cy="107" r="7" fill="#180829" opacity="0.85" />
              <path
                d="M124 146 C124 132 131 122 137 122 C143 122 148 132 148 146 L146 172 L126 172 Z"
                fill="#180829"
                opacity="0.85"
              />
              <circle cx="136" cy="111" r="6.5" fill="#180829" opacity="0.85" />
            </svg>
          </div>
          <div className="space-y-2 max-w-sm">
            <h2 className="text-2xl font-bold text-white tracking-tight">
              A private space for the two of you.
            </h2>
            <p className="text-sm text-pink-100/75 leading-relaxed">
              Messages, calls, watch parties, and shared memories in one quiet place.
            </p>
          </div>
        </div>

        {/* Bottom Android App Link */}
        <div className="relative z-10 flex items-center justify-between text-xs text-pink-200/80">
          <span>{brandConfig.appName}</span>
          <a
            href="/LoveVerse.apk"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <Smartphone size={14} />
            <span>Get Android App</span>
          </a>
        </div>
      </div>

      {/* RIGHT PANEL: Full-screen on phones, clean centered auth form on desktop */}
      <div className="w-full lg:w-1/2 min-h-screen flex flex-col justify-between bg-white px-5 py-6 sm:px-10">
        {/* Mobile-only Header */}
        <div className="flex lg:hidden items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center shadow-sm">
              <Heart size={16} className="text-white fill-white" />
            </div>
            <span className="font-serif italic font-black text-rose-600 text-xl tracking-tight">
              {brandConfig.appName}
            </span>
          </div>
          <a
            href="/LoveVerse.apk"
            className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-rose-50 border border-rose-100 text-xs font-semibold text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <Smartphone size={13} className="text-rose-600" />
            <span>Android APK</span>
          </a>
        </div>

        <div className="flex-1 flex items-center justify-center py-4">
          <div className="w-full max-w-[400px] space-y-5">
            {/* Heading + Subtitle */}
            <div className="space-y-1 text-center lg:text-left">
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                {authMode === 'signin' ? 'Welcome back' : 'Create your account'}
              </h1>
              <p className="text-sm text-gray-600">
                {authMode === 'signin'
                  ? 'Sign in to continue to your shared space.'
                  : 'Set up your private space in seconds.'}
              </p>
            </div>

            {/* Segmented Mode Switcher */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-gray-100 border border-gray-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`min-h-[38px] rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                  authMode === 'signin' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`min-h-[38px] rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                  authMode === 'signup' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Create account
              </button>
            </div>

            {/* Full-Width Continue with Google Button */}
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={isGoogleLoading || isSubmitting}
              className="w-full min-h-[44px] px-4 rounded-xl bg-white hover:bg-gray-50 border border-gray-300 text-gray-800 font-semibold text-sm shadow-xs active:scale-[0.99] transition-all flex items-center justify-center gap-3 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              {isGoogleLoading ? (
                <Loader2 size={18} className="animate-spin text-gray-600" />
              ) : (
                <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
                </svg>
              )}
              <span>Continue with Google</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs font-medium text-gray-600">
                {authMode === 'signin' ? 'or sign in with email' : 'or sign up with email'}
              </span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            {/* Email & Password Form */}
            <form onSubmit={handleDirectSubmit} className="space-y-4" noValidate>
              {authMode === 'signup' && (
                <div className="space-y-1.5">
                  <label htmlFor="login-name" className="block text-xs font-semibold text-gray-700">
                    Full Name
                  </label>
                  <input
                    id="login-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    required
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 placeholder-gray-400 outline-none transition-all focus-visible:border-rose-500 focus-visible:ring-2 focus-visible:ring-rose-500/30"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-xs font-semibold text-gray-700">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (inlineError) setInlineError('');
                  }}
                  placeholder="you@example.com"
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 placeholder-gray-400 outline-none transition-all focus-visible:border-rose-500 focus-visible:ring-2 focus-visible:ring-rose-500/30"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-gray-700">
                    Password
                  </label>
                  {authMode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => setForgotNotice((prev) => !prev)}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (inlineError) setInlineError('');
                    }}
                    placeholder={authMode === 'signin' ? 'Enter your password' : 'Minimum 6 characters'}
                    required
                    minLength={authMode === 'signup' ? 6 : undefined}
                    className="w-full min-h-[44px] px-3.5 pr-11 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 placeholder-gray-400 outline-none transition-all focus-visible:border-rose-500 focus-visible:ring-2 focus-visible:ring-rose-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {forgotNotice && authMode === 'signin' && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-gray-700 leading-relaxed">
                  If you signed up with Google, click <strong>Continue with Google</strong> above. Otherwise, contact{' '}
                  <span className="font-semibold text-rose-700">{brandConfig.supportEmail}</span> for a reset.
                </div>
              )}

              {inlineError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {inlineError}
                </p>
              )}

              {authMode === 'signin' && (
                <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={keepSignedIn}
                    onChange={(e) => setKeepSignedIn(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-rose-600 accent-rose-600 focus-visible:ring-2 focus-visible:ring-rose-500"
                  />
                  <span>Keep me signed in</span>
                </label>
              )}

              <button
                type="submit"
                disabled={isSubmitting || isGoogleLoading}
                className="w-full min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 font-semibold text-sm text-white shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
              >
                {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                <span>
                  {isSubmitting
                    ? authMode === 'signin'
                      ? 'Signing in...'
                      : 'Creating account...'
                    : authMode === 'signin'
                    ? 'Sign in'
                    : 'Create an account'}
                </span>
              </button>
            </form>

            {/* Calm Legal Text (no awkward "service" line wrap, darker accessible grey) */}
            <div className="space-y-2 text-center pt-1">
              <p className="text-[11px] text-gray-600 leading-relaxed">
                By continuing, you agree to our{' '}
                <Link
                  to="/terms"
                  className="text-gray-800 underline underline-offset-2 hover:text-rose-600 whitespace-nowrap"
                >
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link
                  to="/privacy"
                  className="text-gray-800 underline underline-offset-2 hover:text-rose-600 whitespace-nowrap"
                >
                  Privacy Policy
                </Link>
                .
              </p>
              <p className="text-xs text-gray-600">
                {authMode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => switchMode(authMode === 'signin' ? 'signup' : 'signin')}
                  className="text-rose-600 font-semibold underline underline-offset-2 hover:text-rose-700 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  {authMode === 'signin' ? 'Create an account' : 'Sign in'}
                </button>
              </p>
            </div>
          </div>
        </div>

        <div className="h-2 lg:h-0" />
      </div>
    </div>
  );
};

export default Login;
