import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { User, Mail, ArrowRight, Heart, Shield, Zap, Lock, Sparkles } from 'lucide-react';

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
        // 12501 = user cancelled; 10 = SHA-1 mismatch (fallback to Chrome Custom Tab)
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
    const loadId = toast.loading('Signing into Love-Verse... ❤️');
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
        toast.success(`Welcome back, ${data.name}! ✨`, { id: loadId });
        navigate('/dashboard');
      } else {
        throw new Error('Server returned ' + response.status);
      }
    } catch (error) {
      console.error('Google Login Error:', error);
      toast.error('Google Login Failed! Try direct login below ❤️', { id: loadId });
    }
  };

  const openBrowserGoogleOAuth = async () => {
    const clientId = '36124091072-k7t809qm7ttdvjf0c306qmblbvlqo622.apps.googleusercontent.com';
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
      toast.error("Please enter Name, Email, and Password!");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters!");
      return;
    }

    setIsSubmitting(true);
    const loadId = toast.loading('Entering Love-Verse... ❤️');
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
        toast.success(`Welcome back, ${data.name}! ✨`, { id: loadId });
        navigate('/dashboard');
        return;
      } else {
        toast.error(data.message || 'Login failed! Please check your credentials.', { id: loadId });
      }
    } catch (err) {
      console.error("Login fetch error:", err);
      toast.error('Server unreachable. Please try again in a moment!', { id: loadId });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0314] text-white flex flex-col justify-between p-4 md:p-6 relative overflow-hidden select-none safe-top safe-bottom font-sans">

      {/* Romantic Sunset Arch & Ambient Glows */}
      <div className="absolute top-0 right-0 w-[320px] md:w-[450px] h-[320px] md:h-[450px] pointer-events-none opacity-40 md:opacity-60 bg-gradient-to-bl from-pink-600/30 via-rose-500/20 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-[300px] h-[300px] pointer-events-none opacity-30 bg-gradient-to-tr from-purple-800/30 to-pink-600/20 rounded-full blur-3xl" />

      {/* Couple Silhouette Heart Archway Graphic (Matches reference screenshot) */}
      <div className="absolute -top-4 -right-4 w-72 md:w-[420px] h-72 md:h-[420px] pointer-events-none z-0 opacity-80 md:opacity-95">
        <svg viewBox="0 0 300 300" className="w-full h-full drop-shadow-[0_0_35px_rgba(255,42,109,0.45)]">
          <defs>
            <linearGradient id="portalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff2a6d" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#d91b5c" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#2a083b" stopOpacity="0.95" />
            </linearGradient>
            <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffb3c6" stopOpacity="1" />
              <stop offset="60%" stopColor="#ff2a6d" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#2a083b" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Heart Archway Outer Portal */}
          <path
            d="M 150,265 C 80,200 35,145 35,100 C 35,55 70,30 110,30 C 133,30 145,42 150,52 C 155,42 167,30 190,30 C 230,30 265,55 265,100 C 265,145 220,200 150,265 Z"
            fill="url(#portalGrad)"
            stroke="#ff5e91"
            strokeWidth="3.5"
            strokeOpacity="0.7"
          />

          {/* Inner Glowing Romantic Sun */}
          <circle cx="150" cy="105" r="48" fill="url(#sunGlow)" className="animate-pulse" />

          {/* Floating Sparkles inside Arch */}
          <circle cx="125" cy="75" r="3" fill="#ffffff" opacity="0.9" />
          <circle cx="178" cy="90" r="2.5" fill="#ffd1dc" opacity="0.95" />
          <circle cx="110" cy="115" r="2" fill="#ffffff" opacity="0.8" />
          <circle cx="190" cy="130" r="3" fill="#ffb3c6" opacity="0.85" />

          {/* Couple Sitting Silhouette Ground Arc */}
          <path d="M 75,215 Q 150,188 225,215 L 225,270 L 75,270 Z" fill="#0b0314" />

          {/* Male Silhouette */}
          <path
            d="M 130,185 C 130,174 137,166 143,166 C 149,166 153,174 153,185 L 151,208 L 130,208 Z"
            fill="#06010a"
          />
          <circle cx="142.5" cy="160" r="6.5" fill="#06010a" />

          {/* Female Silhouette with Long Flowing Hair */}
          <path
            d="M 155,187 C 155,176 161,168 166,168 C 171,168 176,176 176,187 L 174,208 L 155,208 Z"
            fill="#06010a"
          />
          <circle cx="165.5" cy="162" r="6" fill="#06010a" />
          <path d="M 161,163 Q 172,170 170,182" stroke="#06010a" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* Floating Hearts Background Particles */}
      <div className="absolute inset-0 pointer-events-none opacity-15 overflow-hidden">
        {['❤️', '💖', '💗', '💓', '💕'].map((emoji, idx) => (
          <span
            key={idx}
            className="absolute text-xl animate-bounce"
            style={{
              left: `${8 + idx * 20}%`,
              top: `${15 + (idx % 3) * 25}%`,
              animationDelay: `${idx * 0.7}s`,
              animationDuration: `${2.5 + idx * 0.4}s`
            }}
          >
            {emoji}
          </span>
        ))}
      </div>

      <div className="relative z-10 w-full max-w-md mx-auto my-auto space-y-6">

        {/* Top Branding Section */}
        <div className="space-y-3 pt-2">
          {/* Logo with Green Status Dot */}
          <div className="relative w-16 h-16 bg-gradient-to-tr from-pink-600 to-rose-500 rounded-2xl flex items-center justify-center shadow-lg shadow-pink-500/30">
            <Heart size={32} className="text-white fill-white" />
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-[#0b0314] animate-pulse" />
          </div>

          <div>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight flex items-center gap-1">
              <span>Love</span>
              <span className="text-pink-500">-Verse</span>
            </h1>
            <p className="text-xs md:text-sm font-medium text-pink-200/70 mt-1 flex items-center gap-1">
              Where hearts meet digitally <Heart size={12} className="text-pink-500 fill-pink-500 inline" />
            </p>
          </div>
        </div>

        {/* Main Translucent Glass Card */}
        <div className="bg-[#180829]/70 backdrop-blur-2xl border border-pink-500/20 rounded-[2.5rem] p-6 md:p-8 shadow-[0_15px_50px_rgba(244,63,94,0.15)] space-y-6">

          {/* Card Welcome Header */}
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              Welcome back 👋
            </h2>
            <p className="text-xs text-gray-400 font-medium mt-0.5">
              Sign in to continue your journey
            </p>
          </div>

          {/* Form Inputs */}
          <form onSubmit={handleDirectLogin} className="space-y-4">
            
            {/* Input 1: Name */}
            <div className="relative flex items-center bg-[#25103a]/80 border border-pink-500/20 focus-within:border-pink-500 rounded-2xl p-1.5 transition-all">
              <div className="w-10 h-10 rounded-xl bg-pink-600/30 flex items-center justify-center shrink-0 ml-1">
                <User size={18} className="text-pink-400" />
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
                required
                className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder-gray-400 font-medium outline-none"
              />
              <User size={18} className="text-gray-500 mr-3 shrink-0" />
            </div>

            {/* Input 2: Email */}
            <div className="relative flex items-center bg-[#25103a]/80 border border-pink-500/20 focus-within:border-pink-500 rounded-2xl p-1.5 transition-all">
              <div className="w-10 h-10 rounded-xl bg-pink-600/30 flex items-center justify-center shrink-0 ml-1">
                <Mail size={18} className="text-pink-400" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                required
                className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder-gray-400 font-medium outline-none"
              />
              <Mail size={18} className="text-gray-500 mr-3 shrink-0" />
            </div>

            {/* Input 3: Password */}
            <div className="relative flex items-center bg-[#25103a]/80 border border-pink-500/20 focus-within:border-pink-500 rounded-2xl p-1.5 transition-all">
              <div className="w-10 h-10 rounded-xl bg-pink-600/30 flex items-center justify-center shrink-0 ml-1">
                <Lock size={18} className="text-pink-400" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                required
                minLength={6}
                className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder-gray-400 font-medium outline-none"
              />
              <Lock size={18} className="text-gray-500 mr-3 shrink-0" />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#ff2a6d] to-[#ff007f] hover:from-[#ff1f64] hover:to-[#e60073] font-bold text-sm text-white shadow-[0_0_25px_rgba(255,42,109,0.4)] hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-75"
            >
              <span>{isSubmitting ? 'Entering Love-Verse...' : 'Continue to Love-Verse'}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Or Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-[10px] font-bold text-gray-400 tracking-wider uppercase flex items-center gap-1">
              <Heart size={8} className="text-pink-500 fill-pink-500" /> OR CONTINUE WITH
            </span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Google Sign-in Container */}
          <div className="flex justify-center min-h-[44px]">
            {Capacitor.isNativePlatform() ? (
              <button
                type="button"
                onClick={handleNativeGoogleLogin}
                className="w-full py-3.5 px-5 rounded-full bg-white text-gray-900 font-bold text-sm shadow-lg hover:bg-gray-100 active:scale-[0.98] transition-all flex items-center justify-center gap-3"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
                </svg>
                <span>Continue with Google</span>
              </button>
            ) : (
              <div className="hover:scale-105 transition-transform">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => toast.error("Google Login Failed! Try direct login above ❤️")}
                  useOneTap
                  theme="filled_black"
                  shape="pill"
                  size="large"
                  text="continue_with"
                />
              </div>
            )}
          </div>

          {/* 3 Pillar Features Box */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
            <div className="space-y-1">
              <div className="w-8 h-8 rounded-full bg-pink-500/10 border border-pink-500/20 flex items-center justify-center mx-auto text-pink-400">
                <Shield size={14} />
              </div>
              <h5 className="text-[10px] font-bold text-white">100% Secure</h5>
              <p className="text-[8px] text-gray-400 font-medium">Your data is safe</p>
            </div>

            <div className="space-y-1 border-x border-white/10 px-1">
              <div className="w-8 h-8 rounded-full bg-pink-500/10 border border-pink-500/20 flex items-center justify-center mx-auto text-pink-400">
                <Zap size={14} />
              </div>
              <h5 className="text-[10px] font-bold text-white">Instant Access</h5>
              <p className="text-[8px] text-gray-400 font-medium">No waiting, just love</p>
            </div>

            <div className="space-y-1">
              <div className="w-8 h-8 rounded-full bg-pink-500/10 border border-pink-500/20 flex items-center justify-center mx-auto text-pink-400">
                <Lock size={14} />
              </div>
              <h5 className="text-[10px] font-bold text-white">Private & Safe</h5>
              <p className="text-[8px] text-gray-400 font-medium">Your privacy matters</p>
            </div>
          </div>
        </div>

        {/* Below Card Register Link */}
        <div className="text-center space-y-3">
          <p className="text-xs text-gray-300 font-medium">
            New here?{' '}
            <Link
              to="/register"
              className="text-pink-400 font-bold hover:text-pink-300 transition-colors ml-1 inline-flex items-center gap-0.5"
            >
              Create an account <ArrowRight size={12} />
            </Link>
          </p>

          <div className="flex items-center justify-center gap-2 opacity-30">
            <div className="flex-1 h-px bg-dashed border-b border-pink-400/50" />
            <Heart size={10} className="text-pink-400 fill-pink-400" />
            <div className="flex-1 h-px bg-dashed border-b border-pink-400/50" />
          </div>
        </div>
      </div>

      {/* Curved Footer */}
      <footer className="relative z-10 text-center py-2 text-[11px] text-gray-400 font-medium space-y-1">
        <div className="flex items-center justify-center gap-1">
          Made with <Heart size={12} className="text-pink-500 fill-pink-500 inline" /> for couples
        </div>
        <div className="flex items-center justify-center gap-3 text-[10px] text-gray-500">
          <Link to="/privacy" className="hover:text-pink-400 transition-colors">Privacy Policy</Link>
          <span>•</span>
          <Link to="/terms" className="hover:text-pink-400 transition-colors">Terms of Service</Link>
        </div>
      </footer>
    </div>
  );
};

export default Login;