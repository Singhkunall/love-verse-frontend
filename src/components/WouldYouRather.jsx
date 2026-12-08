import React, { useState, useEffect } from 'react';
import { ArrowLeft, Heart, RefreshCw, Sparkles, CheckCircle2 } from 'lucide-react';
import Confetti from 'react-confetti';
import toast from 'react-hot-toast';

const WYR_DECK = [
  {
    id: 1,
    a: 'Cozy rainy night in with movies & Maggi 🌧️🍜',
    b: 'Midnight long drive with loud music 🚗🎶',
  },
  {
    id: 2,
    a: 'Surprise handwritten love letter 💌',
    b: 'Surprise midnight food delivery 🍕',
  },
  {
    id: 3,
    a: 'Travel to 10 new countries together ✈️',
    b: 'Build our dream home by the mountains 🏔️',
  },
  {
    id: 4,
    a: 'Know every time I miss you instantly 💓',
    b: 'Teleport to me for 10 mins every day ✨',
  },
  {
    id: 5,
    a: 'Wake up early for sunrise coffee together ☕',
    b: 'Stay up till 3 AM talking about everything 🌙',
  },
  {
    id: 6,
    a: 'Cook dinner together & mess up the kitchen 👩‍🍳',
    b: 'Dress up fancy for a candlelight date 🕯️',
  },
  {
    id: 7,
    a: 'Go on a spontaneous trip with zero planning 🎒',
    b: 'Plan every detail together like pros 🗺️',
  },
  {
    id: 8,
    a: 'Never fight again, ever 🕊️',
    b: 'Always have cute 5-min make-up hugs after 🤗',
  },
  {
    id: 9,
    a: 'Adopt a puppy together 🐶',
    b: 'Adopt a sleepy kitten together 🐱',
  },
  {
    id: 10,
    a: 'Relive our very first date again 💖',
    b: 'Fast-forward 10 years for one peek 🔮',
  },
];

