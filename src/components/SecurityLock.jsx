import React, { useState, useEffect } from 'react';
import { Lock, Shield, X } from 'lucide-react';
import toast from 'react-hot-toast';

async function hashPin(rawPin) {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const data = new TextEncoder().encode(`loveverse_${rawPin}`);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch (e) {}
  return btoa(`lv_${rawPin}`);
}

function SecurityLock({ isOpen, onClose, onUnlock, requireUnlock = false }) {
  const [pin, setPin] = useState('');
  const [savedHash, setSavedHash] = useState(() => localStorage.getItem('user_pin_hash') || '');
  const [legacyPin, setLegacyPin] = useState(() => localStorage.getItem('user_pin') || '');
  const [isSettingMode, setIsSettingMode] = useState(!savedHash && !legacyPin);

  useEffect(() => {
    const h = localStorage.getItem('user_pin_hash') || '';
    const l = localStorage.getItem('user_pin') || '';
    setSavedHash(h);
    setLegacyPin(l);
    setIsSettingMode(!h && !l);
    setPin('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleKeyPress = (num) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);

      if (newPin.length === 4) {
        setTimeout(async () => {
          const hashed = await hashPin(newPin);
          if (isSettingMode) {
            localStorage.setItem('user_pin_hash', hashed);
            localStorage.removeItem('user_pin');
            setSavedHash(hashed);
            setLegacyPin('');
            toast.success("App Lock PIN Saved! 🔐");
            onUnlock();
          } else {
            const matchesHash = savedHash && hashed === savedHash;
            const matchesLegacy = legacyPin && newPin === legacyPin;
            if (matchesHash || matchesLegacy) {
              if (matchesLegacy) {
                localStorage.setItem('user_pin_hash', hashed);
                localStorage.removeItem('user_pin');
              }
              toast.success("Sanctuary Unlocked! 💖");
              onUnlock();
            } else {
              toast.error("Incorrect PIN!");
              setPin('');
            }
          }
        }, 150);
      }
    }
  };

  const handleRemovePin = () => {
    localStorage.removeItem('user_pin_hash');
    localStorage.removeItem('user_pin');
    setSavedHash('');
    setLegacyPin('');
    setIsSettingMode(true);
    setPin('');
    toast.success("App Lock PIN removed.");
  };

  const handleClear = () => setPin('');

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-950/90 backdrop-blur-2xl flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white/95 backdrop-blur-2xl border border-rose-100 rounded-[2.5rem] p-6 md:p-8 max-w-xs w-full text-center space-y-6 shadow-2xl relative">
        {!requireUnlock && (
          <button onClick={onClose} className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 rounded-full bg-gray-100">
            <X size={16} />
          </button>
        )}

        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center mx-auto shadow-inner border border-rose-100">
          <Lock size={32} />
        </div>

        <div>
          <h3 className="text-xl font-black text-gray-800">
            {isSettingMode ? 'Set 4-Digit App PIN 🔐' : 'Enter Security PIN'}
          </h3>
          <p className="text-xs text-gray-400 font-bold mt-1">
            {isSettingMode ? 'Lock your Sanctuary on app launch' : 'Private Couple Sanctuary'}
          </p>
        </div>

        {/* PIN Dots */}
        <div className="flex justify-center gap-4 py-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full transition-all duration-200 border ${
                pin.length > idx ? 'bg-rose-500 border-rose-600 scale-110 shadow-md' : 'bg-gray-100 border-gray-300'
              }`}
            />
          ))}
        </div>

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-3 max-w-[220px] mx-auto">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              onClick={() => handleKeyPress(num.toString())}
              className="w-14 h-14 rounded-2xl bg-rose-50/60 hover:bg-rose-100/80 active:scale-95 text-gray-800 font-black text-lg shadow-sm border border-rose-100/70 transition-all flex items-center justify-center mx-auto"
            >
              {num}
            </button>
          ))}
          <button
            onClick={handleClear}
            className="w-14 h-14 rounded-2xl bg-gray-100 text-gray-400 hover:text-gray-600 font-bold text-xs active:scale-95 flex items-center justify-center mx-auto"
          >
            Clear
          </button>
          <button
            onClick={() => handleKeyPress('0')}
            className="w-14 h-14 rounded-2xl bg-rose-50/60 hover:bg-rose-100/80 active:scale-95 text-gray-800 font-black text-lg shadow-sm border border-rose-100/70 transition-all flex items-center justify-center mx-auto"
          >
            0
          </button>
          <div className="w-14 h-14" />
        </div>

        {!isSettingMode && !requireUnlock && (
          <button
            onClick={handleRemovePin}
            className="text-[11px] font-bold text-rose-500 hover:underline"
          >
            Disable App Lock PIN
          </button>
        )}

        <p className="text-[10px] text-gray-400 font-bold flex items-center justify-center gap-1 pt-2 border-t border-rose-100/60">
          <Shield size={12} className="text-emerald-500" /> Device App Lock • Private Sanctuary
        </p>
      </div>
    </div>
  );
}

export default SecurityLock;
