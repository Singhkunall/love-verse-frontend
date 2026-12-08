import React, { useState, useEffect } from 'react';
import { Crown, Check, Sparkles, X, Loader2, Tag } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import API_URL from '../utils/config';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const FEATURES = [
  '🍿 Watch Together Cinema (Screen Share + Synced Video)',
  '🎮 Full Couple Games Arcade (Chess, Ludo, Doodle, Quiz & more)',
  '🤫 24h Secret Disappearing Chat Mode',
  '💞 Unlocks for BOTH You & Your Partner!'
];

function PremiumModal({ isOpen, onClose, user, onUpgraded, featureName }) {
  const [selectedPlan, setSelectedPlan] = useState('yearly');
  const [loading, setLoading] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [showPromo, setShowPromo] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCheckout = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/payment/create-order`, {
        planId: selectedPlan,
      });

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        toast.error('Could not load payment gateway. Check your connection.');
        setLoading(false);
        return;
      }

      const options = {
        key: res.data.keyId,
        amount: res.data.amount,
        currency: res.data.currency,
        name: 'Love-Verse Plus 👑',
        description: res.data.planName,
        order_id: res.data.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: { color: '#f43f5e' },
        handler: async (response) => {
          try {
            const verifyRes = await axios.post(`${API_URL}/api/payment/verify`, {
              ...response,
              planId: selectedPlan,
            });
            if (verifyRes.data?.success) {
              toast.success(verifyRes.data.message || 'Love-Verse Plus Unlocked! 👑');
              onUpgraded?.(verifyRes.data);
              onClose();
            }
          } catch (vErr) {
            toast.error(vErr.response?.data?.message || 'Payment verification failed');
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment setup unavailable');
      if (err.response?.status === 503) {
        setShowPromo(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRedeemPromo = async (e) => {
    e.preventDefault();
    if (!promoCode.trim()) return;
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/payment/redeem-promo`, {
        code: promoCode.trim(),
      });
      if (res.data?.success) {
        toast.success(res.data.message || 'Love-Verse Plus Unlocked! 👑');
        onUpgraded?.(res.data);
        setPromoCode('');
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid promo code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-gradient-to-b from-slate-950 to-[#1f0a1d] border border-amber-400/30 rounded-[2.5rem] max-w-md w-full p-6 md:p-7 text-white shadow-2xl space-y-5 relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-gray-300"
        >
          <X size={16} />
        </button>

        <div className="text-center space-y-2 pt-1">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 to-rose-500 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/30">
            <Crown size={28} className="text-white" />
          </div>
          <h3 className="text-2xl font-black tracking-tight">Love-Verse Plus 👑</h3>
          <p className="text-xs text-rose-200 font-medium">
            {featureName
              ? `Unlock "${featureName}" & all couple experiences`
              : 'One subscription unlocks premium features for both partners!'}
          </p>
        </div>

        {/* Plan Selector */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSelectedPlan('monthly')}
            className={`p-3.5 rounded-2xl border text-left transition-all ${
              selectedPlan === 'monthly'
                ? 'bg-rose-500/20 border-rose-400 shadow-lg'
                : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">Monthly</div>
            <div className="text-xl font-black mt-0.5">₹99</div>
            <div className="text-[10px] text-gray-400">per couple / mo</div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedPlan('yearly')}
            className={`p-3.5 rounded-2xl border text-left relative transition-all ${
              selectedPlan === 'yearly'
                ? 'bg-amber-500/20 border-amber-400 shadow-lg'
                : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <span className="absolute -top-2 right-2 px-2 py-0.5 bg-amber-400 text-slate-950 rounded-full text-[9px] font-black uppercase">
              Best Value
            </span>
            <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">Yearly</div>
            <div className="text-xl font-black mt-0.5">₹499</div>
            <div className="text-[10px] text-gray-400">Save 58% • ₹41/mo</div>
          </button>
        </div>

        {/* Feature Checklist */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
          {FEATURES.map((feat, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-gray-200 font-medium">
              <Check size={14} className="text-emerald-400 shrink-0 mt-0.5" />
              <span>{feat}</span>
            </div>
          ))}
        </div>

        <button
          onClick={handleCheckout}
          disabled={loading}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-rose-500 to-pink-600 font-black text-sm text-white shadow-xl shadow-rose-500/30 hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          <span>Upgrade Couple Plan • {selectedPlan === 'yearly' ? '₹499/yr' : '₹99/mo'}</span>
        </button>

        {/* Promo Code */}
        <div className="text-center">
          {!showPromo ? (
            <button
              type="button"
              onClick={() => setShowPromo(true)}
              className="text-[11px] text-gray-400 hover:text-amber-300 font-bold inline-flex items-center gap-1"
            >
              <Tag size={12} /> Have a promo code?
            </button>
          ) : (
            <form onSubmit={handleRedeemPromo} className="flex gap-2 pt-1">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Enter promo code"
                className="flex-1 bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-400 outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-amber-400 text-slate-950 rounded-xl font-black text-xs hover:bg-amber-300"
              >
                Apply
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default PremiumModal;
