import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { ArrowRight, Smartphone, ShieldCheck, Video, MessageSquare, Lock } from 'lucide-react';
import brandConfig from '../utils/brandConfig';

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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
        await handleGoogleSuccess({ credential: idToken });
      } else if (errorCode !== undefined) {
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

  const handleGoogleSuccess = async (credentialResponse) => {
    const loadId = toast.loading('Signing in...');
    try {
      const token = credentialResponse?.credential;
      if (!token) throw new Error('Google credential not received');

      const response = await fetch('https://love-verse-backend.onrender.com/api/auth/google-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          credential: token
        })
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        toast.success(`Welcome back, ${data.name}`, { id: loadId });
        navigate('/dashboard');
      } else {
        throw new Error('Server returned ' + response.status);
      }
    } catch (error) {
      console.error('Google Login Error:', error);
      toast.error('Google Sign-In failed. Please try email & password.', { id: loadId });
    }
  };

  const openBrowserGoogleOAuth = async () => {
    const clientId = brandConfig.googleClientId;
    const redirectUri = encodeURIComponent('https://love-verse-backend.onrender.com/api/auth/google-callback');
    const scope = encodeURIComponent('openid email profile');
    const oauthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=mobile&prompt=select_account`;
    try {
      await Browser.open({ url: oauthUrl });
    } catch (err) {
      console.error('Browser Google OAuth error:', err);
      toast.error('Could not open Google Sign-In');
    }
  };

  const handleNativeGoogleLogin = async () => {
    if (typeof window !== 'undefined' && window.LoveVerseGoogleAuth?.signIn) {
      window.LoveVerseGoogleAuth.signIn();
    } else {
      await openBrowserGoogleOAuth();
    }
  };

  const handleDirectLogin = async (e) => {
    e.preventDefault();
    if (!email || !name || !password) {
      toast.error('Please enter your name, email, and password.');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    const loadId = toast.loading('Signing in...');
    const userEmail = email.trim().toLowerCase();
    const userName = name.trim();

    try {
      const response = await fetch('https://love-verse-backend.onrender.com/api/auth/google-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: userName,
          email: userEmail,
          password,
          picture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(userName)}`
        })
      });

      const data = await response.json();
      if (response.ok && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        toast.success(`Welcome back, ${data.name}`, { id: loadId });
        navigate('/dashboard');
        return;
      } else {
        toast.error(data.message || 'Invalid credentials.', { id: loadId });
      }
    } catch (err) {
      console.error('Login fetch error:', err);
      toast.error('Server unreachable. Please try again.', { id: loadId });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col font-sans antialiased selection:bg-rose-500/30 selection:text-rose-200 relative overflow-hidden">
      {/* Subtle architectural radial glow & hairline grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.15]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />
      <div className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[900px] h-[420px] bg-rose-600/10 blur-[140px] rounded-full" />

      {/* Top Navigation Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shadow-inner">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-white">{brandConfig.appName}</span>
        </div>

        <div className="flex items-center gap-5 text-xs text-zinc-400">
          <Link to="/privacy" className="hidden sm:inline hover:text-zinc-200 transition-colors">
            Privacy
          </Link>
          <Link to="/terms" className="hidden sm:inline hover:text-zinc-200 transition-colors">
            Terms
          </Link>
          <a
            href="/LoveVerse.apk"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-medium transition-colors"
          >
            <Smartphone size={13} className="text-rose-400" />
            <span>Android APK</span>
          </a>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column: Clean Product Architecture Overview (Desktop) */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-center space-y-8 pr-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Private two-person workspace</span>
            </div>
            <h1 className="text-4xl xl:text-5xl font-semibold tracking-tight text-white leading-[1.12]">
              Built for two.<br />
              <span className="text-zinc-400">Private by default.</span>
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
              Real-time messaging, synchronized 1080p watch parties, HD voice and video calls, and native Android home-screen widgets in one focused space.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 max-w-md">
            <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex items-start gap-3">
              <Video size={16} className="text-rose-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-zinc-200">Synchronized Watch Party</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">Low-latency screen share, YouTube sync, and live camera PIP.</div>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex items-start gap-3">
              <MessageSquare size={16} className="text-rose-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-zinc-200">Real-Time Chat & 24h Disappearing Mode</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">Voice notes, media sharing, reactions, and automatic TTL expiry.</div>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex items-start gap-3">
              <ShieldCheck size={16} className="text-rose-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-zinc-200">JWT Authenticated & Native Android Sync</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">Verified Google OAuth, PIN lock, and live widget battery & photo sync.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Focused Sign-In Card */}
        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <div className="w-full max-w-[400px] bg-zinc-950/90 border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold tracking-tight text-white">Sign in to {brandConfig.appName}</h2>
              <p className="text-xs text-zinc-400">
                Continue with Google or sign in with your email and password.
              </p>
            </div>

            {/* Primary Google Auth */}
            <div className="flex justify-center">
              {Capacitor.isNativePlatform() ? (
                <button
                  type="button"
                  onClick={handleNativeGoogleLogin}
                  className="w-full py-2.5 px-4 rounded-lg bg-white text-zinc-950 font-medium text-sm hover:bg-zinc-100 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
                  </svg>
                  <span>Continue with Google</span>
                </button>
              ) : (
                <div className="w-full flex justify-center">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => toast.error('Google Sign-In failed. Please use email & password below.')}
                    useOneTap
                    theme="filled_black"
                    shape="rectangular"
                    size="large"
                    width="336"
                    text="continue_with"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-zinc-800" />
              <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">or</span>
              <div className="flex-1 h-px bg-zinc-800" />
            </div>

            {/* Email & Password Form */}
            <form onSubmit={handleDirectLogin} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">Full name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 text-sm text-white placeholder-zinc-600 outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 text-sm text-white placeholder-zinc-600 outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  required
                  minLength={6}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 text-sm text-white placeholder-zinc-600 outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 font-medium text-sm text-white transition-colors flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
              >
                <span>{isSubmitting ? 'Signing in...' : 'Continue'}</span>
                <ArrowRight size={15} />
              </button>
            </form>

            <p className="text-[11px] text-zinc-500 text-center leading-relaxed pt-1 flex items-center justify-center gap-1.5">
              <Lock size={11} className="text-zinc-500 shrink-0" />
              <span>
                By continuing, you agree to our{' '}
                <Link to="/terms" className="text-zinc-300 hover:text-white underline underline-offset-2">
                  Terms
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="text-zinc-300 hover:text-white underline underline-offset-2">
                  Privacy Policy
                </Link>
                .
              </span>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