export default function WouldYouRather({ user, roomId, socket, onBack }) {
  const userId = String(user?._id || user?.id || '');
  const [round, setRound] = useState(0);
  const [myPick, setMyPick] = useState(null); // 'a' | 'b'
  const [partnerPick, setPartnerPick] = useState(null);
  const [matches, setMatches] = useState(0);
  const [finished, setFinished] = useState(false);

  const card = WYR_DECK[round];
  const bothPicked = Boolean(myPick && partnerPick);

  useEffect(() => {
    if (!roomId || !socket) return;
    socket.emit('join_chat', roomId);

    const handlePartnerPick = (data) => {
      if (String(data.senderId) === userId) return;
      if (data.round === round) {
        setPartnerPick(data.choice);
        toast('Partner locked their choice! 👀', { id: 'wyr-lock' });
      }
    };

    const handleNext = (data) => {
      const nextIdx = data?.nextRound ?? round + 1;
      if (nextIdx >= WYR_DECK.length) {
        setFinished(true);
      } else {
        setRound(nextIdx);
        setMyPick(null);
        setPartnerPick(null);
      }
    };

    const handleReset = () => {
      setRound(0);
      setMyPick(null);
      setPartnerPick(null);
      setMatches(0);
      setFinished(false);
    };

    socket.on('wyr_partner_pick', handlePartnerPick);
    socket.on('wyr_next_round', handleNext);
    socket.on('wyr_reset_game', handleReset);

    return () => {
      socket.off('wyr_partner_pick', handlePartnerPick);
      socket.off('wyr_next_round', handleNext);
      socket.off('wyr_reset_game', handleReset);
    };
  }, [roomId, socket, userId, round]);

  useEffect(() => {
    if (bothPicked && myPick === partnerPick) {
      setMatches((m) => m + 1);
      toast.success('Same Mind! 💖');
    }
  }, [bothPicked, myPick, partnerPick]);

  const handleSelect = (choice) => {
    if (myPick) return;
    setMyPick(choice);
    socket?.emit('wyr_pick', { roomId, senderId: userId, round, choice });
  };

  const handleNextRound = () => {
    socket?.emit('wyr_next', { roomId, nextRound: round + 1 });
  };

  const handleResetGame = () => {
    socket?.emit('wyr_reset', { roomId });
  };

  if (finished) {
    return (
      <div className="max-w-lg mx-auto p-8 bg-white/90 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border border-rose-100 text-center space-y-6 animate-in zoom-in-95">
        <Confetti recycle={false} numberOfPieces={220} />
        <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-500 flex items-center justify-center mx-auto">
          <Heart size={32} className="fill-rose-500" />
        </div>
        <h3 className="text-2xl font-black text-gray-800">Deck Complete! 🎉</h3>
        <p className="text-sm text-gray-600 font-medium">
          You and your partner matched on{' '}
          <span className="font-black text-rose-500">
            {matches} / {WYR_DECK.length}
          </span>{' '}
          dilemmas!
        </p>
        <div className="flex justify-center gap-3">
          <button
            onClick={handleResetGame}
            className="px-7 py-3 bg-rose-500 hover:bg-rose-600 text-white rounded-full text-xs font-black shadow-lg"
          >
            Play Again
          </button>
          <button
            onClick={onBack}
            className="px-7 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full text-xs font-black"
          >
            Back to Games
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto p-6 bg-white/85 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border border-rose-100 space-y-6 animate-in zoom-in-95">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="p-2.5 bg-rose-50 hover:bg-rose-100 rounded-2xl text-rose-500 transition-colors"
          aria-label="Back to Games"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="text-center">
          <h3 className="text-lg font-black text-gray-800 italic flex items-center justify-center gap-1.5">
            <Sparkles size={18} className="text-rose-500" /> Would You Rather
          </h3>
          <p className="text-[11px] font-bold text-gray-400">
            Card {round + 1} of {WYR_DECK.length} • Matches: {matches}
          </p>
        </div>
        <button
          onClick={handleResetGame}
          className="p-2.5 bg-rose-50 hover:bg-rose-100 rounded-2xl text-rose-500"
          aria-label="Restart deck"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {/* Options */}
      <div className="space-y-3">
        {['a', 'b'].map((key) => {
          const isMine = myPick === key;
          const isPartner = bothPicked && partnerPick === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelect(key)}
              disabled={Boolean(myPick)}
              className={`w-full text-left p-5 rounded-3xl border-2 transition-all space-y-2 ${
                isMine
                  ? 'bg-rose-50 border-rose-400 shadow-md'
                  : 'bg-white hover:bg-rose-50/40 border-rose-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-400">
                  Option {key.toUpperCase()}
                </span>
                <div className="flex items-center gap-1.5">
                  {isMine && (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center gap-1">
                      <CheckCircle2 size={11} /> You
                    </span>
                  )}
                  {isPartner && (
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500 text-white text-[10px] font-black">
                      Partner
                    </span>
                  )}
                </div>
              </div>
              <p className="text-sm font-bold text-gray-800 leading-snug">{card[key]}</p>
            </button>
          );
        })}
      </div>

      {/* Status / Next */}
      <div className="text-center">
        {!myPick ? (
          <p className="text-xs font-bold text-gray-400">Pick one secretly — reveal happens when both lock in!</p>
        ) : !partnerPick ? (
          <p className="text-xs font-bold text-rose-500 animate-pulse">
            Locked! Waiting for partner to pick... ⏳
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-black text-gray-700">
              {myPick === partnerPick ? '💖 You both picked the same!' : '😄 Opposite vibes this round!'}
            </p>
            <button
              onClick={handleNextRound}
              className="px-8 py-3 bg-gray-900 hover:bg-rose-500 text-white rounded-full text-xs font-black shadow-lg transition-all"
            >
              {round + 1 >= WYR_DECK.length ? 'Finish Deck 🎉' : 'Next Card →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
