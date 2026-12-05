import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Heart, Smartphone, Eye, EyeOff, Loader2, Mail, Lock, User } from 'lucide-react';
import brandConfig from '../utils/brandConfig';
import { API_URL, fetchWithColdStartRetry, warmUpServer } from '../utils/config';

const GoogleIcon = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
  </svg>
);

const ForgotPasswordPanel = ({
  dark = false,
  email,
  setEmail,
  forgotStep,
  resetOtp,
  setResetOtp,
  newPassword,
  setNewPassword,
  showPassword,
  setShowPassword,
  forgotInfo,
  inlineError,
  isResetting,
  onRequestOtp,
  onResetSubmit,
  onBack,
}) => {
  const inputWrap = dark
    ? 'flex items-center gap-3 min-h-[48px] px-4 rounded-2xl bg-[#150A24] border border-white/10 focus-within:border-[#E6325E] focus-within:ring-2 focus-within:ring-[#E6325E]/30 transition-all'
    : 'flex items-center gap-3.5 px-4 py-3 min-h-[60px] bg-white border border-[#ECECF3] rounded-xl shadow-[0_8px_24px_rgba(20,16,53,0.05)] focus-within:border-[#E6325E] focus-within:ring-2 focus-within:ring-[#E6325E]/20 transition-all';

  const inputText = dark
    ? 'w-full bg-transparent text-base text-white placeholder-gray-500 outline-none'
    : 'w-full bg-transparent text-sm font-medium text-[#1E1B3A] placeholder-[#9B99AD] outline-none';

  return (
    <form
      onSubmit={forgotStep === 'request' ? onRequestOtp : onResetSubmit}
      className="space-y-3.5"
    >
      {forgotInfo && (
        <div
          className={`p-3 rounded-xl text-xs leading-relaxed ${
            dark
              ? 'bg-rose-500/10 border border-rose-500/25 text-gray-200'
              : 'bg-rose-50 border border-rose-200 text-[#4A4660]'
          }`}
        >
          {forgotInfo}
        </div>
      )}

      <label htmlFor="reset-email" className={inputWrap}>
        <Mail size={18} className={dark ? 'text-gray-400 shrink-0' : 'text-[#8A889E] shrink-0'} />
        <div className="flex-1 min-w-0">
          {!dark && (
            <span className="block text-[11px] font-medium text-[#6B6882]">Email address</span>
          )}
          <input
            id="reset-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            className={inputText}
          />
        </div>
      </label>

      {forgotStep === 'verify' && (
        <>
          <label htmlFor="reset-otp" className={inputWrap}>
            <span className={`text-xs font-bold shrink-0 ${dark ? 'text-gray-400' : 'text-[#8A889E]'}`}>
              #
            </span>
            <div className="flex-1 min-w-0">
              {!dark && (
                <span className="block text-[11px] font-medium text-[#6B6882]">6-digit code</span>
              )}
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={resetOtp}
                onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                required
                className={inputText}
              />
            </div>
          </label>

          <div className={inputWrap}>
            <Lock size={18} className={dark ? 'text-gray-400 shrink-0' : 'text-[#8A889E] shrink-0'} />
            <label htmlFor="reset-new-password" className="flex-1 min-w-0 cursor-text">
              {!dark && (
                <span className="block text-[11px] font-medium text-[#6B6882]">New password</span>
              )}
              <input
                id="reset-new-password"
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
                minLength={6}
                className={inputText}
              />
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                dark ? 'text-gray-400 hover:text-white' : 'text-[#8A889E] hover:text-[#1E1B3A]'
              }`}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </>
      )}

      {inlineError && (
        <p role="alert" className={`text-xs font-medium ${dark ? 'text-rose-400' : 'text-red-600'}`}>
          {inlineError}
        </p>
      )}

      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={isResetting}
          className={`min-h-[44px] px-6 ${
            dark ? 'flex-1 rounded-2xl' : 'rounded-full'
          } bg-[#E6325E] hover:bg-[#D42652] text-white text-sm font-semibold shadow-[0_10px_24px_rgba(230,50,94,0.28)] transition-all disabled:opacity-60 flex items-center justify-center gap-2`}
        >
          {isResetting && <Loader2 size={15} className="animate-spin" />}
          {forgotStep === 'request' ? 'Send reset code' : 'Reset password'}
        </button>

        <button
          type="button"
          onClick={onBack}
          className={`min-h-[44px] px-5 text-sm font-semibold transition-all ${
            dark
              ? 'rounded-2xl bg-white/10 hover:bg-white/15 text-gray-200'
              : 'rounded-full bg-white hover:bg-[#F9FAFC] text-[#1E1B3A] border border-[#ECECF3] shadow-[0_6px_18px_rgba(20,16,53,0.06)]'
          }`}
        >
          Back
        </button>
      </div>
    </form>
  );
};

const Login = () => {
  const isNativeApp = Capacitor.isNativePlatform();
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [inlineError, setInlineError] = useState('');
  const [forgotStep, setForgotStep] = useState(null); // null | 'request' | 'verify'
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotInfo, setForgotInfo] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [isWakingServer, setIsWakingServer] = useState(false);

  // Auto redirect if session token exists & quietly wake Render backend
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      navigate('/dashboard');
      return;
    }
    warmUpServer();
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
      const response = await fetchWithColdStartRetry(
        `${API_URL}/api/auth/google-login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify(payload),
        },
        { onColdStart: setIsWakingServer }
      );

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
    setForgotStep(null);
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
    setForgotStep(null);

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
    if (authMode === 'signup' && !agreedToTerms) {
      setInlineError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetchWithColdStartRetry(
        `${API_URL}/api/auth/google-login`,
        {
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
        },
        { onColdStart: setIsWakingServer }
      );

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
    setForgotStep(null);
    setForgotInfo('');
  };

  const openForgotFlow = () => {
    setInlineError('');
    setForgotInfo('');
    setResetOtp('');
    setNewPassword('');
    setForgotStep('request');
  };

  const handleForgotRequest = async (e) => {
    e.preventDefault();
    setInlineError('');
    setForgotInfo('');
    const userEmail = email.trim().toLowerCase();
    if (!userEmail) {
      setInlineError('Please enter your email address.');
      return;
    }
    setIsResetting(true);
    try {
      const response = await fetchWithColdStartRetry(
        `${API_URL}/api/auth/forgot-password`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ email: userEmail }),
        },
        { onColdStart: setIsWakingServer }
      );
      const data = await response.json();
      if (response.ok) {
        setForgotInfo(data.message || 'Check your email for the 6-digit reset code.');
        setForgotStep('verify');
      } else {
        setInlineError(data.message || 'Could not send reset code.');
      }
    } catch {
      setInlineError('Unable to reach the server. Please try again.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setInlineError('');
    const userEmail = email.trim().toLowerCase();
    if (!resetOtp.trim() || newPassword.length < 6) {
      setInlineError('Enter the 6-digit code and a password of at least 6 characters.');
      return;
    }
    setIsResetting(true);
    try {
      const response = await fetchWithColdStartRetry(
        `${API_URL}/api/auth/reset-password`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ email: userEmail, otp: resetOtp.trim(), newPassword }),
        },
        { onColdStart: setIsWakingServer }
      );
      const data = await response.json();
      if (response.ok) {
        toast.success(data.message || 'Password updated! You can now sign in.');
        setForgotStep(null);
        setForgotInfo('');
        setResetOtp('');
        setNewPassword('');
        setPassword('');
      } else {
        setInlineError(data.message || 'Invalid or expired reset code.');
      }
    } catch {
      setInlineError('Unable to reach the server. Please try again.');
    } finally {
      setIsResetting(false);
    }
  };

  // Dedicated native Android APK login experience
  if (isNativeApp) {
    return (
      <div className="min-h-screen bg-[#0B0314] text-white flex flex-col justify-between px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] font-sans antialiased">
        {/* Centered App Brand */}
        <div className="flex flex-col items-center text-center pt-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#E6325E] to-pink-500 flex items-center justify-center shadow-lg shadow-rose-500/25">
            <Heart size={26} className="text-white fill-white" />
          </div>
          <span className="font-serif italic font-bold text-2xl text-white tracking-tight mt-3">
            {brandConfig.appName}
          </span>
          <p className="text-xs text-gray-400 mt-1">Your private space together</p>
        </div>

        {/* Main Thumb-Friendly Auth Area */}
        <div className="w-full max-w-sm mx-auto my-auto py-6 space-y-5">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {authMode === 'signin' ? 'Welcome back' : 'Create account'}
            </h1>
            <p className="text-xs text-gray-400 mt-1.5">
              {authMode === 'signin'
                ? 'Sign in to reconnect with your partner'
                : 'Set up your private space in seconds'}
            </p>
          </div>

          {/* Native One-Tap Google Button */}
          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={isGoogleLoading}
            className="w-full min-h-[48px] px-4 rounded-2xl bg-white hover:bg-gray-100 active:scale-[0.99] text-gray-900 font-semibold text-sm shadow-md flex items-center justify-center gap-3 transition-all disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6325E]"
          >
            {isGoogleLoading ? (
              <Loader2 size={18} className="animate-spin text-gray-700" />
            ) : (
              <GoogleIcon />
            )}
            <span>Continue with Google</span>
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[11px] font-medium text-gray-400">or continue with email</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          {/* Native Dark Form or Forgot Password */}
          {forgotStep ? (
            <ForgotPasswordPanel
              dark
              email={email}
              setEmail={setEmail}
              forgotStep={forgotStep}
              resetOtp={resetOtp}
              setResetOtp={setResetOtp}
              newPassword={newPassword}
              setNewPassword={setNewPassword}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              forgotInfo={forgotInfo}
              inlineError={inlineError}
              isResetting={isResetting}
              onRequestOtp={handleForgotRequest}
              onResetSubmit={handleResetPassword}
              onBack={() => {
                setForgotStep(null);
                setInlineError('');
                setForgotInfo('');
              }}
            />
          ) : (
          <form onSubmit={handleDirectSubmit} className="space-y-3.5">
            {authMode === 'signup' && (
              <label
                htmlFor="apk-name"
                className="flex items-center gap-3 min-h-[48px] px-4 rounded-2xl bg-[#150A24] border border-white/10 focus-within:border-[#E6325E] focus-within:ring-2 focus-within:ring-[#E6325E]/30 transition-all"
              >
                <User size={18} className="text-gray-400 shrink-0" />
                <input
                  id="apk-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (inlineError) setInlineError('');
                  }}
                  placeholder="Full name"
                  required
                  className="w-full bg-transparent text-base text-white placeholder-gray-500 outline-none"
                />
              </label>
            )}

            <label
              htmlFor="apk-email"
              className="flex items-center gap-3 min-h-[48px] px-4 rounded-2xl bg-[#150A24] border border-white/10 focus-within:border-[#E6325E] focus-within:ring-2 focus-within:ring-[#E6325E]/30 transition-all"
            >
              <Mail size={18} className="text-gray-400 shrink-0" />
              <input
                id="apk-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (inlineError) setInlineError('');
                }}
                placeholder="you@example.com"
                required
                className="w-full bg-transparent text-base text-white placeholder-gray-500 outline-none"
              />
            </label>

            <div className="flex items-center gap-3 min-h-[48px] pl-4 pr-1.5 rounded-2xl bg-[#150A24] border border-white/10 focus-within:border-[#E6325E] focus-within:ring-2 focus-within:ring-[#E6325E]/30 transition-all">
              <Lock size={18} className="text-gray-400 shrink-0" />
              <input
                id="apk-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (inlineError) setInlineError('');
                }}
                placeholder={authMode === 'signin' ? 'Enter your password' : 'At least 6 characters'}
                required
                minLength={authMode === 'signup' ? 6 : undefined}
                className="w-full bg-transparent text-base text-white placeholder-gray-500 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="w-11 h-11 rounded-xl flex items-center justify-center text-gray-400 hover:text-white shrink-0"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {authMode === 'signin' ? (
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={keepSignedIn}
                    onChange={(e) => setKeepSignedIn(e.target.checked)}
                    className="w-4 h-4 rounded border-white/20 bg-[#150A24] text-[#E6325E] focus:ring-[#E6325E]"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={openForgotFlow}
                  className="text-xs font-medium text-rose-400 hover:text-rose-300"
                >
                  Forgot password?
                </button>
              </div>
            ) : (
              <label className="flex items-start gap-2.5 pt-0.5 text-xs text-gray-300 cursor-pointer select-none leading-relaxed">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => {
                    setAgreedToTerms(e.target.checked);
                    if (inlineError) setInlineError('');
                  }}
                  className="mt-0.5 w-4 h-4 rounded border-white/20 bg-[#150A24] text-[#E6325E] focus:ring-[#E6325E]"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms" className="text-rose-400 underline underline-offset-2 whitespace-nowrap">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-rose-400 underline underline-offset-2 whitespace-nowrap">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
            )}

            {isWakingServer && (
              <p className="text-xs font-medium text-rose-300">
                Waking up server... this can take a few seconds.
              </p>
            )}

            {inlineError && (
              <p role="alert" className="text-xs font-medium text-rose-400">
                {inlineError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[48px] rounded-2xl bg-[#E6325E] hover:bg-[#D42652] active:scale-[0.99] text-white font-semibold text-sm shadow-lg shadow-rose-500/25 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              {authMode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => switchMode(authMode === 'signin' ? 'signup' : 'signin')}
              className="min-h-[44px] px-4 text-xs font-medium text-gray-300 hover:text-white"
            >
              {authMode === 'signin' ? (
                <>
                  Don&apos;t have an account? <span className="text-rose-400 font-semibold">Create account</span>
                </>
              ) : (
                <>
                  Already have an account? <span className="text-rose-400 font-semibold">Sign in</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Bottom Safe Legal Footer */}
        <p className="text-center text-[11px] text-gray-400 leading-relaxed">
          By continuing, you agree to our{' '}
          <Link to="/terms" className="text-rose-400 underline underline-offset-2 whitespace-nowrap">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="text-rose-400 underline underline-offset-2 whitespace-nowrap">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-[#1E1B3A] flex flex-col font-sans antialiased">
      {/* Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 lg:px-12 pt-6 pb-2 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6325E] rounded-xl">
          <div className="w-9 h-9 rounded-xl bg-[#E6325E] flex items-center justify-center shadow-sm">
            <Heart size={17} className="text-white fill-white" />
          </div>
          <span className="font-serif italic font-bold text-[#D92657] text-xl tracking-tight">
            {brandConfig.appName}
          </span>
        </Link>

        <a
          href="/LoveVerse.apk"
          download
          className="lg:hidden inline-flex items-center gap-1.5 min-h-[44px] text-xs font-semibold text-[#D92657] bg-rose-50 border border-rose-200 px-4 rounded-full hover:bg-rose-100 transition-colors"
        >
          <Smartphone size={14} />
          Android APK
        </a>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 lg:px-12 py-8 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Couple Illustration (Desktop only) */}
          <div className="hidden lg:flex lg:col-span-6 items-center justify-center">
            <div className="w-full max-w-[490px]">
              <svg viewBox="0 0 520 340" className="w-full h-auto select-none" aria-hidden="true">
                {/* Soft blush oval backdrop */}
                <ellipse cx="265" cy="182" rx="220" ry="122" fill="#FFEBF0" />

                {/* Dashed decorative circles */}
                <circle cx="144" cy="112" r="14" fill="none" stroke="#F47A9D" strokeWidth="1.5" strokeDasharray="3 3" />
                <circle cx="462" cy="182" r="14" fill="none" stroke="#F47A9D" strokeWidth="1.5" strokeDasharray="3 3" />

                {/* Floating small hearts */}
                <path
                  d="M192 78 C192 73 198 70 202 74 C206 70 212 73 212 78 C212 85 202 91 202 91 C202 91 192 85 192 78 Z"
                  fill="#F3658D"
                />
                <path
                  d="M32 214 C32 211 36 209 39 212 C42 209 46 211 46 214 C46 219 39 223 39 223 C39 223 32 219 32 214 Z"
                  fill="#F69BB4"
                />

                {/* Potted plant on left */}
                <path d="M98 242 L98 205 M98 222 L84 210 M98 224 L112 212" stroke="#241B4B" strokeWidth="3" strokeLinecap="round" fill="none" />
                <circle cx="82" cy="206" r="7" fill="#5A94F5" />
                <circle cx="98" cy="198" r="7.5" fill="#5A94F5" />
                <circle cx="114" cy="207" r="7" fill="#5A94F5" />
                <path d="M84 242 L112 242 L109 268 L87 268 Z" fill="#EB638A" />

                {/* Boy on left */}
                {/* Legs & shoes */}
                <rect x="176" y="218" width="13" height="44" rx="4" fill="#241B4B" />
                <rect x="195" y="218" width="13" height="44" rx="4" fill="#241B4B" />
                <ellipse cx="181" cy="264" rx="10" ry="4.5" fill="#F3658D" />
                <ellipse cx="203" cy="264" rx="10" ry="4.5" fill="#F3658D" />
                {/* Yellow sweater & arm reaching to hold hand */}
                <rect x="164" y="158" width="54" height="65" rx="22" fill="#F4CB63" />
                <path d="M206 176 L236 196" stroke="#F4CB63" strokeWidth="14" strokeLinecap="round" />
                <circle cx="241" cy="198" r="7" fill="#F6C7B3" />
                {/* Head & hair */}
                <circle cx="192" cy="133" r="20" fill="#F6C7B3" />
                <path d="M172 132 C172 114 185 107 195 108 C208 109 213 119 212 132 C205 124 185 123 172 132 Z" fill="#241B4B" />

                {/* Girl on right */}
                {/* Legs & shoes */}
                <rect x="262" y="236" width="9" height="28" rx="3" fill="#F6C7B3" />
                <rect x="278" y="236" width="9" height="28" rx="3" fill="#F6C7B3" />
                <ellipse cx="266" cy="265" rx="9" ry="4" fill="#241B4B" />
                <ellipse cx="283" cy="265" rx="9" ry="4" fill="#241B4B" />
                {/* Pink dress & arm */}
                <path d="M254 162 C254 156 294 156 294 162 L308 240 L240 240 Z" fill="#F8B1C4" />
                <path d="M258 175 L242 197" stroke="#F8B1C4" strokeWidth="12" strokeLinecap="round" />
                {/* Head & hair */}
                <path d="M252 134 C252 113 266 108 274 108 C286 108 297 118 297 140 L297 166 L252 166 Z" fill="#241B4B" />
                <circle cx="274" cy="135" r="19" fill="#F6C7B3" />
                <path d="M255 134 C260 116 283 114 292 134 C283 125 268 124 255 134 Z" fill="#241B4B" />

                {/* Large heart tree on right */}
                <path d="M366 268 L366 184 M366 226 L386 206 M366 218 L349 204" stroke="#241B4B" strokeWidth="4.5" strokeLinecap="round" fill="none" />
                <path
                  d="M366 160 C366 160 307 123 307 82 C307 58 326 42 347 42 C359 42 366 50 366 50 C366 50 373 42 385 42 C406 42 425 58 425 82 C425 123 366 160 366 160 Z"
                  fill="#F3658D"
                  stroke="#241B4B"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />

                {/* Ground line & accent dashes */}
                <line x1="46" y1="268" x2="495" y2="268" stroke="#F07C9D" strokeWidth="1.75" strokeLinecap="round" />
                <line x1="82" y1="280" x2="148" y2="280" stroke="#F07C9D" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="176" y1="280" x2="210" y2="280" stroke="#F07C9D" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="254" y1="280" x2="286" y2="280" stroke="#F07C9D" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="302" y1="280" x2="376" y2="280" stroke="#F07C9D" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="114" y1="291" x2="178" y2="291" stroke="#F07C9D" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="204" y1="291" x2="274" y2="291" stroke="#F07C9D" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-6 flex justify-center lg:justify-start">
            <div className="w-full max-w-[400px]">
              {/* Heading & Subtitle */}
              <div className="mb-6">
                <h1 className="text-[32px] leading-tight font-bold tracking-tight text-[#1E1B3A]">
                  {forgotStep
                    ? 'Reset password'
                    : authMode === 'signin'
                    ? 'Welcome back'
                    : 'Join Love-Verse'}
                </h1>
                <p className="mt-2 text-sm text-[#5E5B75] leading-relaxed">
                  {forgotStep
                    ? forgotStep === 'request'
                      ? 'Enter your email address and we will send you a 6-digit verification code.'
                      : 'Enter the 6-digit code from your email and choose a new password.'
                    : authMode === 'signin'
                    ? 'To keep connected with your partner, please sign in with your email address and password.'
                    : 'Create your account to start a private space with your partner.'}
                </p>
              </div>

              {/* Form or Forgot Password */}
              {forgotStep ? (
                <ForgotPasswordPanel
                  email={email}
                  setEmail={setEmail}
                  forgotStep={forgotStep}
                  resetOtp={resetOtp}
                  setResetOtp={setResetOtp}
                  newPassword={newPassword}
                  setNewPassword={setNewPassword}
                  showPassword={showPassword}
                  setShowPassword={setShowPassword}
                  forgotInfo={forgotInfo}
                  inlineError={inlineError}
                  isResetting={isResetting}
                  onRequestOtp={handleForgotRequest}
                  onResetSubmit={handleResetPassword}
                  onBack={() => {
                    setForgotStep(null);
                    setInlineError('');
                    setForgotInfo('');
                  }}
                />
              ) : (
              <form onSubmit={handleDirectSubmit} className="space-y-4">
                {/* Stacked Input Card */}
                <div className="rounded-xl bg-white border border-[#ECECF3] shadow-[0_12px_36px_rgba(20,16,53,0.06)] overflow-hidden divide-y divide-[#EFEFF5]">
                  {authMode === 'signup' && (
                    <label
                      htmlFor="login-name"
                      className="flex items-center gap-3.5 px-4 py-3 min-h-[64px] cursor-text transition-colors focus-within:bg-[#EFF1F7]"
                    >
                      <User size={18} className="text-[#8A889E] shrink-0" />
                      <div className="flex-1 min-w-0">
                        <span className="block text-[11px] font-medium text-[#6B6882]">
                          Full name
                        </span>
                        <input
                          id="login-name"
                          type="text"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (inlineError) setInlineError('');
                          }}
                          placeholder="Your name"
                          required
                          className="w-full mt-0.5 text-sm font-medium text-[#1E1B3A] placeholder-[#9B99AD] bg-transparent outline-none"
                        />
                      </div>
                    </label>
                  )}

                  <label
                    htmlFor="login-email"
                    className="flex items-center gap-3.5 px-4 py-3 min-h-[64px] cursor-text bg-[#EFF1F7]/70 transition-colors focus-within:bg-[#EFF1F7]"
                  >
                    <Mail size={18} className="text-[#8A889E] shrink-0" />
                    <div className="flex-1 min-w-0">
                      <span className="block text-[11px] font-medium text-[#6B6882]">
                        Email address
                      </span>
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
                        className="w-full mt-0.5 text-sm font-medium text-[#1E1B3A] placeholder-[#9B99AD] bg-transparent outline-none"
                      />
                    </div>
                  </label>

                  <div className="flex items-center gap-3.5 px-4 py-3 min-h-[64px] transition-colors focus-within:bg-[#EFF1F7]">
                    <Lock size={18} className="text-[#8A889E] shrink-0" />
                    <label htmlFor="login-password" className="flex-1 min-w-0 cursor-text">
                      <span className="block text-[11px] font-medium text-[#6B6882]">
                        Password
                      </span>
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (inlineError) setInlineError('');
                        }}
                        placeholder={authMode === 'signin' ? 'Enter your password' : 'At least 6 characters'}
                        required
                        minLength={authMode === 'signup' ? 6 : undefined}
                        className="w-full mt-0.5 text-sm font-medium text-[#1E1B3A] placeholder-[#9B99AD] bg-transparent outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="w-11 h-11 rounded-lg flex items-center justify-center text-[#8A889E] hover:text-[#1E1B3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6325E] shrink-0"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                {/* Remember / Forgot row (Sign in) OR Agree checkbox (Create account) */}
                {authMode === 'signin' ? (
                  <div className="flex items-center justify-between pt-0.5">
                    <label className="flex items-center gap-2 text-xs text-[#5E5B75] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={keepSignedIn}
                        onChange={(e) => setKeepSignedIn(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-[#E6325E] focus:ring-[#E6325E]"
                      />
                      Remember me
                    </label>

                    <button
                      type="button"
                      onClick={openForgotFlow}
                      className="text-xs font-medium text-[#E6325E] hover:text-[#C8234C] underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6325E]"
                    >
                      Forgot password?
                    </button>
                  </div>
                ) : (
                  <label className="flex items-start gap-2.5 pt-0.5 text-xs text-[#5E5B75] cursor-pointer select-none leading-relaxed">
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => {
                        setAgreedToTerms(e.target.checked);
                        if (inlineError) setInlineError('');
                      }}
                      className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#E6325E] focus:ring-[#E6325E]"
                    />
                    <span>
                      I agree to the{' '}
                      <Link
                        to="/terms"
                        className="text-[#E6325E] hover:text-[#C8234C] underline underline-offset-2 whitespace-nowrap"
                      >
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link
                        to="/privacy"
                        className="text-[#E6325E] hover:text-[#C8234C] underline underline-offset-2 whitespace-nowrap"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>
                )}

                {isWakingServer && (
                  <p className="text-xs font-medium text-[#5E5B75]">
                    Waking up server... this can take a few seconds.
                  </p>
                )}

                {inlineError && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {inlineError}
                  </p>
                )}

                {/* Dual Pill CTA Row */}
                <div className="flex items-center gap-3.5 pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[44px] px-7 rounded-full bg-[#E6325E] hover:bg-[#D42652] text-white text-sm font-semibold shadow-[0_10px_24px_rgba(230,50,94,0.28)] transition-all disabled:opacity-60 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#E6325E]"
                  >
                    {isSubmitting && <Loader2 size={15} className="animate-spin" />}
                    {authMode === 'signin' ? 'Sign in' : 'Create account'}
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode(authMode === 'signin' ? 'signup' : 'signin')}
                    className="min-h-[44px] px-7 rounded-full bg-white hover:bg-[#F9FAFC] text-[#1E1B3A] text-sm font-semibold border border-[#ECECF3] shadow-[0_6px_18px_rgba(20,16,53,0.06)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#E6325E]"
                  >
                    {authMode === 'signin' ? 'Create account' : 'Sign in'}
                  </button>
                </div>
              </form>
              )}

              {/* Social Join Section */}
              <div className="mt-6">
                <p className="text-xs text-[#5E5B75] mb-3">Or you can join with</p>
                <button
                  type="button"
                  onClick={handleGoogleClick}
                  disabled={isGoogleLoading}
                  aria-label="Continue with Google"
                  title="Continue with Google"
                  className="w-11 h-11 rounded-full bg-white hover:bg-[#F9FAFC] border border-[#ECECF3] shadow-[0_6px_18px_rgba(20,16,53,0.08)] flex items-center justify-center transition-all disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#E6325E]"
                >
                  {isGoogleLoading ? (
                    <Loader2 size={18} className="animate-spin text-[#5E5B75]" />
                  ) : (
                    <GoogleIcon />
                  )}
                </button>
              </div>

              {/* Legal text on Sign in */}
              {authMode === 'signin' && (
                <p className="mt-5 text-[11px] text-[#6B6882] leading-relaxed">
                  By continuing, you agree to our{' '}
                  <Link
                    to="/terms"
                    className="text-[#E6325E] hover:text-[#C8234C] underline underline-offset-2 whitespace-nowrap"
                  >
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link
                    to="/privacy"
                    className="text-[#E6325E] hover:text-[#C8234C] underline underline-offset-2 whitespace-nowrap"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
