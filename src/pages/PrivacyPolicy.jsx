import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ArrowLeft } from 'lucide-react';
import brandConfig from '../utils/brandConfig';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#0b0314] text-gray-200 p-6 md:p-12 font-sans">
      <div className="max-w-3xl mx-auto bg-[#180829]/80 border border-pink-500/20 rounded-[2rem] p-6 md:p-10 space-y-6 shadow-2xl">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-pink-400 hover:text-pink-300">
          <ArrowLeft size={14} /> Back to {brandConfig.appName}
        </Link>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-400">
            <Shield size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Privacy Policy</h1>
            <p className="text-xs text-gray-400">Effective Date: December 2026 • {brandConfig.appName}</p>
          </div>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-gray-300">
          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">1. Information We Collect</h2>
            <p>
              When you sign in to {brandConfig.appName}, we collect your name, email address, profile avatar, and any content you voluntarily share with your linked partner (messages, photos, voice notes, calendar events, and memory pins).
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">2. Device Permissions</h2>
            <p>
              With your explicit permission, the app uses Camera and Microphone (for calls, voice notes, and widget snaps), Notifications (for incoming calls, messages, and heartbeats), and Battery status (for optional partner widget display).
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">3. Data Storage & Security</h2>
            <p>
              All API traffic is transmitted over HTTPS/TLS and authenticated with signed JWT tokens. Secret Disappearing messages automatically expire after 24 hours. We never sell or rent your personal data to third parties.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">4. Account & Data Deletion</h2>
            <p>
              You can permanently delete your account, memories, and partner link at any time inside <strong>Settings → Delete My Account & Data</strong>, or by contacting <span className="text-pink-400">{brandConfig.supportEmail}</span>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
