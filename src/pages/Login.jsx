import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Heart, Smartphone, ArrowRight } from 'lucide-react';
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
    <div className="min-h-screen bg-[#fff0f3] text-gray-900 flex flex-col font-sans antialiased">
      {/* Top Bar matching Dashboard header */}
      <header className="w-full max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center shadow-md shadow-rose-200">
            <Heart size={18} className="text-white fill-white" />
          </div>
          <span className="font-serif italic font-black text-rose-600 text-2xl tracking-tight">
            {brandConfig.appName}
          </span>
        </div>

        <a
          href="/LoveVerse.apk"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-rose-50 border border-rose-100 text-xs font-bold text-gray-700 shadow-sm transition-colors"
        >
          <Smartphone size={14} className="text-rose-500" />
          <span>Get Android App</span>
        </a>
      </header>

      {/* Centered Auth Card matching Dashboard light aesthetic */}
      <main className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-[420px] bg-white/95 backdrop-blur-xl border border-rose-100 rounded-3xl p-7 sm:p-9 shadow-[0_20px_60px_rgba(244,63,94,0.08)] space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">Sign in</h1>
            <p className="text-xs text-gray-500 font-medium">
              Enter your sanctuary or continue with Google
            </p>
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
                <span>Continue with Google</span>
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
                  width="348"
                  text="continue_with"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-rose-100" />
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-rose-100" />
          </div>

          {/* Email & Password Form */}
          <form onSubmit={handleDirectLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700">Full name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#fff9f6] border border-rose-100 focus:border-rose-400 focus:ring-2 focus:ring-rose-100 text-sm text-gray-900 placeholder-gray-400 font-medium outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#fff9f6] border border-rose-100 focus:border-rose-400 focus:ring-2 focus:ring-rose-100 text-sm text-gray-900 placeholder-gray-400 font-medium outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
                minLength={6}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#fff9f6] border border-rose-100 focus:border-rose-400 focus:ring-2 focus:ring-rose-100 text-sm text-gray-900 placeholder-gray-400 font-medium outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 font-bold text-sm text-white shadow-md shadow-rose-200 transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-60 active:scale-[0.99]"
            >
              <span>{isSubmitting ? 'Signing in...' : 'Continue'}</span>
              <ArrowRight size={15} />
            </button>
          </form>
        </div>
      </main>

      {/* Clean Footer */}
      <footer className="py-5 px-6 text-center text-xs text-gray-500 flex items-center justify-center gap-4">
        <Link to="/privacy" className="hover:text-rose-600 transition-colors font-medium">
          Privacy Policy
        </Link>
        <span className="text-rose-200">•</span>
        <Link to="/terms" className="hover:text-rose-600 transition-colors font-medium">
          Terms of Service
        </Link>
      </footer>
    </div>
  );
};

export default Login;
