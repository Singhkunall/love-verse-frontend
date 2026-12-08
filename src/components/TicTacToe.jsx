import React, { useState, useEffect } from 'react';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import Confetti from 'react-confetti';
import toast from 'react-hot-toast';

const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkBoard(squares) {
  for (const [a, b, c] of WINNING_LINES) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: [a, b, c] };
    }
  }
  if (squares.every(Boolean)) return { winner: 'DRAW', line: [] };
  return { winner: null, line: [] };
}

export default function TicTacToe({ user, roomId, socket, onBack }) {
  const userId = String(user?._id || user?.id || '');
  const partnerId = String(user?.partnerId?._id || user?.partnerId || '');
  const myMark = userId < partnerId ? '💖' : '💙';
  const partnerMark = myMark === '💖' ? '💙' : '💖';

  const [board, setBoard] = useState(Array(9).fill(null));
  const [turn, setTurn] = useState('💖');
  const [scores, setScores] = useState({ me: 0, partner: 0, draws: 0 });
  const [result, setResult] = useState({ winner: null, line: [] });

  useEffect(() => {
    if (!roomId || !socket) return;
    socket.emit('join_chat', roomId);

    const handleMove = (data) => {
      if (String(data.senderId) === userId) return;
      setBoard(data.board);
      setTurn(data.nextTurn);
      const outcome = checkBoard(data.board);
      setResult(outcome);
      if (outcome.winner === partnerMark) {
        setScores((s) => ({ ...s, partner: s.partner + 1 }));
        toast('Partner won this round! 💕');
      } else if (outcome.winner === 'DRAW') {
        setScores((s) => ({ ...s, draws: s.draws + 1 }));
        toast("It's a Draw! 🤝");
      }
    };

    const handleReset = (data) => {
      setBoard(Array(9).fill(null));
      setResult({ winner: null, line: [] });
      setTurn(data?.starter || '💖');
    };

    socket.on('ttt_move', handleMove);
    socket.on('ttt_reset', handleReset);

    return () => {
      socket.off('ttt_move', handleMove);
      socket.off('ttt_reset', handleReset);
    };
  }, [roomId, socket, userId, partnerMark]);

  const handleCellClick = (idx) => {
    if (board[idx] || result.winner) return;
    if (turn !== myMark) {
      toast.error("Partner's turn! ⏳", { id: 'ttt-turn' });
      return;
    }

    const nextBoard = [...board];
    nextBoard[idx] = myMark;
    const outcome = checkBoard(nextBoard);
    const nextTurn = partnerMark;

    setBoard(nextBoard);
    setTurn(nextTurn);
    setResult(outcome);

    if (outcome.winner === myMark) {
      setScores((s) => ({ ...s, me: s.me + 1 }));
      toast.success('You Won! 💖');
    } else if (outcome.winner === 'DRAW') {
      setScores((s) => ({ ...s, draws: s.draws + 1 }));
      toast("It's a Draw! 🤝");
    }

    socket?.emit('ttt_move', {
      roomId,
      senderId: userId,
      board: nextBoard,
      nextTurn,
    });
  };

  const resetRound = () => {
    const starter = result.winner === myMark ? partnerMark : '💖';
    socket?.emit('ttt_reset', { roomId, starter });
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-white/85 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border border-rose-100 space-y-6 animate-in zoom-in-95">
      {result.winner === myMark && <Confetti recycle={false} numberOfPieces={160} />}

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
          <h3 className="text-xl font-black text-gray-800 italic">⭕ Love Grid</h3>
          <p className="text-[11px] font-bold text-gray-400">You play as {myMark}</p>
        </div>
        <button
          onClick={resetRound}
          className="p-2.5 bg-rose-50 hover:bg-rose-100 rounded-2xl text-rose-500 transition-transform active:scale-95"
          aria-label="Reset round"
        >
          <RotateCcw size={20} />
        </button>
      </div>

      {/* Turn / Outcome Banner */}
      <div className="text-center">
        {result.winner ? (
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xs font-black shadow-md">
            <Trophy size={15} />
            {result.winner === myMark
              ? 'You Won This Round!'
              : result.winner === partnerMark
              ? 'Partner Won This Round!'
              : "It's a Draw!"}
          </div>
        ) : (
          <span
            className={`inline-block px-5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider ${
              turn === myMark
                ? 'bg-rose-500 text-white shadow-sm animate-pulse'
                : 'bg-gray-100 text-gray-500'
            }`}
          >
            {turn === myMark ? `Your Turn (${myMark})` : `Partner's Turn (${partnerMark})`}
          </span>
        )}
      </div>

      {/* 3x3 Grid */}
      <div className="grid grid-cols-3 gap-3 max-w-[300px] mx-auto">
        {board.map((cell, idx) => {
          const isWinCell = result.line.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleCellClick(idx)}
              className={`aspect-square rounded-2xl text-4xl flex items-center justify-center transition-all shadow-sm border-2 active:scale-95 ${
                isWinCell
                  ? 'bg-rose-50 border-rose-400 scale-105 shadow-md'
                  : cell
                  ? 'bg-white border-rose-100'
                  : 'bg-rose-50/40 hover:bg-rose-50 border-rose-100/70 cursor-pointer'
              }`}
            >
              {cell}
            </button>
          );
        })}
      </div>

      {result.winner && (
        <div className="text-center">
          <button
            onClick={resetRound}
            className="px-7 py-2.5 bg-gray-900 hover:bg-rose-500 text-white rounded-full text-xs font-black transition-all shadow-md"
          >
            Play Again
          </button>
        </div>
      )}

      {/* Scoreboard */}
      <div className="grid grid-cols-3 gap-2 bg-rose-50/60 p-4 rounded-3xl border border-rose-100 text-center">
        <div>
          <p className="text-[10px] font-black text-rose-400 uppercase">You ({myMark})</p>
          <p className="text-2xl font-black text-rose-600">{scores.me}</p>
        </div>
        <div className="border-x border-rose-100">
          <p className="text-[10px] font-black text-gray-400 uppercase">Draws</p>
          <p className="text-2xl font-black text-gray-600">{scores.draws}</p>
        </div>
        <div>
          <p className="text-[10px] font-black text-blue-400 uppercase">Partner ({partnerMark})</p>
          <p className="text-2xl font-black text-blue-600">{scores.partner}</p>
        </div>
      </div>
    </div>
  );
}
