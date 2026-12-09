import React, { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { getStoredToken } from './utils/config';
import Login from './pages/Login';

const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AuthCallback = lazy(() => import('./pages/AuthCallback'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

// Global Error Boundary so a runtime error never leaves a blank white screen
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected error' };
  }
  componentDidCatch(error, errorInfo) {
    console.error('AppErrorBoundary caught:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#fff0f3] flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="text-5xl">💔</div>
          <h2 className="text-xl font-black text-gray-900">Oops! App load hone mein issue aaya</h2>
          <p className="text-xs text-gray-500 max-w-sm font-medium">{this.state.errorMessage}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-rose-500 hover:bg-rose-600 text-white rounded-2xl font-black text-xs shadow-lg"
          >
            Reload App 🔄
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Protected Route — bina login ke dashboard nahi milega
const ProtectedRoute = ({ children }) => {
  const token = getStoredToken();
  return token ? children : <Navigate to="/" replace />;
};

function App() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    let listenerHandle;
    CapacitorApp.addListener('appUrlOpen', async (event) => {
      try {
        await Browser.close().catch(() => {});
        const urlObj = new URL(event.url);
        const error = urlObj.searchParams.get('error');
        if (error) {
          toast.error('Google Sign-In failed. Please try again!');
          return;
        }
        const token = urlObj.searchParams.get('token');
        const userRaw = urlObj.searchParams.get('user');
        if (token && userRaw) {
          const parsedUser = JSON.parse(userRaw);
          if (parsedUser && typeof parsedUser === 'object') {
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(parsedUser));
            toast.success('Signed in with Google! ❤️');
            navigate('/dashboard');
          }
        }
      } catch (err) {
        console.error("Deep link parse error:", err);
      }
    }).then((handle) => {
      listenerHandle = handle;
    });
    return () => {
      listenerHandle?.remove?.();
    };
  }, [navigate]);

  return (
    <AppErrorBoundary>
      <Toaster position="top-center" />
      <Suspense
        fallback={
          <div
            className={`min-h-screen flex items-center justify-center text-xs font-semibold ${
              Capacitor.isNativePlatform()
                ? 'bg-[#0B0314] text-rose-400'
                : 'bg-[#F8F9FC] text-[#E6325E]'
            }`}
          >
            Loading...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/auth-callback" element={<AuthCallback />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppErrorBoundary>
  );
}

export default App;