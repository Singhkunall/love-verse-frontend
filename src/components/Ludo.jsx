import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from 'react-confetti';
import { ArrowLeft, RotateCcw, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6, Crown } from 'lucide-react';
import toast from 'react-hot-toast';

// Classic 52-cell clockwise outer track (0 = Red start at (6,13), 26 = Blue start at (8,1))
const PATH = [
  { x: 6, y: 13 }, { x: 6, y: 12 }, { x: 6, y: 11 }, { x: 6, y: 10 }, { x: 6, y: 9 }, // 0..4 (Red up)
  { x: 5, y: 8 }, { x: 4, y: 8 }, { x: 3, y: 8 }, { x: 2, y: 8 }, { x: 1, y: 8 }, { x: 0, y: 8 }, // 5..10
  { x: 0, y: 7 }, { x: 0, y: 6 }, // 11..12
  { x: 1, y: 6 }, { x: 2, y: 6 }, { x: 3, y: 6 }, { x: 4, y: 6 }, { x: 5, y: 6 }, // 13..17
  { x: 6, y: 5 }, { x: 6, y: 4 }, { x: 6, y: 3 }, { x: 6, y: 2 }, { x: 6, y: 1 }, { x: 6, y: 0 }, // 18..23
  { x: 7, y: 0 }, { x: 8, y: 0 }, // 24..25
  { x: 8, y: 1 }, { x: 8, y: 2 }, { x: 8, y: 3 }, { x: 8, y: 4 }, { x: 8, y: 5 }, // 26..30 (Blue down)
  { x: 9, y: 6 }, { x: 10, y: 6 }, { x: 11, y: 6 }, { x: 12, y: 6 }, { x: 13, y: 6 }, { x: 14, y: 6 }, // 31..36
  { x: 14, y: 7 }, { x: 14, y: 8 }, // 37..38
  { x: 13, y: 8 }, { x: 12, y: 8 }, { x: 11, y: 8 }, { x: 10, y: 8 }, { x: 9, y: 8 }, // 39..43
  { x: 8, y: 9 }, { x: 8, y: 10 }, { x: 8, y: 11 }, { x: 8, y: 12 }, { x: 8, y: 13 }, { x: 8, y: 14 }, // 44..49
  { x: 7, y: 14 }, { x: 6, y: 14 }, // 50..51
];

// Diagonal 1v1 corners: Red (bottom-left) vs Blue (top-right)
const START_INDEX = { red: 0, blue: 26 };

const HOME_POSITIONS = {
  red: [
    { x: 1.5, y: 10.5 },
    { x: 3.5, y: 10.5 },
    { x: 1.5, y: 12.5 },
    { x: 3.5, y: 12.5 },
  ],
  blue: [
    { x: 10.5, y: 1.5 },
    { x: 12.5, y: 1.5 },
    { x: 10.5, y: 3.5 },
    { x: 12.5, y: 3.5 },
  ],
};

// pos 51..55 = 5 colored home-stretch squares, pos 56 = center home triangle
const HOME_STRETCH = {
  red: [
    { x: 7, y: 13 },
    { x: 7, y: 12 },
    { x: 7, y: 11 },
    { x: 7, y: 10 },
    { x: 7, y: 9 },
    { x: 6.7, y: 7.7 },
  ],
  blue: [
    { x: 7, y: 1 },
    { x: 7, y: 2 },
    { x: 7, y: 3 },
    { x: 7, y: 4 },
    { x: 7, y: 5 },
    { x: 7.3, y: 6.3 },
  ],
};

const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const STAR_INDICES = [8, 21, 34, 47];

const getResponsiveCellSize = () =>
  typeof window === 'undefined' ? 34 : Math.min(36, Math.max(21, Math.floor((window.innerWidth - 40) / 15)));

const DiceIcon = ({ value, size = 24 }) => {
  const icons = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];
  const Icon = icons[(value || 1) - 1];
  return <Icon size={size} />;
};

const initTokens = () => ({
  red: [
    { id: 'r0', pos: -1, done: false },
    { id: 'r1', pos: -1, done: false },
    { id: 'r2', pos: -1, done: false },
    { id: 'r3', pos: -1, done: false },
  ],
  blue: [
    { id: 'b0', pos: -1, done: false },
    { id: 'b1', pos: -1, done: false },
    { id: 'b2', pos: -1, done: false },
    { id: 'b3', pos: -1, done: false },
  ],
});

