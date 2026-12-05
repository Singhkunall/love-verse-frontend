import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ArrowLeft } from 'lucide-react';
import brandConfig from '../utils/brandConfig';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-[#0b0314] text-gray-200 p-6 md:p-12 font-sans">
      <div className="max-w-3xl mx-auto bg-[#180829]/80 border border-pink-500/20 rounded-[2rem] p-6 md:p-10 space-y-6 shadow-2xl">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-pink-400 hover:text-pink-300">
          <ArrowLeft size={14} /> Back to {brandConfig.appName}
        </Link>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-400">
            <FileText size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Terms of Service</h1>
            <p className="text-xs text-gray-400">Last Updated: December 2026 • {brandConfig.appName}</p>
          </div>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-gray-300">
          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">1. Acceptance of Terms</h2>
            <p>
              By accessing or using {brandConfig.appName}, you agree to be bound by these Terms of Service and our Privacy Policy.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">2. User Conduct</h2>
            <p>
              {brandConfig.appName} is a private space for consenting partners. You are responsible for all content you upload, stream, or share, and agree not to upload unlawful, abusive, or infringing material.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">3. Subscriptions & Billing</h2>
            <p>
              Optional {brandConfig.appName} Plus plans unlock premium features for both linked partners for the selected billing period (monthly or yearly). Payments are processed securely via Razorpay.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">4. Contact</h2>
            <p>
              For support, billing, or legal inquiries, contact <span className="text-pink-400">{brandConfig.supportEmail}</span>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
