import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ArrowLeft } from 'lucide-react';
import brandConfig from '../utils/brandConfig';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-[#F8F9FC] text-[#1E1B3A] p-6 md:p-12 font-sans antialiased">
      <div className="max-w-3xl mx-auto bg-white border border-[#ECECF3] rounded-2xl p-6 md:p-10 space-y-6 shadow-[0_12px_36px_rgba(20,16,53,0.06)]">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-[#E6325E] hover:text-[#C8234C]">
          <ArrowLeft size={14} /> Back to {brandConfig.appName}
        </Link>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-[#E6325E]">
            <FileText size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E1B3A]">Terms of Service</h1>
            <p className="text-xs text-[#6B6882]">Last Updated: December 2026 • {brandConfig.appName}</p>
          </div>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-[#5E5B75]">
          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1E1B3A]">1. Acceptance of Terms</h2>
            <p>
              By accessing or using {brandConfig.appName}, you agree to be bound by these Terms of Service and our Privacy Policy.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1E1B3A]">2. Digital Service Delivery</h2>
            <p>
              {brandConfig.appName} provides 100% digital software services through our web application and Android mobile app. We do not sell, ship, or fulfill any physical goods, nor do we provide any in-person services. Paid plan features are activated digitally and immediately upon successful payment confirmation.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1E1B3A]">3. User Conduct & Content</h2>
            <p>
              {brandConfig.appName} is a private space for consenting partners. You are responsible for all content you upload or share, and agree not to upload, distribute, or share unlawful, abusive, or copyright-infringing material.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1E1B3A]">4. Subscriptions, Pricing & Billing</h2>
            <p>
              Optional {brandConfig.appName} Plus plans (Monthly at ₹99 INR and Yearly at ₹499 INR) unlock premium features for both linked partners for the selected billing period. All payments are processed securely in INR via Razorpay.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1E1B3A]">5. Cancellation & Refund Policy</h2>
            <p>
              You may stop using or cancel your subscription at any time; access continues until the end of the active billing period. Because {brandConfig.appName} Plus is an instant digital service, fees are generally non-refundable once activated, except in cases of duplicate charges, failed transactions where funds were debited, or verified technical issues. Approved refunds are processed back to the original payment method within 5–7 business days.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#1E1B3A]">6. Contact & Grievance Support</h2>
            <p>
              For support, billing, cancellation, or refund requests, contact us at{' '}
              <a href={`mailto:${brandConfig.supportEmail}`} className="font-medium text-[#E6325E] underline underline-offset-2">
                {brandConfig.supportEmail}
              </a>
              . You can also review our{' '}
              <Link to="/privacy" className="font-medium text-[#E6325E] underline underline-offset-2">
                Privacy Policy
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
