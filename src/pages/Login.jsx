import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Heart, Smartphone, Eye, EyeOff } from 'lucide-react';
import brandConfig from '../utils/brandConfig';

const Login = () => {
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    const loadId = toast.loading(authMode === 'signup' ? 'Creating account...' : 'Signing in...');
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
        toast.success(`Welcome, ${data.name}`, { id: loadId });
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
    <div className="min-h-screen bg-white text-gray-900 flex flex-col lg:flex-row font-sans antialiased">
      {/* LEFT HALF: Brand + Couple Heart Portal Artwork (Desktop Split) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#180829] overflow-hidden flex-col justify-between p-10">
        {/* Top-left Brand */}
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center shadow-lg shadow-rose-500/30">
            <Heart size={18} className="text-white fill-white" />
          </div>
          <span className="font-serif italic font-black text-white text-2xl tracking-tight">
            {brandConfig.appName}
          </span>
        </div>

        {/* Center Couple Silhouette Heart Portal SVG (from original app login) */}
        <div className="relative z-10 flex-1 flex items-center justify-center">
          <div className="w-[380px] h-[380px] xl:w-[440px] xl:h-[440px]">
            <svg viewBox="0 0 300 300" className="w-full h-full drop-shadow-[0_0_55px_rgba(255,42,109,0.45)]">
              <defs>
                <linearGradient id="portalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ff2a6d" stopOpacity="0.9" />
                  <stop offset="50%" stopColor="#d91b5c" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#2a083b" stopOpacity="0.95" />
                </linearGradient>
                <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffb3c6" stopOpacity="1" />
                  <stop offset="60%" stopColor="#ff2a6d" stopOpacity="0.75" />
                  <stop offset="100%" stopColor="#2a083b" stopOpacity="0" />
                </radialGradient>
              </defs>

              <path
                d="M150,245 C140,245 45,175 45,100 C45,55 85,25 125,25 C140,25 148,35 150,45 C152,35 160,25 175,25 C215,25 255,55 255,100 C255,175 160,245 150,245 Z"
                fill="url(#portalGrad)"
                stroke="#ff7597"
                strokeWidth="2.5"
              />
              <circle cx="150" cy="115" r="45" fill="url(#sunGlow)" />
              <circle cx="115" cy="95" r="2.5" fill="#ffffff" opacity="0.8" />
              <circle cx="185" cy="85" r="2" fill="#ffffff" opacity="0.7" />
              <circle cx="165" cy="65" r="1.5" fill="#ffffff" opacity="0.9" />
              <circle cx="130" cy="120" r="1.5" fill="#ffffff" opacity="0.6" />
              <path d="M 75,210 Q 150,192 225,210 L 210,245 L 90,245 Z" fill="#0d0415" />
              <path
                d="M 135,190 C 135,175 140,165 145,165 C 150,165 152,175 152,190 L 150,208 L 136,208 Z"
                fill="#06010a"
              />
              <circle cx="142.5" cy="160" r="6.5" fill="#06010a" />
              <path
                d="M 155,187 C 155,176 161,168 166,168 C 171,168 176,176 176,187 L 174,208 L 155,208 Z"
                fill="#06010a"
              />
              <circle cx="165.5" cy="162" r="6" fill="#06010a" />
              <path d="M 161,163 Q 172,170 170,182" stroke="#06010a" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Bottom subtle Android APK link */}
        <div className="relative z-10 flex items-center justify-between text-xs text-pink-200/70">
          <span>{brandConfig.appName} • Private Couple Sanctuary</span>
          <a
            href="/LoveVerse.apk"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
          >
            <Smartphone size={13} />
            <span>Get Android App</span>
          </a>
        </div>
      </div>

      {/* RIGHT HALF: Clean White Auth Form (Matches Avid Reference) */}
      <div className="w-full lg:w-1/2 min-h-screen flex flex-col justify-between bg-[#fff0f3] lg:bg-white px-5 py-6 sm:px-10">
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
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-rose-100 text-[11px] font-bold text-gray-700"
          >
            <Smartphone size={12} className="text-rose-500" />
            <span>APK</span>
          </a>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-[390px] bg-white lg:bg-transparent rounded-3xl lg:rounded-none p-6 sm:p-8 lg:p-0 shadow-xl lg:shadow-none border border-rose-100 lg:border-none space-y-5">
            <h1 className="text-2xl font-black text-gray-900 text-center tracking-tight">
              {authMode === 'signin' ? 'Sign in to your account' : 'Create an account'}
            </h1>

            {/* Segmented Mode Switcher (Matches Reference) */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-gray-100 border border-gray-200/70 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAuthMode('signin')}
                className={`py-2 rounded-lg transition-all ${
                  authMode === 'signin' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`py-2 rounded-lg transition-all ${
                  authMode === 'signup' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Create account
              </button>
            </div>

            {/* Google Sign-In */}
            <div className="flex justify-center">
              {Capacitor.isNativePlatform() ? (
                <button
                  type="button"
                  onClick={handleNativeGoogleLogin}
                  className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 font-semibold text-sm shadow-xs active:scale-[0.99] transition-all flex items-center justify-center gap-2.5"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
                  </svg>
                  <span>Sign in with Google</span>
                </button>
              ) : (
                <div className="w-full flex justify-center">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => toast.error('Google Sign-In failed. Please use email & password below.')}
                    useOneTap
                    theme="outline"
                    shape="rectangular"
                    size="large"
                    width="390"
                    text="signin_with"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs font-medium text-gray-400">or</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            {/* Form */}
            <form onSubmit={handleDirectLogin} className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-gray-700">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Smith"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-gray-200 focus:border-rose-400 focus:ring-2 focus:ring-rose-100 text-sm text-gray-900 placeholder-gray-400 outline-none transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-gray-700">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-gray-200 focus:border-rose-400 focus:ring-2 focus:ring-rose-100 text-sm text-gray-900 placeholder-gray-400 outline-none transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-gray-700">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                    minLength={6}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white border border-gray-200 focus:border-rose-400 focus:ring-2 focus:ring-rose-100 text-sm text-gray-900 placeholder-gray-400 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 font-semibold text-sm text-white shadow-sm transition-all disabled:opacity-60 mt-1"
              >
                {isSubmitting
                  ? 'Please wait...'
                  : authMode === 'signin'
                  ? 'Sign in'
                  : 'Create an account'}
              </button>
            </form>

            {/* Legal & Switch Link (Matches Reference) */}
            <div className="space-y-2 text-center text-xs text-gray-500 pt-1">
              <p>
                By continuing, I agree to {brandConfig.appName}&apos;s{' '}
                <Link to="/privacy" className="text-gray-800 underline underline-offset-2 hover:text-rose-600">
                  Privacy policy
                </Link>{' '}
                and{' '}
                <Link to="/terms" className="text-gray-800 underline underline-offset-2 hover:text-rose-600">
                  Terms of service
                </Link>
              </p>
              <p>
                {authMode === 'signin' ? "Don't have an account? " : 'Already have one? '}
                <button
                  type="button"
                  onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
                  className="text-rose-600 font-semibold underline underline-offset-2 hover:text-rose-700"
                >
                  {authMode === 'signin' ? 'Create an account' : 'Log in'}
                </button>
              </p>
            </div>
          </div>
        </div>

        <div className="h-4 lg:h-0" />
      </div>
    </div>
  );
};

export default Login;
