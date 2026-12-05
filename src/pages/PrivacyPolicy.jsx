import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ArrowLeft } from 'lucide-react';
import brandConfig from '../utils/brandConfig';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#F8F9FC] text-[#1E1B3A] p-6 md:p-12 font-sans antialiased">
      <div className="max-w-3xl mx-auto bg-white border border-[#ECECF3] rounded-2xl p-6 md:p-10 space-y-6 shadow-[0_12px_36px_rgba(20,16,53,0.06)]">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-[#E6325E] hover:text-[#C8234C]">
          <ArrowLeft size={14} /> Back to {brandConfig.appName}
        </Link>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-[#E6325E]">
            <Shield size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E1B3A]">Privacy Policy</h1>
            <p className="text-xs text-[#6B6882]">Effective Date: December 2026 • {brandConfig.appName}</p>
          </div>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-[#5E5B75]">
          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1E1B3A]">1. Information We Collect</h2>
            <p>
              When you sign in to {brandConfig.appName}, we collect your name, email address, profile avatar, and any content you voluntarily share with your linked partner (messages, photos, voice notes, calendar events, and memory pins).
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1E1B3A]">2. Device Permissions</h2>
            <p>
              With your explicit permission, the app uses Camera and Microphone (for calls, voice notes, and widget snaps), Notifications (for incoming calls, messages, and heartbeats), and Battery status (for optional partner widget display).
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1E1B3A]">3. Data Storage & Security</h2>
            <p>
              All API traffic is transmitted over HTTPS/TLS and authenticated with signed JWT tokens. Secret Disappearing messages automatically expire after 24 hours. We never sell or rent your personal data to third parties.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1E1B3A]">4. Account & Data Deletion</h2>
            <p>
              You can permanently delete your account, memories, and partner link at any time inside <strong>Settings → Delete My Account & Data</strong>, or by contacting <span className="font-medium text-[#E6325E]">{brandConfig.supportEmail}</span>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