export default function Ludo({ user, roomId, socket, onBack }) {
  const [cellSize, setCellSize] = useState(getResponsiveCellSize);
  const userId = String(user?._id || user?.id || '');
  const partnerId = String(user?.partnerId?._id || user?.partnerId || '');
  const myColor = userId < partnerId ? 'red' : 'blue';
  const opponentColor = myColor === 'red' ? 'blue' : 'red';

  const [tokens, setTokens] = useState(initTokens);
  const [turn, setTurn] = useState('red');
  const [dice, setDice] = useState(null);
  const [rolled, setRolled] = useState(false);
  const [winner, setWinner] = useState(null);
  const [rolling, setRolling] = useState(false);
  const [movable, setMovable] = useState([]);
  const [consecutiveSixes, setConsecutiveSixes] = useState(0);
  const [lastEvent, setLastEvent] = useState('Roll the dice to begin!');
  const rollTimeoutRef = useRef(null);

  useEffect(() => {
    const onResize = () => setCellSize(getResponsiveCellSize());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!socket || !roomId) return;
    socket.emit('join_ludo', { roomId });

    const handleState = ({ tokens: t, turn: tr, dice: d }) => {
      if (t) setTokens(t);
      if (tr) setTurn(tr);
      setDice(d || null);
      setRolled(Boolean(d));
    };

    const handleRolled = ({ color, value, movable: mv }) => {
      setDice(value);
      setRolled(true);
      if (color === myColor) {
        setMovable(mv || []);
      } else {
        setLastEvent(`Partner rolled ${value}!`);
      }
    };

    const handleMoved = ({ tokens: t, turn: tr, note }) => {
      if (t) setTokens(t);
      if (tr) setTurn(tr);
      setDice(null);
      setRolled(false);
      setMovable([]);
      if (note) setLastEvent(note);
    };

    const handleWinner = ({ color }) => setWinner(color);

    const handleReset = () => {
      setTokens(initTokens());
      setTurn('red');
      setDice(null);
      setRolled(false);
      setWinner(null);
      setMovable([]);
      setConsecutiveSixes(0);
      setLastEvent('New match started!');
    };

    socket.on('ludo_state', handleState);
    socket.on('ludo_rolled', handleRolled);
    socket.on('ludo_moved', handleMoved);
    socket.on('ludo_winner', handleWinner);
    socket.on('ludo_reset', handleReset);

    return () => {
      socket.off('ludo_state', handleState);
      socket.off('ludo_rolled', handleRolled);
      socket.off('ludo_moved', handleMoved);
      socket.off('ludo_winner', handleWinner);
      socket.off('ludo_reset', handleReset);
      if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);
    };
  }, [roomId, myColor, socket]);

  const getMovableTokens = (toks, color, val) =>
    toks[color]
      .filter((t) => !t.done)
      .filter((t) => {
        if (t.pos === -1) return val === 6;
        return t.pos + val <= 56;
      })
      .map((t) => t.id);

  const rollDice = () => {
    if (turn !== myColor || rolled || rolling || winner) return;
    setRolling(true);

    rollTimeoutRef.current = setTimeout(() => {
      const value = Math.floor(Math.random() * 6) + 1;
      const nextSixCount = value === 6 ? consecutiveSixes + 1 : 0;

      // Real Ludo rule: three 6s in a row forfeits turn
      if (nextSixCount >= 3) {
        setDice(value);
        setRolled(true);
        setRolling(false);
        setConsecutiveSixes(0);
        setMovable([]);
        setLastEvent('Three 6s in a row! Turn passed.');
        toast('Three 6s in a row! Turn passed 😅');
        socket?.emit('ludo_roll', { roomId, color: myColor, value, movable: [] });
        setTimeout(() => {
          setTurn(opponentColor);
          setDice(null);
          setRolled(false);
          socket?.emit('ludo_move', {
            roomId,
            tokens,
            turn: opponentColor,
            note: 'Three 6s — turn passed!',
          });
        }, 1100);
        return;
      }

      setConsecutiveSixes(nextSixCount);
      const mv = getMovableTokens(tokens, myColor, value);
      setDice(value);
      setRolled(true);
      setMovable(mv);
      setRolling(false);
      setLastEvent(mv.length > 0 ? `Rolled ${value} — pick a glowing pawn!` : `Rolled ${value} — no valid moves`);
      socket?.emit('ludo_roll', { roomId, color: myColor, value, movable: mv });

      if (mv.length === 0) {
        setTimeout(() => {
          setTurn(opponentColor);
          setDice(null);
          setRolled(false);
          setConsecutiveSixes(0);
          socket?.emit('ludo_move', {
            roomId,
            tokens,
            turn: opponentColor,
            note: `Rolled ${value} (no moves)`,
          });
        }, 1000);
      }
    }, 500);
  };

  const moveToken = (tokenId) => {
    if (!movable.includes(tokenId) || winner) return;
    const color = myColor;
    const val = dice;
    const newTokens = JSON.parse(JSON.stringify(tokens));
    const token = newTokens[color].find((t) => t.id === tokenId);
    if (!token) return;

    const wasDone = token.done;
    if (token.pos === -1) {
      token.pos = 0;
    } else {
      token.pos += val;
      if (token.pos >= 56) {
        token.pos = 56;
        token.done = true;
      }
    }
    const reachedHome = !wasDone && token.done;

    // Cut check on outer track (safe stars/starts cannot be cut)
    let didCut = false;
    if (token.pos >= 0 && token.pos <= 50) {
      const myAbsIdx = (token.pos + START_INDEX[color]) % 52;
      if (!SAFE_INDICES.has(myAbsIdx)) {
        newTokens[opponentColor].forEach((ot) => {
          if (!ot.done && ot.pos >= 0 && ot.pos <= 50) {
            const oppAbsIdx = (ot.pos + START_INDEX[opponentColor]) % 52;
            if (myAbsIdx === oppAbsIdx) {
              ot.pos = -1;
              didCut = true;
              toast.success('Cut! Bonus roll! 🎉');
            }
          }
        });
      }
    }

    if (reachedHome) {
      toast.success('Pawn reached Home! Bonus roll! 👑');
    }

    const won = newTokens[color].every((t) => t.done);
    const keepTurn = (val === 6 || didCut || reachedHome) && !won;
    const nextTurn = keepTurn ? color : opponentColor;
    if (!keepTurn) setConsecutiveSixes(0);

    const note = didCut
      ? `${color.toUpperCase()} cut a pawn!`
      : reachedHome
      ? `${color.toUpperCase()} reached home!`
      : keepTurn
      ? `${color.toUpperCase()} got a bonus roll!`
      : `${nextTurn === myColor ? 'Your' : "Partner's"} turn`;

    setTokens(newTokens);
    setTurn(nextTurn);
    setDice(null);
    setRolled(false);
    setMovable([]);
    setLastEvent(note);

    socket?.emit('ludo_move', { roomId, tokens: newTokens, turn: nextTurn, note });

    if (won) {
      setWinner(color);
      socket?.emit('ludo_winner', { roomId, color });
    }
  };

  const resetGame = () => {
    socket?.emit('ludo_reset', { roomId });
  };

  // Compute grid cell coordinates + stack offset when multiple pawns share a square
  const getCellCoord = (color, token, idx) => {
    if (token.pos === -1) return HOME_POSITIONS[color][idx];
    if (token.pos >= 51) {
      const si = Math.min(token.pos - 51, 5);
      return HOME_STRETCH[color][si];
    }
    const absIdx = (token.pos + START_INDEX[color]) % 52;
    return PATH[absIdx];
  };

  const allTokensFlat = ['red', 'blue'].flatMap((color) =>
    tokens[color].map((token, idx) => {
      const coord = getCellCoord(color, token, idx);
      const cellKey = token.pos === -1 ? `yard_${color}_${idx}` : `${coord.x.toFixed(1)}_${coord.y.toFixed(1)}`;
      return { color, token, idx, coord, cellKey };
    })
  );

  const cellGroups = allTokensFlat.reduce((acc, item) => {
    acc[item.cellKey] = acc[item.cellKey] || [];
    acc[item.cellKey].push(item);
    return acc;
  }, {});

  const boardSize = 15 * cellSize;
  const redHomeCount = tokens.red.filter((t) => t.done).length;
  const blueHomeCount = tokens.blue.filter((t) => t.done).length;

  return (
    <div className="flex flex-col items-center gap-4 pb-20 px-2 sm:px-4 animate-in fade-in duration-500">
      {winner && <Confetti recycle={false} numberOfPieces={300} />}

      {/* Header */}
      <div className="w-full max-w-lg flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-1.5 text-gray-500 hover:text-rose-500 transition-colors font-bold text-sm">
          <ArrowLeft size={18} /> Back
        </button>
        <h2 className="text-xl font-black text-gray-800 italic">🎲 Love Ludo</h2>
        <button onClick={resetGame} className="flex items-center gap-1.5 text-gray-400 hover:text-rose-500 transition-colors font-bold text-sm">
          <RotateCcw size={16} /> Reset
        </button>
      </div>

      {/* Player Status Strip */}
      <div className="w-full max-w-lg grid grid-cols-2 gap-3">
        <div className={`p-3 rounded-2xl border-2 flex items-center justify-between transition-all ${turn === 'red' ? 'bg-rose-50 border-rose-400 shadow-sm' : 'bg-white border-gray-100'}`}>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-rose-500 ring-2 ring-rose-200" />
            <div>
              <p className="text-xs font-black text-gray-800">{myColor === 'red' ? 'You (Red)' : 'Partner (Red)'}</p>
              <p className="text-[10px] font-bold text-gray-400">{redHomeCount}/4 Home</p>
            </div>
          </div>
          {turn === 'red' && <span className="text-[10px] font-black text-rose-500 uppercase">Turn</span>}
        </div>

        <div className={`p-3 rounded-2xl border-2 flex items-center justify-between transition-all ${turn === 'blue' ? 'bg-blue-50 border-blue-400 shadow-sm' : 'bg-white border-gray-100'}`}>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-blue-500 ring-2 ring-blue-200" />
            <div>
              <p className="text-xs font-black text-gray-800">{myColor === 'blue' ? 'You (Blue)' : 'Partner (Blue)'}</p>
              <p className="text-[10px] font-bold text-gray-400">{blueHomeCount}/4 Home</p>
            </div>
          </div>
          {turn === 'blue' && <span className="text-[10px] font-black text-blue-500 uppercase">Turn</span>}
        </div>
      </div>

      {/* Classic 15x15 Ludo Board */}
      <div
        className="relative bg-white rounded-2xl shadow-2xl overflow-hidden border-4 border-gray-800 select-none"
        style={{ width: boardSize, height: boardSize }}
      >
        <svg width={boardSize} height={boardSize} className="absolute inset-0">
          {/* 4 Classic Corner Yards */}
          {/* Top-Left: Green */}
          <rect x={0} y={0} width={6 * cellSize} height={6 * cellSize} fill="#22c55e" />
          <rect x={cellSize * 0.9} y={cellSize * 0.9} width={4.2 * cellSize} height={4.2 * cellSize} rx={cellSize * 0.5} fill="#ffffff" />
          {/* Top-Right: Blue (Player 2) */}
          <rect x={9 * cellSize} y={0} width={6 * cellSize} height={6 * cellSize} fill="#3b82f6" />
          <rect x={9.9 * cellSize} y={cellSize * 0.9} width={4.2 * cellSize} height={4.2 * cellSize} rx={cellSize * 0.5} fill="#ffffff" />
          {/* Bottom-Left: Red (Player 1) */}
          <rect x={0} y={9 * cellSize} width={6 * cellSize} height={6 * cellSize} fill="#f43f5e" />
          <rect x={cellSize * 0.9} y={9.9 * cellSize} width={4.2 * cellSize} height={4.2 * cellSize} rx={cellSize * 0.5} fill="#ffffff" />
          {/* Bottom-Right: Yellow */}
          <rect x={9 * cellSize} y={9 * cellSize} width={6 * cellSize} height={6 * cellSize} fill="#eab308" />
          <rect x={9.9 * cellSize} y={9.9 * cellSize} width={4.2 * cellSize} height={4.2 * cellSize} rx={cellSize * 0.5} fill="#ffffff" />

          {/* Yard Circular Pawn Bases */}
          {HOME_POSITIONS.red.map((p, i) => (
            <circle key={`rb-${i}`} cx={(p.x + 0.5) * cellSize} cy={(p.y + 0.5) * cellSize} r={cellSize * 0.42} fill="#ffe4e6" stroke="#f43f5e" strokeWidth="1.5" />
          ))}
          {HOME_POSITIONS.blue.map((p, i) => (
            <circle key={`bb-${i}`} cx={(p.x + 0.5) * cellSize} cy={(p.y + 0.5) * cellSize} r={cellSize * 0.42} fill="#dbeafe" stroke="#3b82f6" strokeWidth="1.5" />
          ))}
          {[{ x: 1.5, y: 1.5 }, { x: 3.5, y: 1.5 }, { x: 1.5, y: 3.5 }, { x: 3.5, y: 3.5 }].map((p, i) => (
            <circle key={`gb-${i}`} cx={(p.x + 0.5) * cellSize} cy={(p.y + 0.5) * cellSize} r={cellSize * 0.42} fill="#dcfce7" stroke="#22c55e" strokeWidth="1.5" />
          ))}
          {[{ x: 10.5, y: 10.5 }, { x: 12.5, y: 10.5 }, { x: 10.5, y: 12.5 }, { x: 12.5, y: 12.5 }].map((p, i) => (
            <circle key={`yb-${i}`} cx={(p.x + 0.5) * cellSize} cy={(p.y + 0.5) * cellSize} r={cellSize * 0.42} fill="#fef9c3" stroke="#eab308" strokeWidth="1.5" />
          ))}

          {/* Colored Home Stretches */}
          {HOME_STRETCH.red.slice(0, 5).map((c, i) => (
            <rect key={`rs-${i}`} x={c.x * cellSize} y={c.y * cellSize} width={cellSize} height={cellSize} fill="#f43f5e" opacity="0.85" />
          ))}
          {HOME_STRETCH.blue.slice(0, 5).map((c, i) => (
            <rect key={`bs-${i}`} x={c.x * cellSize} y={c.y * cellSize} width={cellSize} height={cellSize} fill="#3b82f6" opacity="0.85" />
          ))}
          {[1, 2, 3, 4, 5].map((gx) => (
            <rect key={`gs-${gx}`} x={gx * cellSize} y={7 * cellSize} width={cellSize} height={cellSize} fill="#22c55e" opacity="0.85" />
          ))}
          {[9, 10, 11, 12, 13].map((yx) => (
            <rect key={`ys-${yx}`} x={yx * cellSize} y={7 * cellSize} width={cellSize} height={cellSize} fill="#eab308" opacity="0.85" />
          ))}

          {/* Colored Start Squares */}
          <rect x={6 * cellSize} y={13 * cellSize} width={cellSize} height={cellSize} fill="#f43f5e" />
          <rect x={8 * cellSize} y={1 * cellSize} width={cellSize} height={cellSize} fill="#3b82f6" />
          <rect x={1 * cellSize} y={6 * cellSize} width={cellSize} height={cellSize} fill="#22c55e" />
          <rect x={13 * cellSize} y={8 * cellSize} width={cellSize} height={cellSize} fill="#eab308" />

          {/* Grid Lines */}
          {Array.from({ length: 15 }).map((_, i) => (
            <g key={i}>
              <line x1={i * cellSize} y1={0} x2={i * cellSize} y2={boardSize} stroke="#cbd5e1" strokeWidth="0.8" />
              <line x1={0} y1={i * cellSize} x2={boardSize} y2={i * cellSize} stroke="#cbd5e1" strokeWidth="0.8" />
            </g>
          ))}

          {/* Center 4-Triangle Home */}
          <polygon points={`${6 * cellSize},${6 * cellSize} ${6 * cellSize},${9 * cellSize} ${7.5 * cellSize},${7.5 * cellSize}`} fill="#22c55e" stroke="#1e293b" strokeWidth="0.8" />
          <polygon points={`${6 * cellSize},${6 * cellSize} ${9 * cellSize},${6 * cellSize} ${7.5 * cellSize},${7.5 * cellSize}`} fill="#3b82f6" stroke="#1e293b" strokeWidth="0.8" />
          <polygon points={`${9 * cellSize},${6 * cellSize} ${9 * cellSize},${9 * cellSize} ${7.5 * cellSize},${7.5 * cellSize}`} fill="#eab308" stroke="#1e293b" strokeWidth="0.8" />
          <polygon points={`${6 * cellSize},${9 * cellSize} ${9 * cellSize},${9 * cellSize} ${7.5 * cellSize},${7.5 * cellSize}`} fill="#f43f5e" stroke="#1e293b" strokeWidth="0.8" />

          {/* Star Safe Squares */}
          {STAR_INDICES.map((idx) => {
            const c = PATH[idx];
            return (
              <text
                key={idx}
                x={c.x * cellSize + cellSize / 2}
                y={c.y * cellSize + cellSize * 0.68}
                textAnchor="middle"
                fontSize={Math.max(11, Math.round(cellSize * 0.55))}
                fill="#64748b"
              >
                ★
              </text>
            );
          })}
          {/* White Stars on Start Squares */}
          {[0, 13, 26, 39].map((idx) => {
            const c = PATH[idx];
            return (
              <text
                key={`s-${idx}`}
                x={c.x * cellSize + cellSize / 2}
                y={c.y * cellSize + cellSize * 0.68}
                textAnchor="middle"
                fontSize={Math.max(10, Math.round(cellSize * 0.5))}
                fill="#ffffff"
              >
                ★
              </text>
            );
          })}
        </svg>

        {/* Pawns with Stack Offsetting */}
        {allTokensFlat.map(({ color, token, coord, cellKey }) => {
          const group = cellGroups[cellKey] || [];
          const stackIdx = group.findIndex((g) => g.token.id === token.id);
          const isStacked = group.length > 1 && token.pos !== -1;
          const pawnSize = isStacked ? Math.round(cellSize * 0.58) : Math.round(cellSize * 0.76);
          const offsetMap = [
            { dx: -0.18, dy: -0.18 },
            { dx: 0.18, dy: -0.18 },
            { dx: -0.18, dy: 0.18 },
            { dx: 0.18, dy: 0.18 },
          ];
          const off = isStacked ? offsetMap[stackIdx % 4] : { dx: 0, dy: 0 };
          const leftPx = (coord.x + 0.5 + off.dx) * cellSize - pawnSize / 2;
          const topPx = (coord.y + 0.5 + off.dy) * cellSize - pawnSize / 2;
          const isMovable = movable.includes(token.id);

          return (
            <motion.button
              key={token.id}
              type="button"
              animate={{ x: leftPx, y: topPx }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              style={{ position: 'absolute', width: pawnSize, height: pawnSize, zIndex: isMovable ? 30 : 10 }}
              onClick={() => isMovable && moveToken(token.id)}
              aria-label={`${color} pawn ${token.id}`}
              className={`rounded-full border-2 border-white shadow-md flex items-center justify-center transition-shadow ${
                color === 'red'
                  ? 'bg-gradient-to-b from-rose-400 to-rose-600'
                  : 'bg-gradient-to-b from-blue-400 to-blue-600'
              } ${
                isMovable
                  ? 'ring-4 ring-yellow-300 scale-110 animate-bounce cursor-pointer'
                  : 'cursor-default'
              } ${token.done ? 'opacity-80' : ''}`}
            >
              <span className="w-1/2 h-1/2 rounded-full bg-white/40 border border-white/70" />
            </motion.button>
          );
        })}
      </div>

      {/* Dice & Controls */}
      <div className="w-full max-w-lg bg-white/90 rounded-3xl p-4 border border-gray-100 shadow-lg flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">
            {turn === myColor ? 'Your Turn' : "Partner's Turn"}
          </p>
          <p className="text-xs font-bold text-gray-700 truncate mt-0.5">{lastEvent}</p>
        </div>

        <motion.button
          type="button"
          onClick={rollDice}
          disabled={turn !== myColor || rolled || rolling || Boolean(winner)}
          whileTap={{ scale: 0.9 }}
          animate={rolling ? { rotate: [0, 180, 360] } : {}}
          transition={{ duration: 0.5 }}
          className={`w-16 h-16 rounded-2xl font-black text-white shadow-xl flex items-center justify-center shrink-0 transition-all ${
            turn === myColor && !rolled && !winner
              ? myColor === 'red'
                ? 'bg-rose-500 hover:bg-rose-600 ring-4 ring-rose-100'
                : 'bg-blue-500 hover:bg-blue-600 ring-4 ring-blue-100'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          {dice ? <DiceIcon value={dice} size={32} /> : <Dice1 size={32} />}
        </motion.button>
      </div>

      {/* Winner Modal */}
      <AnimatePresence>
        {winner && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          >
            <div className="bg-white rounded-[3rem] p-10 text-center shadow-2xl max-w-sm mx-4 space-y-4">
              <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-500 flex items-center justify-center mx-auto">
                <Crown size={32} />
              </div>
              <h3 className="text-3xl font-black text-gray-800">
                {winner === myColor ? 'You Won! 🎉' : 'Partner Won! 💙'}
              </h3>
              <p className="text-gray-500 text-sm font-bold">
                {winner === myColor ? 'All 4 pawns home! Champion!' : 'Great match — ready for a rematch?'}
              </p>
              <button
                onClick={resetGame}
                className="w-full py-4 bg-rose-500 text-white rounded-2xl font-black hover:bg-rose-600 transition-all"
              >
                Play Again! 🎲
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
